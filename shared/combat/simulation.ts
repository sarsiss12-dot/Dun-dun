import { FAMILIES, isTwoHanded } from './weapon-families.js'
import { encounterLoot } from './treasure.js'
import { detour } from '../world/avoidance.js'
import { masteryRank, type MasteryKey, type Mastery } from '../rpg/mastery.js'
import { ROOT_TECHNIQUE } from '../rpg/skills.js'
import type { EliteGift } from '../rpg/advanced-abilities.js'
import type { MasteryGift } from '../rpg/specializations.js'
import { abilityAt, rankedAbility, type Ability, type Shot, type Passive } from '../rpg/class-abilities.js'
import { PROJECTILE_DATA, PROJECTILE_LIMIT, type Projectile } from './projectiles.js'
import { applyStatus, STATUS, strength, type Effects } from './status.js'
import { traceRegions } from './regions.js'
import { DungeonNavigation } from '../world/navigation.js'
import type { Race } from '../rpg/races.js'
import type { RootKit } from '../characters/kit.js'
import { bossRole, ENEMIES, enemyRule, enemyShot, type EnemyRole } from './enemies.js'
import { gravity, support } from '../world/ground.js'
import { CONSUMABLES, type Consumable, type Item, type ItemKey } from '../rpg/items.js'
import { HAZARDS } from '../world/hazards.js'
import type { Kit } from '../characters/kit.js'
import { sweptBlade } from './sweep.js'
import { createBody, type Region } from '../characters/body.js'
import { clipSegment, moveBody } from '../world/collision.js'
import { generateLab, type Lab, type Solid, type Vec2 } from '../world/lab.js'
import { validCheckpoint, type SimCheckpoint } from './checkpoint.js'
import { seededRandom } from '../world/random.js'
import { GAITS, gaitFor, type Gait } from './locomotion.js'
import { weaponRule, DODGE, PARRY, STAMINA_DELAY, angleDelta, heading, withinTicks, type Attack } from './rules.js'

export type Ammo = 'arrow' | 'bolt'
const RANGED = ['bow-aim','bow-power','crossbow-load','crossbow-fire'] as const
export const isRangedCast = (id:string) => RANGED.some(action=>action===id)
export type DrawInput = 'hold' | 'release' | 'cancel'
export type Technique = 'class' | 'race' | 'primary' | 'secondary'
export interface Command {
  x: number; z: number; sprint?: boolean; walk?: boolean; block?: boolean
  attack?: 'light' | 'heavy'; draw?:DrawInput; technique?: Technique; aimPitch?:number; dodge?: boolean; parry?: boolean; interact?: boolean; targetYaw?: number; facingYaw?: number
}
export type Action = 'idle' | Attack | 'dodge' | 'block' | 'parry' | 'hit' | 'stagger' | 'cast' | 'consume' | 'dead'
export interface Actor extends Vec2 {
  y: number; fall: number; role?: EnemyRole; pattern: number; strikes: number
  id: string; kit: Kit; swingKit: Kit; kind: 'human' | 'skeleton' | 'guard'; yaw: number; hp: number; maxHp: number
  stamina: number; posture: number; action: Action; elapsed: number; regen: number
  speed: number; motionX: number; motionZ: number; dodgeX: number; dodgeZ: number;
  combo?:number; chainUntil?:number; lastMove?:'light'|'heavy'|'dodge';
  attackYaw: number; gait: Gait; stride: number; targets: Set<string>
  carrying?: ItemKey[]; bagSpace?: number; maxStamina?: number; staminaRate?: number; damageScale?: number; defense?: number; dodgeScale?: number; mobility?: number
  weaponFamily?:keyof typeof FAMILIES; drawTicks?:number; mana?: number; maxMana?: number; magicDefense?:number; protection?:Partial<Record<Region,number>>; effects?:Effects; counterUntil?:number; limbs?:number
  rpg?: { race: Race; technique?: RootKit; manaRate: number; spellPower: number;
    elfUntil?:number; curseReady?:number; repaired?:boolean; abilities?:(string|null)[]; ranks?:Record<string,number>; gift?:MasteryGift; elite?:EliteGift; passive?:Passive; shield?:boolean; weapon?:MasteryKey; mastery?:Mastery; ranged?:'bow'|'crossbow'; archer?:boolean; loaded?:boolean; ammo?:Partial<Record<Ammo,number>>; abilityReady?:Record<string,number>; pending?:{id:string; release:number; pitch:number}; aimPitch?:number; classCooldown: number; raceCooldown: number; empowered: boolean; souls: number; spark?: boolean; consuming?: Consumable; poison?: number; curse?: number; revival?:string }
  body: ReturnType<typeof createBody>; alert: boolean; cooldown: number; gold: number
}
export interface CombatEvent extends Vec2 {
  type: 'sever' | 'revive' | 'regenerate' | 'forceDoor' | 'fieldRepair' | 'ammo' | 'bossAlive' | 'disarm' | 'spell' | 'swing' | 'blood' | 'bone' | 'block' | 'parry' | 'break' | 'loot' | 'step' | 'death' | 'door' | 'key' | 'chest' | 'exit' | 'item' | 'bagfull'
  target?: string; source?: string; y?:number; yaw: number; region?: Region; amount?: number; item?: ItemKey; instance?: Item; lootId?: number
}
export const combatRule = (actor: Actor, attack: Attack) => attack === 'enemy' ?
  enemyRule(actor.role,actor.pattern) : actor.weaponFamily?FAMILIES[actor.weaponFamily][attack]:weaponRule(attack,actor.swingKit)

const attackAction = (action: Action): action is Attack => action === 'light' || action === 'heavy' || action === 'enemy'
export function createActor(id: string, kind: Actor['kind'], point: Vec2 & { y?: number }, kit: Kit = 'armor'): Actor {
  const maxHp = kind === 'human' ? 116 : kind === 'guard' ? 111 : 85
  return { ...point, y: point.y ?? 0, fall: 0, pattern: 0, strikes: 0, id, kind, kit, swingKit: kit, maxHp, hp: maxHp, yaw: Math.PI, stamina: 100, posture: 0,
    action: 'idle', elapsed: 0, regen: 0, speed: 0, motionX: 0, motionZ: 0, dodgeX: 0, dodgeZ: 0, attackYaw: Math.PI, gait: 'idle', stride: 0,
    targets: new Set(), body: createBody(), alert: false, cooldown: 0, gold: 0 }
}
function begin(actor: Actor, action: Action, cost = 0) {
  actor.action = action
  actor.drawTicks = undefined
  if (actor.rpg) {
    actor.rpg.consuming = undefined
    actor.rpg.empowered = false
    actor.rpg.spark = false
    actor.rpg.pending = undefined
    actor.rpg.revival = undefined
  }
  if (attackAction(action)) { actor.attackYaw = actor.yaw; actor.swingKit = actor.kit }
  if (action === 'dead') {
    actor.gait = 'idle'
    actor.speed = actor.motionX = actor.motionZ = 0
  }
  actor.elapsed = 0
  actor.targets.clear()
  actor.stamina -= cost
  if (cost) actor.regen = STAMINA_DELAY
}
export class Simulation {
  readonly lab: Lab
  readonly actors: Actor[] = []
  readonly broken = new Set<number>()
  readonly drops: (Vec2 & { id: number; amount: number; item?: ItemKey; instance?: Item; y?:number })[] = []
  readonly events: CombatEvent[] = []
  readonly projectiles: Projectile[] = []
  private nextProjectile = 0
  private readonly audible = new Set<string>()
  readonly open = new Set<number>()
  readonly keys = new Set<number>()
  readonly escaped = new Set<string>()
  private obstacleTick = -1
  private immutableObstacles: Solid[] = []
  private readonly threatened = new Map<string, { id: string; until: number }>()
  private readonly focuses = new Map<string, { id: string; until: number }>()
  private readonly navigation?: DungeonNavigation
  private readonly lostSight = new Map<string, { point: Vec2&{y?:number}; until: number }>()
  private readonly pursuit = new Map<string, { point?: Vec2; until: number; gates: number }>()
  private readonly detours=new Map<string,{point:Vec2;goal:Vec2;until:number;gates:number}>()
  private gateRevision = 0
  private readonly random: ReturnType<typeof seededRandom>
  tick = 0

