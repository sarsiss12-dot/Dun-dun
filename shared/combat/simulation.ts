import { DungeonNavigation } from '../world/navigation.js'
import type { Race } from '../rpg/races.js'
import type { RootKit } from '../characters/kit.js'
import { ENEMIES, enemyRule, type EnemyRole } from './enemies.js'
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

export interface Command {
  x: number; z: number; sprint?: boolean; walk?: boolean; block?: boolean
  attack?: 'light' | 'heavy'; technique?: 'class' | 'race'; dodge?: boolean; parry?: boolean; interact?: boolean; targetYaw?: number; facingYaw?: number
}
export type Action = 'idle' | Attack | 'dodge' | 'block' | 'parry' | 'hit' | 'stagger' | 'cast' | 'consume' | 'dead'
export interface Actor extends Vec2 {
  y: number; fall: number; role?: EnemyRole; pattern: number; strikes: number
  id: string; kit: Kit; swingKit: Kit; kind: 'human' | 'skeleton' | 'guard'; yaw: number; hp: number; maxHp: number
  stamina: number; posture: number; action: Action; elapsed: number; regen: number
  speed: number; motionX: number; motionZ: number; dodgeX: number; dodgeZ: number;
  attackYaw: number; gait: Gait; stride: number; targets: Set<string>
  carrying?: ItemKey[]; bagSpace?: number; maxStamina?: number; staminaRate?: number; damageScale?: number; defense?: number; dodgeScale?: number; mobility?: number
  mana?: number; maxMana?: number
  rpg?: { race: Race; technique?: RootKit; manaRate: number; spellPower: number;
    classCooldown: number; raceCooldown: number; empowered: boolean; souls: number; spark?: boolean; consuming?: Consumable; poison?: number; curse?: number }
  body: ReturnType<typeof createBody>; alert: boolean; cooldown: number; gold: number
}
export interface CombatEvent extends Vec2 {
  type: 'bossAlive' | 'disarm' | 'spell' | 'swing' | 'blood' | 'bone' | 'block' | 'parry' | 'break' | 'loot' | 'step' | 'death' | 'door' | 'key' | 'chest' | 'exit' | 'item' | 'bagfull'
  target?: string; source?: string; yaw: number; region?: Region; amount?: number; item?: ItemKey; instance?: Item; lootId?: number
}
export const combatRule = (actor: Actor, attack: Attack) => attack === 'enemy' ?
  enemyRule(actor.role,actor.pattern) : weaponRule(attack,actor.swingKit)