  constructor(seed?: number, enemies = true, private combatLoot = false, lab = generateLab(seed) as Lab, private localRpgLoot = false) {
    this.lab = lab
    if (lab.dungeon) this.navigation = new DungeonNavigation(lab.dungeon)
    this.random = seededRandom(this.lab.seed ^ 12345)
    if (enemies) this.lab.enemySpawns.forEach((point, i) => {
      const enemy = createActor('bone-' + i, i === 0 ? 'skeleton' : 'guard', point)
      enemy.yaw = 0
      enemy.role = point.role
      if (point.role) enemy.hp = enemy.maxHp = ENEMIES[point.role].hp
      this.actors.push(enemy)
    })
  }
  checkpoint(): SimCheckpoint {
    return structuredClone({
      tick: this.tick, random: this.random.state(),
      actors: this.actors.map(actor => ({ ...actor, targets: [...actor.targets] })),
      broken: [...this.broken], open: [...this.open], keys: [...this.keys], escaped: [...this.escaped],
      drops: this.drops, projectiles:this.projectiles, nextProjectile:this.nextProjectile, threatened: [...this.threatened], focuses: [...this.focuses], lostSight: [...this.lostSight], pursuit: [...this.pursuit], gateRevision:this.gateRevision
    })
  }
  restore(saved: SimCheckpoint) {
    if (!validCheckpoint(saved) || saved.actors.length !== this.actors.length ||
        saved.actors.some((actor,i) => {
          const initial = this.actors[i]
          return initial.id !== actor.id || initial.kind !== actor.kind || initial.role !== actor.role
        })) return false
    const data = structuredClone(saved)
    this.events.length = this.drops.length = 0
    this.audible.clear()
    for (const collection of [this.broken,this.open,this.keys,this.escaped,this.threatened,this.focuses,this.lostSight,this.pursuit,this.detours]) collection.clear()
    for (const [i,actor] of data.actors.entries()) {
      const existing=this.actors[i]
      const defaults=existing.rpg
      Object.assign(existing,actor,{targets:new Set(actor.targets)})
      if(actor.rpg&&defaults){
        existing.rpg={...defaults,...actor.rpg}
        if(actor.rpg.ranks===undefined&&actor.rpg.abilities&&defaults.ranks){
          const legacy=actor.rpg.abilities.flatMap(id=>id&&abilityAt(id)?[abilityAt(id)!]:[])
          existing.rpg.abilities=([1,2] as const).map(slot=>legacy.find(ability=>ability.slot===slot)?.id??null)
        }
      }
    }
    for (const id of data.broken) this.broken.add(id)
    for (const id of data.open) this.open.add(id)
    for (const id of data.keys) this.keys.add(id)
    for (const id of data.escaped) this.escaped.add(id)
    for (const [id,focus] of data.threatened) this.threatened.set(id, focus)
    for (const [id,focus] of data.focuses) this.focuses.set(id, focus)
    for (const [id,seen] of data.lostSight ?? []) this.lostSight.set(id,seen)
    for (const [id,path] of data.pursuit ?? []) this.pursuit.set(id,path)
    this.gateRevision = data.gateRevision ?? 0
    this.drops.push(...data.drops)
    this.projectiles.splice(0,this.projectiles.length,...data.projectiles??[])
    this.nextProjectile = data.nextProjectile ?? 0
    this.tick = data.tick
    this.random.restore(data.random)
    this.obstacleTick = -1
    return true
  }
  addPlayer(id:string,point:Vec2&{y?:number}=this.lab.spawn,kit:Kit='armor') {
    const actor = createActor(id, 'human', { ...point, y: support(this.lab.dungeon?.ground,point.x,point.z,(point.y??1.1)+.3)??0 }, kit)
    this.actors.push(actor)
    return actor
  }
  get walls() {
    if (!this.lab.dungeon) return this.lab.solids
    if (this.obstacleTick !== this.tick) {
      this.immutableObstacles = [...this.lab.solids]
      for (const entity of this.lab.dungeon.entities) {
        if (entity.solid && !this.open.has(entity.id)) this.immutableObstacles.push(entity.solid)
      }
      this.obstacleTick = this.tick
    }
    return this.immutableObstacles
  }
  get solids() {
    return [...this.walls, ...this.lab.props.filter(p => !this.broken.has(p.id)).map(p => ({
      ...p, bottom: p.y ?? 0, width: p.radius * 1.45, depth: p.radius * 1.45
    }))]
  }
  get cameraSolids() {
    return [...this.solids, ...(this.lab.dungeon ? [...this.lab.dungeon.ceilings, ...this.lab.dungeon.stairs] :
      [{ x: 0, z: -1.5, width: 19, depth: 28, bottom: 6, height: 9 }])]
  }
  invalidateWalls() { this.obstacleTick = -1; this.gateRevision++ }
  nearbyInteraction(actor: Actor) {
    return !!this.reviveTarget(actor) || this.drops.some(drop => Math.abs(actor.y-(drop.y ?? support(this.lab.dungeon?.ground,drop.x,drop.z) ?? 0))<.8 && Math.hypot(drop.x - actor.x, drop.z - actor.z) < 1.45) ||
      Boolean(this.lab.dungeon?.entities.some(entity => entity.kind !== 'secretWall' && Math.abs(actor.y-(entity.y ?? 0)) < .72 &&
        (entity.kind === 'door' || (entity.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(entity.id))) && Math.hypot(entity.x - actor.x, entity.z - actor.z) < (entity.kind==='trap'&&actor.rpg?.gift==='mechanisms'?2.1:1.46)))
  }
  private revivalTiming(actor:Actor) {
    return actor.rpg?.elite==='soul-surgeon'?{mana:14,ticks:62}:actor.rpg?.passive==='faith'?{mana:20,ticks:82}:{mana:34,ticks:82}
  }
  private reviveTarget(actor:Actor) {
    if(!actor.rpg||actor.hp<=0||actor.action!=='idle'||(actor.mana??0)<this.revivalTiming(actor).mana)return
    return this.actors.find(ally=>ally.kind==='human'&&ally.hp<=0&&
      Math.hypot(ally.x-actor.x,ally.y-actor.y,ally.z-actor.z)<1.75&&
      clipSegment({...actor,y:actor.y+1},{...ally,y:ally.y+.38},this.walls,.02)===1&&
      !this.actors.some(helper=>helper.rpg?.revival===ally.id))
  }
  private interact(actor: Actor) {
    const revive=this.reviveTarget(actor)
    if(revive){
      begin(actor,'cast',Math.min(12,actor.stamina))
      actor.rpg!.revival=revive.id
      actor.mana!-=this.revivalTiming(actor).mana
      return
    }
    const entity = this.lab.dungeon?.entities.find(item => item.kind !== 'secretWall' && Math.abs(actor.y-(item.y ?? 0)) < .72 &&
      (item.kind === 'door' || (item.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(item.id))) && Math.hypot(item.x - actor.x, item.z - actor.z) < (item.kind==='trap'&&actor.rpg?.gift==='mechanisms'?2.1:1.46))
    if (!entity || entity.kind === 'secretWall') return
    if (entity.kind === 'trap') {
      const hazard = HAZARDS[entity.hazard ?? 'spikes']
      const phase = this.tick % hazard.period
      if (phase >= hazard.warn) return
      this.open.add(entity.id)
      this.events.push({ ...entity,type:'disarm',source:actor.id,yaw:actor.yaw })
      return
    }
    if (entity.kind === 'door') {
      if (entity.lock !== undefined && !this.keys.has(entity.lock)) {
        // Only an unkeyed brute-force door action is eligible. The generator still guarantees the keyed route.
        if (this.open.has(entity.id)||actor.rpg?.race!=='orc'||actor.stamina<39||!entity.solid||actor.action!=='idle') return
        actor.stamina-=39
        actor.regen=STAMINA_DELAY
        this.open.add(entity.id)
        this.invalidateWalls()
        this.events.push({...entity,type:'forceDoor',source:actor.id,yaw:actor.yaw})
        return
      }
      if (this.open.has(entity.id)) {
        if (this.actors.some(item => item.hp > 0 && entity.solid && Math.abs(item.x - entity.x) < entity.solid.width / 2 + .34 &&
          Math.abs(item.z - entity.z) < entity.solid.depth / 2 + .34)) return
        this.open.delete(entity.id)
      } else this.open.add(entity.id)
      this.invalidateWalls()
    } else if (entity.kind === 'key' && entity.lock !== undefined) {
      this.keys.add(entity.lock)
      this.open.add(entity.id)
    } else if (entity.kind === 'chest') {
      this.open.add(entity.id)
      this.drops.push({ id: 1000 + entity.id, x: entity.x, z: entity.z, y:entity.y, amount: 21 })
      if (this.localRpgLoot) {
        const choices: ItemKey[] = ['sword','buckler','leather','plate','bandage']
        this.drops.push({ id: 2000 + entity.id, x: entity.x + .29, z: entity.z, y:entity.y, amount: 0,
          item: choices[(this.lab.seed + entity.id) % choices.length] })
      }
    } else if (entity.kind === 'exit') {
      if (this.actors.some(enemy => bossRole(enemy.role) && enemy.hp > 0)) {
        this.events.push({ ...entity, type: 'bossAlive', source: actor.id, yaw: actor.yaw })
        return
      }
      this.escaped.add(actor.id)
    }
    this.events.push({ x: entity.x, z: entity.z, type: entity.kind, source: actor.id, yaw: actor.yaw })
  }
  private triggerTraps() {
    for (const trap of this.lab.dungeon?.entities ?? []) {
      if (trap.kind !== 'trap' || this.open.has(trap.id)) continue
      const hazard = HAZARDS[trap.hazard ?? 'spikes']
      if (this.tick % hazard.period !== hazard.strike) continue
      for (const actor of this.actors) {
        if (actor.hp <= 0 || Math.abs(actor.y - (trap.y ?? 0)) > .65 || Math.abs(actor.x - trap.x) > hazard.x || Math.abs(actor.z - trap.z) > hazard.z ||
            (actor.action === 'dodge' && withinTicks(actor.elapsed, DODGE.safeStart, DODGE.safeEnd))) continue
        if (actor.rpg && trap.hazard === 'darts') actor.rpg.poison = 240
        if(trap.hazard==='frost')this.inflict(actor,actor,'slow',130,.43,true)
        if(trap.hazard==='scorch')this.inflict(actor,actor,'burn',180,3)
        if (actor.rpg && trap.hazard === 'curse') actor.rpg.curse = actor.rpg.race === 'human' ? 360 : 240
        const damage = hazard.damage + (this.lab.dungeon!.options.difficulty - 1) * 4
        actor.hp = Math.max(0, actor.hp - damage)
        begin(actor, actor.hp > 0 ? 'hit' : 'dead')
        this.events.push({ x: actor.x, z: actor.z, type: actor.kind === 'human' ? 'blood' : 'bone', target: actor.id, yaw: 0 })
      }
    }
  }
  step(commands: ReadonlyMap<string, Command>) {
    this.tick++
    this.events.length = 0
    const solids = this.solids
    for (const actor of this.actors) {
      if (actor.action === 'dead') { actor.elapsed++; continue }
      this.advanceEffects(actor)
      if (actor.hp <= 0) continue
      const cmd = actor.kind === 'human' ? commands.get(actor.id) : this.enemyCommand(actor,solids)
      this.advanceActor(actor, cmd, solids)
    }
    // Actors occupy physical space even while the camera/renderer is disconnected.
    for (let i = 0; i < this.actors.length; i++) for (let j = i + 1; j < this.actors.length; j++) {
      const a = this.actors[i], b = this.actors[j]
      if (Math.abs(a.y-b.y) > .68 || a.hp <= 0 || b.hp <= 0 || a.action === 'dodge' || b.action === 'dodge') continue
      const dx = b.x - a.x, dz = b.z - a.z, length = Math.hypot(dx, dz)
      if (length >= .66) continue
      const amount = (.66 - length) * .5
      const x = length > .0001 ? dx / length : 1, z = length > .0001 ? dz / length : 0
      moveBody(a, -x * amount, -z * amount, .31, solids)
      moveBody(b, x * amount, z * amount, .31, solids)
    }
    for (const actor of this.actors) this.resolveSwing(actor)
    this.advanceProjectiles()
    this.triggerTraps()
    this.audible.clear()
    for(const event of this.events)if(event.source&&(event.type==='break'||event.type==='spell'))this.audible.add(event.source)
  }
  private enemyCommand(actor:Actor,solids:readonly Solid[]):Command|undefined {
    const profile = actor.role && ENEMIES[actor.role]
    const threat = this.threatened.get(actor.id)
    const focus = this.focuses.get(actor.id)
    let target: Actor | undefined
    let best = Infinity
    let noise:Actor|undefined, noiseGap=Infinity
    for (const other of this.actors) {
      if (other.kind !== 'human' || other.hp <= 0) continue
      const gap = Math.hypot(actor.x - other.x, actor.z - other.z)
      if (gap > Math.max(13, profile ? profile.alert : 0)) continue
      const veiled=strength(other,'veil',this.tick)>0
      const crouched=(other.rpg?.race==='reptile'||other.rpg?.gift==='ambush')&&other.speed<.12
      const otherHeight=Math.abs(actor.y-other.y)
      const volume=attackAction(other.action)||other.action==='cast'?7:other.gait==='sprint'?8.6:other.gait==='run'?3.4:
        other.gait==='walk'?1.9:0
      const hearing=volume*(veiled?.46:1)*(other.mobility!==undefined&&other.mobility<.86?1.24:1)
      const currentNoise=this.audible.has(other.id)
      if(gap<Math.max(hearing,currentNoise?8:0)&&gap<noiseGap&&otherHeight<1.5){noise=other;noiseGap=gap}
      if(focus?.id!==other.id&&threat?.id!==other.id){
        const view=Math.abs(angleDelta(heading(other.x-actor.x,other.z-actor.z),actor.yaw))
        if(gap>3.7&&(view>1.5||veiled||crouched)) continue
      }
      const score = gap - (focus && focus.id === other.id && this.tick < focus.until ? 1.7 : 0) -
        (threat && threat.id === other.id && this.tick < threat.until ? 3.4 : 0)
      if (score >= best || clipSegment({ x: actor.x, z: actor.z, y: actor.y + 1.45 },
        { x: other.x, z: other.z, y: other.y + 1.45 }, this.walls, 0) < 1) continue
      target = other
      best = score
    }
    if (!target) {
      if(noise){
        actor.alert=true
        this.lostSight.set(actor.id,{point:{x:noise.x,z:noise.z,y:noise.y},until:this.tick+100})
      }
      const spotted = this.lostSight.get(actor.id)
      if (!actor.alert || !spotted || this.tick > spotted.until) { actor.alert = false; return }
      const distance = Math.hypot(spotted.point.x-actor.x,spotted.point.z-actor.z)
      if (distance < .45 || distance > 20) { actor.alert = false; return }
      let route = this.pursuit.get(actor.id)
      if (!route || route.until < this.tick || route.gates !== this.gateRevision) {
        route = { point:this.navigation ? this.navigation.waypoint(actor,spotted.point,this.open) : spotted.point,until:this.tick+18,gates:this.gateRevision }
        this.pursuit.set(actor.id,route)
      }
      if (!route.point) return
      return this.steer(actor,route.point,solids)
    }
    if (focus?.id !== target.id || focus.until <= this.tick) this.focuses.set(actor.id, { id: target.id, until: this.tick + 60 })
    const dx = target.x - actor.x, dz = target.z - actor.z, distance = Math.hypot(dx, dz)
    if (distance < (profile ? profile.alert : actor.kind === 'guard' ? 5.1 : 8.3)) actor.alert = true
    if (!actor.alert) return
    if (this.navigation) {
      const last = this.lostSight.get(actor.id)
      if (!last || last.until < this.tick + 150 || Math.abs(last.point.x-target.x) + Math.abs(last.point.z-target.z) > .4)
        this.lostSight.set(actor.id,{ point:{x:target.x,z:target.z,y:target.y},until:this.tick+180 })
    }
    const targetYaw = heading(dx, dz)
    if (profile && profile.retreat > distance && actor.cooldown > 12) return { x: -dx / distance, z: -dz / distance, targetYaw }
    if (distance > (profile ? profile.approach : 1.46)) return this.steer(actor,target,solids,targetYaw)
    if(actor.kind==='guard'&&(!actor.role||actor.role==='knight')&&actor.cooldown>10&&target.kind==='human'&&attackAction(target.action))
      return {x:0,z:0,block:true,targetYaw}
    if(!enemyShot(actor.role)&&actor.cooldown===0&&this.actors.filter(other=>other!==actor&&other.kind!=='human'&&
      other.hp>0&&attackAction(other.action)&&this.focuses.get(other.id)?.id===target.id&&Math.abs(other.y-actor.y)<.85).length>=2){
      const side=actor.id.charCodeAt(actor.id.length-1)%2===0?1:-1
      return {x:Math.cos(targetYaw)*side*.64,z:-Math.sin(targetYaw)*side*.64,targetYaw}
    }
    const guard = actor.kind === 'guard' && actor.cooldown > 8 && (!actor.role || actor.role === 'boss' || actor.role==='knight')
    return { x: 0, z: 0, block: guard, targetYaw, attack: actor.cooldown === 0 ? 'light' : undefined }
  }
  private steer(actor:Actor,destination:Vec2,solids:readonly Solid[],aim?:number):Command|undefined {
    let stored=this.detours.get(actor.id)
    if(!stored||stored.until<this.tick||stored.gates!==this.gateRevision||Math.hypot(stored.goal.x-destination.x,stored.goal.z-destination.z)>.95||
       Math.hypot(stored.point.x-actor.x,stored.point.z-actor.z)<.19){
      stored={point:detour(actor,destination,solids),goal:{x:destination.x,z:destination.z},until:this.tick+14,gates:this.gateRevision}
      this.detours.set(actor.id,stored)
    }
    const dx=stored.point.x-actor.x,dz=stored.point.z-actor.z,gap=Math.hypot(dx,dz)
    if(gap>.16)return {x:dx/gap,z:dz/gap,targetYaw:aim??heading(dx,dz)}
  }
  predict(actor: Actor, command: Command) {
    if (actor.hp > 0) this.advanceActor(actor, command, this.solids, false)
  }
  private bowDraw(actor:Actor,cmd:Command|undefined) {
    const rpg=actor.rpg
    if(!rpg?.archer||rpg.ranged!=='bow'||actor.body.leftArm.state==='lost'||actor.body.rightArm.state==='lost')return
    if(actor.drawTicks===undefined){
      if(cmd?.draw==='hold'&&(actor.action==='idle'||actor.action==='block')&&actor.stamina>=8&&rpg.ammo?.arrow){
        begin(actor,'cast',5)
        actor.drawTicks=0
        actor.attackYaw=actor.yaw
      }
      return
    }
    if(cmd?.dodge||cmd?.draw==='cancel'||cmd?.draw===undefined||actor.stamina<.34){
      begin(actor,'idle')
      return
    }
    actor.attackYaw=cmd.targetYaw??cmd.facingYaw??actor.attackYaw
    actor.yaw=actor.attackYaw
    if(cmd.draw==='hold'){
      actor.drawTicks=Math.min(55,actor.drawTicks+1)
      actor.stamina-=actor.drawTicks>=44?.34:.14
      actor.regen=STAMINA_DELAY
      return
    }
    const drawn=actor.drawTicks
    begin(actor,'cast')
    if(drawn>=8 && this.spendAmmo(actor,'arrow')){
      const power=Math.min(1,drawn/44), aim=cmd.aimPitch??0, long=rpg.weapon==='longbow'?1.19:1
      const steady=rpg.gift==='precision'&&actor.speed<.18?1.15:1
      this.launch(actor,'arrow',(12+21*power)*(actor.damageScale??1)*steady*long,7+12*power,(8+13*power)*long,aim,undefined,(.62+.44*power)*long)
    }
  }
  private advanceActor(actor: Actor, cmd: Command | undefined, solids: Lab['solids'], emit = true) {
    if(actor.action==='cast'&&actor.rpg?.pending&&actor.elapsed<actor.rpg.pending.release&&cmd?.dodge&&actor.stamina>=DODGE.cost) begin(actor,'idle')
    actor.elapsed++
    if (emit) this.bowDraw(actor,cmd)
    if (emit && actor.rpg) {
      const rpg = actor.rpg
      rpg.classCooldown = Math.max(0, rpg.classCooldown - 1)
      rpg.raceCooldown = Math.max(0, rpg.raceCooldown - 1)
      if (rpg.poison) {
        rpg.poison--
        if (rpg.poison % 60 === 0) actor.hp = Math.max(1,actor.hp-2)
      }
      if (rpg.curse) rpg.curse--
      actor.mana = Math.min(actor.maxMana ?? 0, (actor.mana ?? 0) + rpg.manaRate * (rpg.curse ? .3 : 1) * (rpg.passive === 'discipline' ? 1.35 : 1))
      if (actor.action === 'consume' && rpg.consuming && actor.elapsed >= CONSUMABLES[rpg.consuming].ticks) {
        this.applySupply(actor,rpg.consuming)
        begin(actor,'idle')
      }
      if (actor.action === 'cast' && rpg.spark && actor.elapsed === 16) {
        this.launch(actor,'spark',19*rpg.spellPower,14,6,rpg.aimPitch??0)
      }
      if(rpg.revival&&actor.action==='cast'&&actor.elapsed===this.revivalTiming(actor).ticks){
        const ally=this.actors.find(candidate=>candidate.id===rpg.revival&&candidate.kind==='human'&&candidate.hp<=0)
        if(ally&&Math.hypot(ally.x-actor.x,ally.y-actor.y,ally.z-actor.z)<1.75&&
          clipSegment({...actor,y:actor.y+1},{...ally,y:ally.y+.38},this.walls,.02)===1){
          ally.hp=Math.ceil(ally.maxHp*(rpg.passive==='faith'?.35:.23))
          ally.posture=0
          ally.stamina=(ally.maxStamina??100)*.35
          ally.effects={}
          begin(ally,'idle')
          applyStatus(ally,'guard',actor.id,this.tick,95,.68)
          this.events.push({...ally,type:'revive',source:actor.id,target:ally.id,yaw:actor.yaw})
        }
        begin(actor,'idle')
      }
      const pending = rpg.pending
      if (pending && actor.action === 'cast' && actor.elapsed === pending.release) {
        const ability = abilityAt(pending.id)
        if (ability) this.releaseAbility(actor,rankedAbility(ability,rpg.ranks?.[ability.id]),pending.pitch)
        else if (isRangedCast(pending.id)) this.releaseRanged(actor,pending.id,pending.pitch)
      }
      if (rpg.race === 'reptile' && actor.action === 'idle' && actor.regen === 0 && this.tick % 60 === 0 &&
          !this.actors.some(enemy => enemy.kind !== 'human' && enemy.hp > 0 && Math.hypot(enemy.x-actor.x,enemy.z-actor.z) < 5))
        actor.hp = Math.min(actor.maxHp, actor.hp + 1)
    }
    if (actor.regen > 0) actor.regen--
    if (--actor.cooldown < 0) actor.cooldown = 0
    if (actor.regen === 0 && actor.action !== 'block') actor.stamina = Math.min(actor.maxStamina ?? 100, actor.stamina + (actor.staminaRate ?? .49)*(actor.rpg?.gift==='meditate'&&actor.action==='idle'&&actor.speed<.1?1.38:1))
    actor.posture = Math.max(0, actor.posture - .3)

    const rule = attackAction(actor.action) ? combatRule(actor,actor.action) : undefined
    const duration = rule ? rule.windup + rule.active + rule.recovery :
      ({ dodge: DODGE.duration, parry: PARRY.duration, cast: actor.rpg?.revival ? 90 : Math.max(34,(actor.rpg?.pending?.release ?? 0)+16), hit: 16, stagger: 48 } as Partial<Record<Action, number>>)[actor.action]
    if (actor.drawTicks===undefined && duration !== undefined && actor.elapsed >= duration) begin(actor, 'idle')

    const x = cmd?.x ?? 0, z = cmd?.z ?? 0
    const magnitude = Math.hypot(x, z)
    const mx = x / Math.max(1, magnitude), mz = z / Math.max(1, magnitude)
    if (actor.action === 'idle' || actor.action === 'block') {
      if (cmd?.targetYaw !== undefined) actor.yaw = cmd.targetYaw
      else if (cmd?.facingYaw !== undefined) actor.yaw = cmd.facingYaw
      else if (magnitude > .06) actor.yaw = heading(x, z)
      if (cmd?.dodge && actor.stamina >= DODGE.cost) {
        actor.dodgeX = magnitude > .06 ? x / magnitude : -Math.sin(actor.yaw)
        actor.dodgeZ = magnitude > .06 ? z / magnitude : -Math.cos(actor.yaw)
        begin(actor, 'dodge', DODGE.cost)
        actor.lastMove='dodge'
        actor.chainUntil=this.tick+DODGE.duration+17
        actor.combo=0
      } else if (cmd?.parry && actor.stamina >= PARRY.cost && actor.body.leftArm.state!=='lost') begin(actor, 'parry', PARRY.cost)
      else if (emit && cmd?.technique) this.technique(actor, cmd.technique, cmd.aimPitch ?? 0)
      else if(cmd?.attack&&actor.rpg&&actor.body.rightArm.state==='lost'){
        if(emit&&actor.stamina>=15){
          begin(actor,'cast',15)
          actor.attackYaw=actor.yaw
          actor.rpg.pending={id:'trip-kick',release:12,pitch:0}
        }
      } else if (cmd?.attack && actor.rpg?.ranged) {
        if(emit) this.prepareRanged(actor,cmd.attack,cmd.aimPitch??0)
      } else if (cmd?.attack) {
        const attack = actor.kind === 'human' ? cmd.attack : 'enemy'
        const chainedSword=actor.rpg?.elite==='blade-flow'&&actor.rpg.weapon==='sword'&&actor.lastMove==='light'&&(actor.chainUntil??0)>=this.tick
        const cost = combatRule(actor,attack).cost * (chainedSword?.78:1) * (actor.rpg?.passive === 'flow' ? .82 : 1) * (1-this.weaponRank(actor)*.025)
        if (actor.stamina >= cost && actor.body.rightArm.state !== 'lost') {
          begin(actor, attack, cost)
          if (attack!=='enemy') {
            if(attack==='light'&&(actor.rpg?.elfUntil??0)>=this.tick){
              actor.elapsed=3
              actor.rpg!.elfUntil=0
            }
            const validChain=Boolean(actor.lastMove&&actor.lastMove!=='heavy'&&(actor.chainUntil??0)>=this.tick)
            const counter=(actor.counterUntil??0)>=this.tick
            actor.combo=counter?3:validChain?Math.min(2,(actor.combo??0)+1):0
            if(counter) actor.counterUntil=0
            actor.lastMove=attack
            const phases=combatRule(actor,attack)
            actor.chainUntil=this.tick+phases.windup+phases.active+phases.recovery+(actor.kit==='drifter'?14:22)
          }
          if (attack === 'enemy') {
            const phase2 = bossRole(actor.role) && actor.hp < actor.maxHp * .52
            actor.pattern = bossRole(actor.role) ? (phase2 ? (actor.strikes++ % 2) + 1 : actor.strikes++ % 3) : 0
            const interval = actor.role ? ENEMIES[actor.role].cooldown : 82
            actor.cooldown = Math.round(interval * (phase2 ? .88 : 1)) + Math.floor(this.random() * 21)
          }
        }
      } else if (cmd?.block && actor.stamina > 1 && !actor.rpg?.ranged && !isTwoHanded(actor.weaponFamily) && actor.body.leftArm.state !== 'lost') {
        if (actor.action !== 'block') begin(actor, 'block')
      } else if (actor.action === 'block') begin(actor, 'idle')
    }

    let dx = 0, dz = 0
    actor.gait = 'idle'
    if (actor.action === 'idle' || actor.action === 'block') {
      const sprint = cmd?.sprint && actor.stamina > .4
      actor.gait = gaitFor(magnitude, { sprint, walk: cmd?.walk, block: actor.action === 'block',
        locked: cmd?.targetYaw !== undefined, enemy: actor.kind !== 'human' })
      if (actor.gait === 'sprint') { actor.stamina -= .37; actor.regen = STAMINA_DELAY }
      const pace = (actor.action === 'block' ? 1.45 : GAITS[actor.gait].pace) *
        (actor.role ? ENEMIES[actor.role].move : actor.mobility ?? 1) * this.legFactor(actor) *
        (1-strength(actor,'slow',this.tick)+strength(actor,'veil',this.tick))
      dx = mx * pace / 60
      dz = mz * pace / 60
    } else if (actor.drawTicks!==undefined) {
      actor.gait=magnitude>.08?'walk':'idle'
      dx=mx*.78/60; dz=mz*.78/60
    } else if (actor.action === 'dodge') {
      const pace = Math.max(0, Math.sin(Math.PI * Math.min(actor.elapsed + 5, 33) / 33)) * .155
      dx = actor.dodgeX * pace * (actor.dodgeScale ?? 1) * this.legFactor(actor)
      dz = actor.dodgeZ * pace * (actor.dodgeScale ?? 1) * this.legFactor(actor)
    } else if (rule && actor.elapsed === rule.windup && (actor.kind === 'human' || actor.role === 'boss' && actor.pattern === 2 || actor.role==='bonebeast')) {
      const lunge = actor.kind === 'human' ? .16 : actor.role==='bonebeast'?.56:.38
      dx = Math.sin(actor.attackYaw) * lunge
      dz = Math.cos(actor.attackYaw) * lunge
    }
    const oldX = actor.x, oldZ = actor.z
    const ground = this.lab.dungeon?.ground
    const next = support(ground,oldX+dx,oldZ+dz)
    const walkingFloor = next!==undefined&&next>actor.y+.28 ? support(ground,oldX+dx,oldZ+dz,actor.y+.28) : next
    if (walkingFloor!==undefined || next===undefined) moveBody(actor, dx, dz, .31, solids)
    if (gravity(actor, ground, this.lab.spawn) && emit) {
      actor.hp = Math.max(0, actor.hp - 25)
      begin(actor, actor.hp > 0 ? 'hit' : 'dead')
    }
    actor.motionX = (actor.x - oldX) * 60
    actor.motionZ = (actor.z - oldZ) * 60
    actor.speed = Math.hypot(actor.motionX, actor.motionZ)
    if (actor.gait !== 'idle') {
      const previousStride = actor.stride
      actor.stride = (actor.stride + actor.speed / (60 * GAITS[actor.gait].stride)) % 1
      if (emit && actor.speed > .4 && (actor.stride < previousStride || (previousStride < .5 && actor.stride >= .5))) {
        this.events.push({ ...actor, type: 'step', source: actor.id })
      }
    }
    if (emit && cmd?.interact && actor.hp > 0) {
      const index = this.drops.findIndex(drop => Math.abs(actor.y-(drop.y ?? support(this.lab.dungeon?.ground,drop.x,drop.z) ?? 0))<.8 && Math.hypot(drop.x - actor.x, drop.z - actor.z) < 1.45)
      if (index >= 0) {
        const drop = this.drops[index]
        if (drop.item && (actor.bagSpace ?? 0) <= 0) {
          this.events.push({ ...drop, type: 'bagfull', source: actor.id, yaw: actor.yaw })
          return
        }
        this.drops.splice(index, 1)
        actor.gold += drop.amount
        if (drop.item) actor.bagSpace!--
        this.events.push({ ...drop, type: drop.item ? 'item' : 'loot', source: actor.id, yaw: actor.yaw, lootId: drop.id })
      } else this.interact(actor)
    }
  }

  useSupply(actor: Actor, item: Consumable) {
    if (!actor.rpg || actor.hp <= 0 || (item==='regeneration'&&!actor.limbs) || (actor.action !== 'idle' && actor.action !== 'block')) return false
    begin(actor,'consume')
    actor.rpg.consuming = item
    return true
  }
  private applySupply(actor: Actor, item: Consumable) {
    const effect = CONSUMABLES[item].effect
    const rpg = actor.rpg!
    if (item === 'bandage' || item === 'health') {
      actor.hp = Math.min(actor.maxHp,actor.hp + Math.round(effect * (rpg.race === 'ashborn' ? .72 : 1)))
      if(item==='bandage'&&actor.effects) delete actor.effects.bleed
      if (item === 'bandage') for (const part of Object.values(actor.body)) {
        part.damage = Math.max(0,part.damage-18)
        if (part.state === 'wounded' && part.damage < 45) part.state = 'healthy'
      }
    } else if (item==='regeneration') {
      const limbs=['rightArm','leftArm','rightLeg','leftLeg'] as const
      const limb=limbs.find(part=>actor.body[part].state==='lost')
      if(limb){
        actor.body[limb]={state:'wounded',damage:45}
        actor.limbs=(actor.limbs??0)&~(1<<limbs.indexOf(limb))
        if(actor.effects)delete actor.effects.bleed
        this.events.push({...actor,type:'regenerate',source:actor.id,target:actor.id,region:limb,yaw:actor.yaw})
      }
    } else if (item === 'vigor') actor.stamina = Math.min(actor.maxStamina ?? 100,actor.stamina+effect)
    else if (item === 'mana') actor.mana = Math.min(actor.maxMana ?? 0,(actor.mana ?? 0)+effect)
    else if (item === 'antidote') {
      rpg.poison=0
      if(actor.effects) delete actor.effects.poison
    } else {
      rpg.curse=0
      if(actor.effects) delete actor.effects.weak
    }
  }
  private targetsInReach(actor: Actor, reach: number, arc = Math.PI) {
    return this.actors.filter(target => target.kind !== 'human' && target.hp > 0 && Math.abs(target.y-actor.y) <= .85 &&
      Math.hypot(target.x-actor.x,target.z-actor.z) <= reach &&
      Math.abs(angleDelta(heading(target.x-actor.x,target.z-actor.z),actor.yaw)) <= arc &&
      clipSegment({ ...actor, y: actor.y + 1 }, { ...target, y: target.y + 1 }, this.walls, 0) === 1)
  }
  private evade(actor:Actor) {
    if(actor.action!=='dodge'||!withinTicks(actor.elapsed,DODGE.safeStart,DODGE.safeEnd)) return false
    if(actor.rpg?.race==='elf') actor.rpg.elfUntil=this.tick+65
    return true
  }
  private legFactor(actor: Actor) {
    const penalty = (part: Region) => actor.body[part].state === 'lost' ? .26 : actor.body[part].state === 'wounded' ? .10 : 0
    return 1-penalty('leftLeg')-penalty('rightLeg')
  }
  private advanceEffects(actor: Actor) {
    if (!actor.effects) return
    for (const key of STATUS) {
      const effect = actor.effects[key]
      if (!effect) continue
      if (this.tick >= effect.until) { delete actor.effects[key]; continue }
      if (this.tick % 60 !== 0 || (key !== 'burn' && key !== 'poison' && key !== 'bleed')) continue
      const source = this.actors.find(candidate => candidate.id === effect.source)
      if (source && actor.hp > 0) this.harm(source,actor,effect.power,0,'torso',true)
    }
  }
  private launch(actor:Actor,shot:Shot,damage:number,posture:number,reach:number,pitch:number,ability?:Ability,speedScale=1,yawOffset=0) {
    if (this.projectiles.length >= PROJECTILE_LIMIT) return
    const profile = PROJECTILE_DATA[shot]
    const dx = Math.sin(actor.attackYaw+yawOffset), dz = Math.cos(actor.attackYaw+yawOffset)
    const speed = profile.speed*speedScale
    const floor = shot === 'snare'
    const from = {x:actor.x,y:actor.y+(floor?.12:1.14),z:actor.z}
    const offset = floor ? .8 : .18
    const to = {x:from.x+dx*offset,y:from.y,z:from.z+dz*offset}
    if (clipSegment(from,to,this.walls,profile.radius*.45) < 1) return
    const ttl = floor ? 420 : Math.ceil(60*reach/speed)
    this.projectiles.push({id:++this.nextProjectile,owner:actor.id,human:actor.kind==='human',shot,...to,
      vx:floor?0:dx*Math.cos(pitch)*speed,vy:floor?0:Math.sin(pitch)*speed,vz:floor?0:dz*Math.cos(pitch)*speed,
      ttl,damage,posture,effect:ability?.effect,duration:ability?.duration,power:ability?.power})
    this.events.push({type:'spell',x:actor.x,z:actor.z,source:actor.id,yaw:actor.attackYaw})
  }
  private advanceProjectiles() {
    if(!this.projectiles.length) return
    const solids=this.cameraSolids
    for (let i=this.projectiles.length-1;i>=0;i--) {
      const shot = this.projectiles[i], profile = PROJECTILE_DATA[shot.shot]
      const from = {x:shot.x,y:shot.y,z:shot.z}
      shot.vy -= profile.gravity/60
      const to = {x:shot.x+shot.vx/60,y:shot.y+shot.vy/60,z:shot.z+shot.vz/60}
      let time = clipSegment(from,to,solids,profile.radius)
      const y = support(this.lab.dungeon?.ground,to.x,to.z,from.y+.18)
      if (y !== undefined && to.y < y) time = 0
      let struck:Actor|undefined, region:Region|undefined
      for (const actor of this.actors) {
        if ((actor.kind==='human')===shot.human || actor.hp<=0) continue
        if (Math.abs(actor.x-from.x)>1.3 || Math.abs(actor.z-from.z)>1.3 || from.y-actor.y>2.5 || from.y-actor.y<-.7) continue
        const hit = traceRegions(from,to,actor,profile.radius)
        if (hit.region && hit.time < time && !this.evade(actor)) { time=hit.time; struck=actor; region=hit.region }
      }
      const source = this.actors.find(actor=>actor.id===shot.owner)
      if (source && struck && region) {
        const frontal = Math.abs(angleDelta(heading(-shot.vx,-shot.vz),struck.yaw))<1.35
        const physical = shot.shot==='arrow'||shot.shot==='bolt'||shot.shot==='snare'
        if (!frontal || struck.action!=='block' || !physical || !this.guard(source,struck,shot.posture)) {
          const damage = shot.damage-(physical ? struck.defense??0 : struck.magicDefense??0)
          this.harm(source,struck,damage,shot.posture,region)
          if(shot.shot==='arrow'||shot.shot==='bolt') this.masterHit(source)
          if(source.rpg?.elite==='fire-keeper'&&shot.effect==='burn')
            source.mana=Math.min(source.maxMana??0,(source.mana??0)+3)
          if (struck.hp>0 && shot.effect) this.inflict(source,struck,shot.effect,shot.duration??60,shot.power??1,shot.shot==='ice')
        }
      }
      if (time<1 || --shot.ttl<=0 || !source) this.projectiles.splice(i,1)
      else Object.assign(shot,to)
    }
  }
  private inflict(source:Actor,target:Actor,effect:NonNullable<Ability['effect']>,duration:number,power:number,cold=false) {
    const race = target.rpg?.race
    const adjusted = effect==='weak' && race==='human' ? power*1.25 : cold && effect==='slow' && race==='reptile' ? Math.min(.68,power*1.3) : power
    const gift=source.rpg?.gift
    const longer=(gift==='elements'&&(effect==='burn'||effect==='slow'))||(gift==='hexes'&&effect==='weak')
    const toxic=source.rpg?.elite==='toxic'&&effect==='poison'
    applyStatus(target,effect,source.id,this.tick,longer||toxic?Math.round(duration*1.24):duration,toxic?adjusted*1.17:adjusted)
  }
  private spendAmmo(actor:Actor,ammo:Ammo) {
    const store = actor.rpg?.ammo
    const count = store?.[ammo]??0
    if(!store||!count) return false
    store[ammo]=count-1
    this.events.push({type:'ammo',source:actor.id,x:actor.x,z:actor.z,yaw:actor.attackYaw,item:ammo})
    return true
  }
  private prepareRanged(actor:Actor,attack:'light'|'heavy',pitch:number) {
    const rpg=actor.rpg!
    if(!rpg.archer||actor.body.leftArm.state==='lost'||actor.body.rightArm.state==='lost') return
    const bow=rpg.ranged==='bow'
    const cost=bow?(attack==='heavy'?19:11):rpg.loaded?5:rpg.elite==='bolt-drill'?5:9
    const ammo=bow?'arrow':'bolt'
    if(actor.stamina<cost || !(rpg.ammo?.[ammo]??0)) return
    const id=bow?(attack==='heavy'?'bow-power':'bow-aim'):rpg.loaded?'crossbow-fire':'crossbow-load'
    const delay=bow?(attack==='heavy'?34:20):rpg.loaded?7:rpg.elite==='bolt-drill'?42:57
    begin(actor,'cast',cost)
    actor.attackYaw=actor.yaw
    rpg.pending={id,release:delay-(rpg.passive==='aim'?3:0)-(rpg.gift==='mobile-shot'?Math.min(8,Math.floor(delay*.25)):0),pitch}
  }
  private releaseRanged(actor:Actor,id:string,pitch:number) {
    const rpg=actor.rpg!
    if(id==='crossbow-load') { rpg.loaded=true; return }
    const bow=rpg.ranged==='bow'
    if(!this.spendAmmo(actor,bow?'arrow':'bolt')) return
    rpg.loaded=false
    const power=id==='bow-power'
    this.launch(actor,bow?'arrow':'bolt',(bow?(power?29:17):39)*(actor.damageScale??1)*(rpg.gift==='precision'&&actor.speed<.18?1.15:1),bow?12:25,bow?(power?18:13):20,pitch)
  }
  private releaseAbility(actor:Actor,ability:Ability,pitch:number) {
    const rpg = actor.rpg!
    if (ability.shot) {
      if ((ability.shot==='arrow'||ability.shot==='bolt') && !this.spendAmmo(actor,ability.shot)) return
      if (ability.shot==='bolt') rpg.loaded=false
      const damage=(ability.damage??0)*(ability.mana ? rpg.spellPower : actor.damageScale??1)
      for(const side of ability.spread?[-ability.spread,0,ability.spread]:[0])
        this.launch(actor,ability.shot,damage,ability.posture??0,ability.reach,pitch,ability,1,side)
      return
    }
    if (ability.kind==='self' && ability.effect) {
      this.inflict(actor,actor,ability.effect,ability.duration??60,ability.power??1)
    } else if (ability.kind==='self' && ability.restoreStamina) {
      actor.stamina=Math.min(actor.maxStamina??100,actor.stamina+ability.restoreStamina)
    } else if (ability.kind==='heal' || ability.kind==='protect') {
      const allies = this.actors.filter(other=>other.kind===actor.kind&&other.hp>0&&Math.hypot(other.x-actor.x,other.y-actor.y,other.z-actor.z)<=ability.reach&&
        clipSegment({...actor,y:actor.y+1},{...other,y:other.y+1},this.walls,0)===1)
      const amplification = rpg.passive==='faith'?1.25:1
      if (ability.kind==='heal') {
        const recipients=ability.area?allies:[allies.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]??actor]
        for(const ally of recipients){
          const mercy=rpg.gift==='mercy'&&ally.hp<ally.maxHp*.39?1.3:1
          const recovery = (ability.power??1)*amplification*mercy*(ally.rpg?.race==='ashborn'?.72:1)
          ally.hp=Math.min(ally.maxHp,ally.hp+Math.round(recovery))
          if(ally.limbs&&(ability.regenerate||rpg.passive==='faith'&&!ability.area)){
            const limbs=['rightArm','leftArm','rightLeg','leftLeg'] as const
            const limb=limbs.find(part=>ally.body[part].state==='lost')
            if(limb){ally.body[limb]={state:'wounded',damage:45};ally.limbs&=~(1<<limbs.indexOf(limb))}
          }
        }
      } else for (const ally of allies) this.inflict(actor,ally,'guard',Math.round((ability.duration??60)*(rpg.gift==='sanctuary'?1.32:1)),(ability.power??1)*amplification)
    } else {
      const enemies = this.targetsInReach({...actor,yaw:actor.attackYaw},ability.reach,ability.area?1.35:.62)
        .sort((a,b)=>Math.hypot(a.x-actor.x,a.z-actor.z)-Math.hypot(b.x-actor.x,b.z-actor.z))
      for (const enemy of enemies.slice(0,ability.area?4:1)) {
        if (this.evade(enemy)) continue
        if (ability.damage) this.harm(actor,enemy,ability.damage*(actor.damageScale??1)-(enemy.defense??0),ability.posture??0,'torso')
        if (ability.effect && enemy.hp>0) this.inflict(actor,enemy,ability.effect,ability.duration??60,ability.power??1)
      }
    }
    this.events.push({type:'spell',x:actor.x,z:actor.z,source:actor.id,yaw:actor.attackYaw})
  }
  private technique(actor: Actor, kind: Technique, pitch:number):boolean {
    const rpg = actor.rpg
    if (!rpg) return false
    if (kind==='primary'||kind==='secondary') {
      const slot = kind==='primary'?1:2
      const equipped=rpg.abilities?.[slot-1]
      // Older run snapshots stored a compact set and derive its slot from the catalog.
      if(equipped&&rpg.technique&&equipped===ROOT_TECHNIQUE[rpg.technique])return this.technique(actor,'class',pitch)
      const raw=rpg.ranks ? (equipped?abilityAt(equipped):undefined) : rpg.abilities?.flatMap(id=>id&&abilityAt(id)?[abilityAt(id)!]:[]).find(candidate=>candidate.slot===slot)
      const ability=raw&&rankedAbility(raw,rpg.ranks?.[raw.id])
      const manaCost=Math.ceil((ability?.mana??0)*(rpg.gift==='runes'?.8:1))
      if (!ability || ability.weapon&&ability.weapon!==rpg.weapon || (ability.shot==='bolt'&&(!rpg.loaded||!rpg.ammo?.bolt||actor.body.leftArm.state==='lost'||actor.body.rightArm.state==='lost')) || (ability.shot==='arrow'&&(rpg.ranged!=='bow'||!rpg.ammo?.arrow||actor.body.leftArm.state==='lost'||actor.body.rightArm.state==='lost')) ||
        (rpg.abilityReady?.[ability.id]??0)>this.tick || (ability.shield&&(!rpg.shield||actor.body.leftArm.state==='lost')) ||
        (ability.counter&&(actor.counterUntil??0)<this.tick) || actor.stamina<(ability.stamina??0) ||
        (actor.mana??0)<manaCost || actor.hp<=(ability.health??0) || rpg.souls<(ability.souls??0)) return false
      begin(actor,'cast',ability.stamina??0)
      actor.attackYaw=actor.yaw
      actor.mana=(actor.mana??0)-manaCost
      actor.hp-=ability.health??0
      rpg.souls-=ability.souls??0
      rpg.pending={id:ability.id,release:ability.windup-(rpg.passive==='aim'?3:0),pitch}
      const timers = rpg.abilityReady??={}
      timers[ability.id]=this.tick+ability.cooldown
      if (ability.counter) actor.counterUntil=0
      return true
    }
    if (kind === 'class') {
      if (rpg.technique==='farmer'&&actor.body.rightArm.state==='lost')return false
      if (!rpg.technique || rpg.classCooldown > 0) return false
      if (rpg.technique === 'farmer') {
        const cost = weaponRule('heavy',actor.kit).cost
        if (actor.stamina < cost) return false
        begin(actor,'heavy',cost)
        rpg.empowered = true
        rpg.classCooldown = 300
      } else if (rpg.technique === 'drifter') {
        const target = this.targetsInReach(actor,1.9,.9)[0]
        if (!target || actor.stamina < 12) return false
        begin(actor,'cast',12)
        this.harm(actor,target,7,44,'torso')
        rpg.classCooldown = 300
      } else {
        if ((actor.mana ?? 0) < 9) return false
        actor.mana! -= 9
        begin(actor,'cast')
        rpg.classCooldown = 180
        rpg.spark = true
        actor.attackYaw = actor.yaw
        rpg.aimPitch = pitch
        return true
      }
      return true
    }
    if (rpg.raceCooldown > 0) return false
    if (rpg.race === 'human') actor.stamina = Math.min(actor.maxStamina ?? 100, actor.stamina + 28)
    else if (rpg.race === 'elf') {
      actor.dodgeX = Math.sin(actor.yaw)
      actor.dodgeZ = Math.cos(actor.yaw)
      begin(actor,'dodge')
    } else if (rpg.race === 'reptile') {
      rpg.poison = rpg.curse = 0
      for (const status of ['poison','bleed','slow'] as const) if (actor.effects) delete actor.effects[status]
      for (const part of Object.values(actor.body)) if (part.state==='wounded') { part.state='healthy'; part.damage=0 }
      actor.hp = Math.min(actor.maxHp,actor.hp + 10)
    } else {
      if (rpg.race === 'ashborn' && rpg.souls < 1) return false
      const targets = this.targetsInReach(actor,rpg.race === 'dwarf' ? 2.2 : 2.8)
      if(!targets.length){
        if(rpg.race!=='dwarf'||rpg.repaired)return false
        rpg.repaired=true
        begin(actor,'cast')
        this.events.push({type:'fieldRepair',source:actor.id,x:actor.x,z:actor.z,yaw:actor.yaw,amount:15})
      } else begin(actor,'cast')
      for (const target of targets) this.harm(actor,target,rpg.race === 'orc' ? 1 : rpg.race === 'dwarf' ? 13 : 20,55,'torso')
      if (rpg.race === 'ashborn') {
        rpg.souls = 0
        actor.hp = Math.min(actor.maxHp,actor.hp + 6)
      }
    }
    rpg.raceCooldown = 720
    this.events.push({ type:'spell', x:actor.x,z:actor.z,source:actor.id,yaw:actor.yaw })
    return true
  }
  private harm(actor: Actor, target: Actor, damage: number, posture: number, region: Region, periodic = false) {
    if (target.hp<=0) return
    const passive=actor.rpg?.passive, gift=actor.rpg?.gift
    if(!periodic&&target.kind!=='human'&&actor.rpg?.race==='ashborn'&&
      (actor.rpg.curse||strength(actor,'weak',this.tick)>0)&&(actor.rpg.curseReady??0)<this.tick){
      actor.rpg.souls=Math.min(5,actor.rpg.souls+1)
      actor.rpg.curseReady=this.tick+120
    }
    const wounded=target.action==='hit'||target.action==='stagger'
    const boost = strength(actor,'rage',this.tick) + strength(target,'mark',this.tick)*(passive==='tracking'?1.5:1)
      +(passive==='anger'&&actor.hp<actor.maxHp*.45?.18:0)+(passive==='opportunist'&&wounded?.18:0)
      +(gift==='fury'&&actor.hp<actor.maxHp*.5?.16:0)+(gift==='finish'&&target.action==='stagger'?.26:0)
      +(gift==='slayer'&&target.kind!=='human'&&target.hp<target.maxHp*.5?.15:0)
    damage=Math.max(1,Math.round((damage-(periodic?0:target.protection?.[region]??0))*(1+boost)*(1-strength(actor,'weak',this.tick))*(1-strength(target,'guard',this.tick))))
    const part = target.body[region]
    if (!periodic) part.damage += damage
    const limb = region!=='head'&&region!=='torso'
    if (limb && target.kind==='human' && part.damage>=82 && damage>=17) {
      part.state='lost'
      const mask=1<<(['rightArm','leftArm','rightLeg','leftLeg'].indexOf(region))
      if(!((target.limbs??0)&mask)){
        applyStatus(target,'bleed',actor.id,this.tick,240,2)
        this.events.push({...target,type:'sever',source:actor.id,target:target.id,region,yaw:actor.attackYaw})
      }
      target.limbs=(target.limbs??0)|mask
    } else if (part.damage>=45 && part.state!=='lost') part.state='wounded'
    target.hp = Math.max(0,target.hp-damage)
    if (target.kind !== 'human') this.threatened.set(target.id,{ id:actor.id,until:this.tick+150 })
    target.posture += posture*(gift==='impact'&&!periodic&&Math.hypot(actor.x-target.x,actor.z-target.z)<1.7?1.16:1)
    const stagger = target.posture >= 55 || target.stamina === 0
    if (stagger) {
      target.posture = 0
      if (actor.rpg?.race === 'orc') actor.stamina = Math.min(actor.maxStamina ?? 100,actor.stamina+8)
    }
    if (!periodic || target.hp<=0) begin(target,target.hp <= 0 ? 'dead' : stagger ? 'stagger' : 'hit')
    this.events.push({ ...target,type:target.kind === 'human' ? 'blood' : 'bone',source:actor.id,target:target.id,region,yaw:actor.attackYaw })
    if (target.hp > 0) return
    this.events.push({ ...target,type:'death',source:actor.id,target:target.id })
    const rpg=actor.rpg
    if (target.kind !== 'human' && rpg && (rpg.race === 'ashborn'||rpg.passive==='harvest'||gift==='spirits')) rpg.souls = Math.min(5,rpg.souls + (gift==='spirits'?2:1))
    if(this.localRpgLoot&&target.kind!=='human'){
      const index=this.actors.indexOf(target)
      const loot=encounterLoot(target.role,this.lab.dungeon?.options.biome??'ash',this.lab.seed,index)
      if(loot&&this.drops.length<248)this.drops.push({id:-1000-index,x:target.x+.27,z:target.z,y:target.y,amount:0,item:loot})
    }
    if (this.combatLoot && target.kind !== 'human') this.drops.push({
      id: -(this.actors.indexOf(target) + 1), x:target.x, z:target.z, y:target.y, amount:target.role ? ENEMIES[target.role].gold : 7
    })
  }

  private weaponRank(actor:Actor) {
    return masteryRank(actor.rpg?.mastery?.[actor.rpg?.weapon??'unarmed']??0)
  }
  private masterHit(actor:Actor) {
    const mastery=actor.rpg?.mastery
    const key=actor.rpg?.weapon
    if(mastery&&key) mastery[key]=Math.min(750,(mastery[key]??0)+(actor.rpg?.gift==='technique'?2:1))
  }
  private guard(source:Actor,target:Actor,posture:number) {
    const sentinel=target.rpg?.elite==='sentinel'&&strength(target,'guard',this.tick)>0
    target.stamina=Math.max(0,target.stamina-posture*(sentinel?.16:target.rpg?.gift==='bulwark'?.25:target.rpg?.passive==='armor'?.34:.52))
    target.regen=STAMINA_DELAY
    target.counterUntil=this.tick+65
    this.events.push({...target,type:'block',source:source.id,target:target.id,yaw:source.attackYaw})
    return target.stamina>0
  }
  private resolveSwing(actor: Actor) {
    if (!attackAction(actor.action)) return
    const rule = combatRule(actor,actor.action)
    if (!withinTicks(actor.elapsed, rule.windup, rule.windup + rule.active)) return
    if (actor.elapsed === rule.windup) this.events.push({ ...actor, type: 'swing', source: actor.id })
    const shot=enemyShot(actor.role,actor.pattern)
    if (shot) {
      if (actor.elapsed===rule.windup) {
        const target = this.actors.find(candidate=>candidate.id===this.focuses.get(actor.id)?.id)
        const pitch = target ? Math.atan2(target.y-actor.y,Math.max(1,Math.hypot(target.x-actor.x,target.z-actor.z))) : 0
        if(actor.role==='high-priest'&&shot==='snare'&&target){
          const from={x:actor.x,y:actor.y+1,z:actor.z},to={x:target.x,y:target.y+1,z:target.z}
          if(this.projectiles.length<PROJECTILE_LIMIT&&Math.abs(actor.y-target.y)<.85&&clipSegment(from,to,this.walls,0)===1){
            this.projectiles.push({id:++this.nextProjectile,owner:actor.id,human:false,shot,x:target.x,y:target.y+.12,z:target.z,
              vx:0,vy:0,vz:0,ttl:280,damage:rule.damage,posture:rule.posture,effect:'weak',duration:200,power:.24})
          }
        }else this.launch(actor,shot,rule.damage,rule.posture,rule.reach,pitch)

      }
      return
    }
    const progress = (actor.elapsed - rule.windup + .5) / rule.active
    const fromAngle = -rule.arc + (progress - .5 / rule.active) * rule.arc * 2
    const toAngle = -rule.arc + (progress + .5 / rule.active) * rule.arc * 2
    const intersects = (point: Vec2, radius: number) =>
      ((actor.role==='boss'||actor.role==='rot-king') && actor.pattern === 1 ? Math.hypot(actor.x-point.x,actor.z-point.z) <= rule.reach :
        sweptBlade(actor, point, actor.attackYaw, fromAngle, toAngle, rule.reach, radius)) &&
      clipSegment({ x: actor.x, y: actor.y + .96, z: actor.z }, { x: point.x, y: actor.y + .96, z: point.z }, this.walls, 0) === 1
    for (const target of this.actors) {
      if (actor.targets.size >= rule.targets) break
      if ((actor.kind === 'human') === (target.kind === 'human') || target.hp <= 0 ||
        actor.targets.has(target.id) || Math.abs(actor.y - target.y) > .85 || !intersects(target, .31)) continue
      actor.targets.add(target.id)
      if (this.evade(target)) continue
      const frontal = Math.abs(angleDelta(heading(actor.x - target.x, actor.z - target.z), target.yaw)) < 1.35
      if (frontal && target.action === 'parry' && withinTicks(target.elapsed, PARRY.start, PARRY.end)) {
        begin(actor, 'stagger')
        target.counterUntil=this.tick+(target.rpg?.gift==='parry'?125:80)
        this.events.push({ ...target, type: 'parry', source: actor.id, target: target.id, yaw: actor.attackYaw })
        return
      }
      if (frontal && target.action==='block' && this.guard(actor,target,rule.posture)) continue
      const yaw=actor.attackYaw+(toAngle+fromAngle)*.5
      const lift=actor.action==='heavy'?1.47-progress*.86:1.06
      const from={x:actor.x,y:actor.y+lift,z:actor.z}
      const through={x:from.x+Math.sin(yaw)*rule.reach,y:from.y,z:from.z+Math.cos(yaw)*rule.reach}
      const region:Region=traceRegions(from,through,target,.12).region??'torso'
      const power = (actor.rpg?.empowered ? 1.32 : 1) * (1+(actor.combo??0)*.065) * (actor.body.rightArm.state==='wounded'?.84:1)
      const damage = Math.max(1, Math.round(rule.damage * (actor.damageScale ?? 1) * power - (target.defense ?? 0)))
      this.harm(actor, target, damage, (rule.posture+this.weaponRank(actor))*power, region)
      if(target.hp>0&&(actor.role==='venomkin'||actor.role==='rot-king'&&actor.pattern===1))this.inflict(actor,target,'poison',230,actor.role==='rot-king'?5:3)
      this.masterHit(actor)
    }
    if (actor.kind !== 'human') return
    for (const entity of this.lab.dungeon?.entities ?? []) {
      if (entity.kind !== 'secretWall' || actor.action !== 'heavy' || this.open.has(entity.id)) continue
      if (!sweptBlade(actor, entity, actor.attackYaw, fromAngle, toAngle, rule.reach, .55)) continue
      const walls = this.walls.filter(wall => wall !== entity.solid)
      if (clipSegment({ ...actor, y: actor.y + .96 }, { ...entity, y: actor.y + .96 }, walls, 0) !== 1) continue
      this.open.add(entity.id)
      this.invalidateWalls()
      this.events.push({ ...entity, type: 'break', yaw: actor.attackYaw, source: actor.id })
    }
    for (const prop of this.lab.props) {
      if (this.broken.has(prop.id) || Math.abs(actor.y-(prop.y??0))>.74|| !intersects(prop, prop.radius)) continue
      this.broken.add(prop.id)
      const amount = 4 + Math.floor(this.random() * 9)
      this.drops.push({ id: prop.id, x: prop.x, z: prop.z, y:prop.y, amount })
      this.events.push({ ...prop, type: 'break', source: actor.id, yaw: actor.attackYaw, amount })
    }
  }
}