const attackAction = (action: Action): action is Attack => action === 'light' || action === 'heavy' || action === 'enemy'
export function createActor(id: string, kind: Actor['kind'], point: Vec2 & { y?: number }, kit: Kit = 'armor'): Actor {
  const maxHp = kind === 'human' ? 116 : kind === 'guard' ? 111 : 85
  return { ...point, y: point.y ?? 0, fall: 0, pattern: 0, strikes: 0, id, kind, kit, swingKit: kit, maxHp, hp: maxHp, yaw: Math.PI, stamina: 100, posture: 0,
    action: 'idle', elapsed: 0, regen: 0, speed: 0, motionX: 0, motionZ: 0, dodgeX: 0, dodgeZ: 0, attackYaw: Math.PI, gait: 'idle', stride: 0,
    targets: new Set(), body: createBody(), alert: false, cooldown: 0, gold: 0 }
}
function begin(actor: Actor, action: Action, cost = 0) {
  actor.action = action
  if (actor.rpg) actor.rpg.consuming = undefined
  if (actor.rpg) { actor.rpg.empowered = false; actor.rpg.spark = false }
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
  readonly open = new Set<number>()
  readonly keys = new Set<number>()
  readonly escaped = new Set<string>()
  private obstacleTick = -1
  private immutableObstacles: Solid[] = []
  private readonly threatened = new Map<string, { id: string; until: number }>()
  private readonly focuses = new Map<string, { id: string; until: number }>()
  private readonly navigation?: DungeonNavigation
  private readonly lostSight = new Map<string, { point: Vec2; until: number }>()
  private readonly pursuit = new Map<string, { point?: Vec2; until: number; gates: number }>()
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
      drops: this.drops, threatened: [...this.threatened], focuses: [...this.focuses], lostSight: [...this.lostSight], pursuit: [...this.pursuit], gateRevision:this.gateRevision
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
    for (const collection of [this.broken,this.open,this.keys,this.escaped,this.threatened,this.focuses,this.lostSight,this.pursuit]) collection.clear()
    for (const [i, actor] of data.actors.entries()) Object.assign(this.actors[i], actor, { targets: new Set(actor.targets) })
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
    this.tick = data.tick
    this.random.restore(data.random)
    this.obstacleTick = -1
    return true
  }
  addPlayer(id: string, point = this.lab.spawn, kit: Kit = 'armor') {
    const actor = createActor(id, 'human', { ...point, y: support(this.lab.dungeon?.ground,point.x,point.z) ?? 0 }, kit)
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
    return this.drops.some(drop => Math.abs(actor.y-(drop.y ?? support(this.lab.dungeon?.ground,drop.x,drop.z) ?? 0))<.8 && Math.hypot(drop.x - actor.x, drop.z - actor.z) < 1.45) ||
      Boolean(this.lab.dungeon?.entities.some(entity => entity.kind !== 'secretWall' && Math.abs(actor.y-(entity.y ?? 0)) < .72 &&
        (entity.kind === 'door' || (entity.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(entity.id))) && Math.hypot(entity.x - actor.x, entity.z - actor.z) < 1.46))
  }
  private interact(actor: Actor) {
    const entity = this.lab.dungeon?.entities.find(item => item.kind !== 'secretWall' && Math.abs(actor.y-(item.y ?? 0)) < .72 &&
      (item.kind === 'door' || (item.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(item.id))) && Math.hypot(item.x - actor.x, item.z - actor.z) < 1.46)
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
      if (entity.lock !== undefined && !this.keys.has(entity.lock)) return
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
      this.drops.push({ id: 1000 + entity.id, x: entity.x, z: entity.z, amount: 21 })
      if (this.localRpgLoot) {
        const choices: ItemKey[] = ['sword','buckler','leather','plate','bandage']
        this.drops.push({ id: 2000 + entity.id, x: entity.x + .29, z: entity.z, amount: 0,
          item: choices[(this.lab.seed + entity.id) % choices.length] })
      }
    } else if (entity.kind === 'exit') {
      if (this.actors.some(enemy => enemy.role === 'boss' && enemy.hp > 0)) {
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
      const cmd = actor.kind === 'human' ? commands.get(actor.id) : this.enemyCommand(actor)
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
    this.triggerTraps()
  }
  private enemyCommand(actor: Actor): Command | undefined {
    const profile = actor.role && ENEMIES[actor.role]
    const threat = this.threatened.get(actor.id)
    const focus = this.focuses.get(actor.id)
    let target: Actor | undefined
    let best = Infinity
    for (const other of this.actors) {
      if (other.kind !== 'human' || other.hp <= 0) continue
      const gap = Math.hypot(actor.x - other.x, actor.z - other.z)
      if (gap > Math.max(13, profile ? profile.alert : 0)) continue
      const score = gap - (focus && focus.id === other.id && this.tick < focus.until ? 1.7 : 0) -
        (threat && threat.id === other.id && this.tick < threat.until ? 3.4 : 0)
      if (score >= best || clipSegment({ x: actor.x, z: actor.z, y: actor.y + 1.45 },
        { x: other.x, z: other.z, y: other.y + 1.45 }, this.walls, 0) < 1) continue
      target = other
      best = score
    }
    if (!target) {
      const spotted = this.lostSight.get(actor.id)
      if (!actor.alert || !spotted || this.tick > spotted.until || !this.navigation) { actor.alert = false; return }
      const distance = Math.hypot(spotted.point.x-actor.x,spotted.point.z-actor.z)
      if (distance < .45 || distance > 20) { actor.alert = false; return }
      let route = this.pursuit.get(actor.id)
      if (!route || route.until < this.tick || route.gates !== this.gateRevision) {
        route = { point:this.navigation.waypoint(actor,spotted.point,this.open),until:this.tick+18,gates:this.gateRevision }
        this.pursuit.set(actor.id,route)
      }
      if (!route.point) return
      const dx = route.point.x-actor.x, dz = route.point.z-actor.z, gap = Math.hypot(dx,dz)
      return gap > .18 ? { x:dx/gap,z:dz/gap,targetYaw:heading(dx,dz) } : undefined
    }
    if (focus?.id !== target.id || focus.until <= this.tick) this.focuses.set(actor.id, { id: target.id, until: this.tick + 60 })
    const dx = target.x - actor.x, dz = target.z - actor.z, distance = Math.hypot(dx, dz)
    if (distance < (profile ? profile.alert : actor.kind === 'guard' ? 5.1 : 8.3)) actor.alert = true
    if (!actor.alert) return
    if (this.navigation) {
      const last = this.lostSight.get(actor.id)
      if (!last || last.until < this.tick + 150 || Math.abs(last.point.x-target.x) + Math.abs(last.point.z-target.z) > .4)
        this.lostSight.set(actor.id,{ point:{x:target.x,z:target.z},until:this.tick+180 })
    }
    const targetYaw = heading(dx, dz)
    if (profile && profile.retreat > distance && actor.cooldown > 12) return { x: -dx / distance, z: -dz / distance, targetYaw }
    if (distance > (profile ? profile.approach : 1.46)) return { x: dx / distance, z: dz / distance, targetYaw }
    const guard = actor.kind === 'guard' && actor.cooldown > 8 && (!actor.role || actor.role === 'boss')
    return { x: 0, z: 0, block: guard, targetYaw, attack: actor.cooldown === 0 ? 'light' : undefined }
  }
  predict(actor: Actor, command: Command) {
    if (actor.hp > 0) this.advanceActor(actor, command, this.solids, false)
  }
  private advanceActor(actor: Actor, cmd: Command | undefined, solids: Lab['solids'], emit = true) {
    actor.elapsed++
    if (emit && actor.rpg) {
      const rpg = actor.rpg
      rpg.classCooldown = Math.max(0, rpg.classCooldown - 1)
      rpg.raceCooldown = Math.max(0, rpg.raceCooldown - 1)
      if (rpg.poison) {
        rpg.poison--
        if (rpg.poison % 60 === 0) actor.hp = Math.max(1,actor.hp-2)
      }
      if (rpg.curse) rpg.curse--
      actor.mana = Math.min(actor.maxMana ?? 0, (actor.mana ?? 0) + rpg.manaRate * (rpg.curse ? .3 : 1))
      if (actor.action === 'consume' && rpg.consuming && actor.elapsed >= CONSUMABLES[rpg.consuming].ticks) {
        this.applySupply(actor,rpg.consuming)
        begin(actor,'idle')
      }
      if (actor.action === 'cast' && rpg.spark && actor.elapsed === 16) this.spark(actor)
      if (rpg.race === 'reptile' && actor.action === 'idle' && actor.regen === 0 && this.tick % 60 === 0 &&
          !this.actors.some(enemy => enemy.kind !== 'human' && enemy.hp > 0 && Math.hypot(enemy.x-actor.x,enemy.z-actor.z) < 5))
        actor.hp = Math.min(actor.maxHp, actor.hp + 1)
    }
    if (actor.regen > 0) actor.regen--
    if (--actor.cooldown < 0) actor.cooldown = 0
    if (actor.regen === 0 && actor.action !== 'block') actor.stamina = Math.min(actor.maxStamina ?? 100, actor.stamina + (actor.staminaRate ?? .49))
    actor.posture = Math.max(0, actor.posture - .3)

    const rule = attackAction(actor.action) ? combatRule(actor,actor.action) : undefined
    const duration = rule ? rule.windup + rule.active + rule.recovery :
      ({ dodge: DODGE.duration, parry: PARRY.duration, cast: 34, hit: 16, stagger: 48 } as Partial<Record<Action, number>>)[actor.action]
    if (duration !== undefined && actor.elapsed >= duration) begin(actor, 'idle')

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
      } else if (cmd?.parry && actor.stamina >= PARRY.cost) begin(actor, 'parry', PARRY.cost)
      else if (emit && cmd?.technique && this.technique(actor, cmd.technique)) {
        // The resolved technique consumes this attack opportunity.
      } else if (cmd?.attack) {
        const attack = actor.kind === 'human' ? cmd.attack : 'enemy'
        if (actor.stamina >= weaponRule(attack, actor.kit).cost) {
          begin(actor, attack, weaponRule(attack, actor.kit).cost)
          if (attack === 'enemy') {
            const phase2 = actor.role === 'boss' && actor.hp < actor.maxHp * .52
            actor.pattern = actor.role === 'boss' ? (phase2 ? (actor.strikes++ % 2) + 1 : actor.strikes++ % 3) : 0
            const interval = actor.role ? ENEMIES[actor.role].cooldown : 82
            actor.cooldown = Math.round(interval * (phase2 ? .88 : 1)) + Math.floor(this.random() * 21)
          }
        }
      } else if (cmd?.block && actor.stamina > 1) {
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
      const pace = (actor.action === 'block' ? 1.45 : GAITS[actor.gait].pace) * (actor.role ? ENEMIES[actor.role].move : actor.mobility ?? 1)
      dx = mx * pace / 60
      dz = mz * pace / 60
    } else if (actor.action === 'dodge') {
      const pace = Math.max(0, Math.sin(Math.PI * Math.min(actor.elapsed + 5, 33) / 33)) * .155
      dx = actor.dodgeX * pace * (actor.dodgeScale ?? 1)
      dz = actor.dodgeZ * pace * (actor.dodgeScale ?? 1)
    } else if (rule && actor.elapsed === rule.windup && (actor.kind === 'human' || actor.role === 'boss' && actor.pattern === 2)) {
      const lunge = actor.kind === 'human' ? .16 : .38
      dx = Math.sin(actor.attackYaw) * lunge
      dz = Math.cos(actor.attackYaw) * lunge
    }
    const oldX = actor.x, oldZ = actor.z
    const ground = this.lab.dungeon?.ground
    const next = support(ground, oldX + dx, oldZ + dz)
    if (next === undefined || next <= actor.y + .28) moveBody(actor, dx, dz, .31, solids)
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
    if (!actor.rpg || actor.hp <= 0 || (actor.action !== 'idle' && actor.action !== 'block')) return false
    begin(actor,'consume')
    actor.rpg.consuming = item
    return true
  }
  private applySupply(actor: Actor, item: Consumable) {
    const effect = CONSUMABLES[item].effect
    const rpg = actor.rpg!
    if (item === 'bandage' || item === 'health') {
      actor.hp = Math.min(actor.maxHp,actor.hp + Math.round(effect * (rpg.race === 'ashborn' ? .72 : 1)))
      if (item === 'bandage') for (const part of Object.values(actor.body)) {
        part.damage = Math.max(0,part.damage-18)
        if (part.state === 'wounded' && part.damage < 45) part.state = 'healthy'
      }
    } else if (item === 'vigor') actor.stamina = Math.min(actor.maxStamina ?? 100,actor.stamina+effect)
    else if (item === 'mana') actor.mana = Math.min(actor.maxMana ?? 0,(actor.mana ?? 0)+effect)
    else if (item === 'antidote') rpg.poison = 0
    else rpg.curse = 0
  }
  private targetsInReach(actor: Actor, reach: number, arc = Math.PI) {
    return this.actors.filter(target => target.kind !== 'human' && target.hp > 0 && Math.abs(target.y-actor.y) <= .85 &&
      Math.hypot(target.x-actor.x,target.z-actor.z) <= reach &&
      Math.abs(angleDelta(heading(target.x-actor.x,target.z-actor.z),actor.yaw)) <= arc &&
      clipSegment({ ...actor, y: actor.y + 1 }, { ...target, y: target.y + 1 }, this.walls, 0) === 1)
  }
  private spark(actor: Actor) {
    const target = this.targetsInReach(actor, 6, .23).sort((a,b) => Math.hypot(a.x-actor.x,a.z-actor.z)-Math.hypot(b.x-actor.x,b.z-actor.z))[0]
    this.events.push({ type:'spell', x: target?.x ?? actor.x+Math.sin(actor.yaw)*2, z: target?.z ?? actor.z+Math.cos(actor.yaw)*2,
      source:actor.id, target:target?.id, yaw:actor.yaw })
    if (target) this.harm(actor,target,Math.round(19 * (actor.rpg?.spellPower ?? 1)),14,'torso')
  }
  private technique(actor: Actor, kind: 'class' | 'race') {
    const rpg = actor.rpg
    if (!rpg) return false
    if (kind === 'class') {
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
      actor.body = createBody()
      actor.hp = Math.min(actor.maxHp,actor.hp + 10)
    } else {
      if (rpg.race === 'ashborn' && rpg.souls < 1) return false
      const targets = this.targetsInReach(actor,rpg.race === 'dwarf' ? 2.2 : 2.8)
      if (!targets.length) return false
      begin(actor,'cast')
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
  private harm(actor: Actor, target: Actor, damage: number, posture: number, region: Region) {
    target.body[region].damage += damage
    if (target.body[region].damage >= 45) target.body[region].state = 'wounded'
    target.hp = Math.max(0,target.hp-damage)
    if (target.kind !== 'human') this.threatened.set(target.id,{ id:actor.id,until:this.tick+150 })
    target.posture += posture
    const stagger = target.posture >= 55 || target.stamina === 0
    if (stagger) {
      target.posture = 0
      if (actor.rpg?.race === 'orc') actor.stamina = Math.min(actor.maxStamina ?? 100,actor.stamina+8)
    }
    begin(target,target.hp <= 0 ? 'dead' : stagger ? 'stagger' : 'hit')
    this.events.push({ ...target,type:target.kind === 'human' ? 'blood' : 'bone',source:actor.id,target:target.id,region,yaw:actor.attackYaw })
    if (target.hp > 0) return
    this.events.push({ ...target,type:'death',source:actor.id,target:target.id })
    if (target.kind !== 'human' && actor.rpg?.race === 'ashborn') actor.rpg.souls = Math.min(5,actor.rpg.souls + 1)
    if (this.combatLoot && target.kind !== 'human') this.drops.push({
      id: -(this.actors.indexOf(target) + 1), x:target.x, z:target.z, amount:target.role ? ENEMIES[target.role].gold : 7
    })
  }

  private resolveSwing(actor: Actor) {
    if (!attackAction(actor.action)) return
    const rule = combatRule(actor,actor.action)
    if (!withinTicks(actor.elapsed, rule.windup, rule.windup + rule.active)) return
    if (actor.elapsed === rule.windup) this.events.push({ ...actor, type: 'swing', source: actor.id })
    const progress = (actor.elapsed - rule.windup + .5) / rule.active
    const fromAngle = -rule.arc + (progress - .5 / rule.active) * rule.arc * 2
    const toAngle = -rule.arc + (progress + .5 / rule.active) * rule.arc * 2
    const intersects = (point: Vec2, radius: number) =>
      (actor.role === 'boss' && actor.pattern === 1 ? Math.hypot(actor.x-point.x,actor.z-point.z) <= rule.reach :
        sweptBlade(actor, point, actor.attackYaw, fromAngle, toAngle, rule.reach, radius)) &&
      clipSegment({ x: actor.x, y: actor.y + .96, z: actor.z }, { x: point.x, y: actor.y + .96, z: point.z }, this.walls, 0) === 1
    for (const target of this.actors) {
      if (actor.targets.size >= rule.targets) break
      if ((actor.kind === 'human') === (target.kind === 'human') || target.hp <= 0 ||
        actor.targets.has(target.id) || Math.abs(actor.y - target.y) > .85 || !intersects(target, .31)) continue
      actor.targets.add(target.id)
      if (target.action === 'dodge' && withinTicks(target.elapsed, DODGE.safeStart, DODGE.safeEnd)) continue
      const frontal = Math.abs(angleDelta(heading(actor.x - target.x, actor.z - target.z), target.yaw)) < 1.35
      if (frontal && target.action === 'parry' && withinTicks(target.elapsed, PARRY.start, PARRY.end)) {
        begin(actor, 'stagger')
        this.events.push({ ...target, type: 'parry', source: actor.id, target: target.id, yaw: actor.attackYaw })
        return
      }
      if (frontal && target.action === 'block') {
        target.stamina = Math.max(0, target.stamina - rule.posture * .52)
        target.regen = STAMINA_DELAY
        this.events.push({ ...target, type: 'block', source: actor.id, target: target.id, yaw: actor.attackYaw })
        if (target.stamina > 0) continue
      }
      const region: Region = progress < .29 ? 'leftArm' : progress > .71 ? 'rightArm' : 'torso'
      const power = actor.rpg?.empowered ? 1.32 : 1
      const damage = Math.max(1, Math.round(rule.damage * (actor.damageScale ?? 1) * power - (target.defense ?? 0)))
      this.harm(actor, target, damage, rule.posture * power, region)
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
      if (this.broken.has(prop.id) || !intersects(prop, prop.radius)) continue
      this.broken.add(prop.id)
      const amount = 4 + Math.floor(this.random() * 9)
      this.drops.push({ id: prop.id, x: prop.x, z: prop.z, amount })
      this.events.push({ ...prop, type: 'break', source: actor.id, yaw: actor.attackYaw, amount })
    }
  }
}
