import type { Kit } from '../characters/kit.js'
import { sweptBlade } from './sweep.js'
import { createBody, type Region } from '../characters/body.js'
import { clipSegment, moveBody } from '../world/collision.js'
import { generateLab, type Lab, type Solid, type Vec2 } from '../world/lab.js'
import { seededRandom } from '../world/random.js'
import { GAITS, gaitFor, type Gait } from './locomotion.js'
import { weaponRule, DODGE, PARRY, STAMINA_DELAY, angleDelta, heading, withinTicks, type Attack } from './rules.js'

export interface Command {
  x: number; z: number; sprint?: boolean; walk?: boolean; block?: boolean
  attack?: 'light' | 'heavy'; dodge?: boolean; parry?: boolean; interact?: boolean; targetYaw?: number; facingYaw?: number
}
export type Action = 'idle' | Attack | 'dodge' | 'block' | 'parry' | 'hit' | 'stagger' | 'dead'
export interface Actor extends Vec2 {
  id: string; kit: Kit; swingKit: Kit; kind: 'human' | 'skeleton' | 'guard'; yaw: number; hp: number; maxHp: number
  stamina: number; posture: number; action: Action; elapsed: number; regen: number
  speed: number; motionX: number; motionZ: number; dodgeX: number; dodgeZ: number;
  attackYaw: number; gait: Gait; stride: number; targets: Set<string>
  body: ReturnType<typeof createBody>; alert: boolean; cooldown: number; gold: number
}
export interface CombatEvent extends Vec2 {
  type: 'swing' | 'blood' | 'bone' | 'block' | 'parry' | 'break' | 'loot' | 'step' | 'death' | 'door' | 'key' | 'chest' | 'exit'
  target?: string; source?: string; yaw: number; region?: Region; amount?: number
}
const attackAction = (action: Action): action is Attack => action === 'light' || action === 'heavy' || action === 'enemy'
export function createActor(id: string, kind: Actor['kind'], point: Vec2, kit: Kit = 'armor'): Actor {
  const maxHp = kind === 'human' ? 116 : kind === 'guard' ? 111 : 85
  return { ...point, id, kind, kit, swingKit: kit, maxHp, hp: maxHp, yaw: Math.PI, stamina: 100, posture: 0,
    action: 'idle', elapsed: 0, regen: 0, speed: 0, motionX: 0, motionZ: 0, dodgeX: 0, dodgeZ: 0, attackYaw: Math.PI, gait: 'idle', stride: 0,
    targets: new Set(), body: createBody(), alert: false, cooldown: 0, gold: 0 }
}
function begin(actor: Actor, action: Action, cost = 0) {
  actor.action = action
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
  readonly drops: (Vec2 & { id: number; amount: number })[] = []
  readonly events: CombatEvent[] = []
  readonly open = new Set<number>()
  readonly keys = new Set<number>()
  readonly escaped = new Set<string>()
  private obstacleTick = -1
  private immutableObstacles: Solid[] = []
  private readonly threatened = new Map<string, { id: string; until: number }>()
  private readonly focuses = new Map<string, { id: string; until: number }>()
  private readonly random: () => number
  tick = 0

  constructor(seed?: number, enemies = true, private combatLoot = false, lab = generateLab(seed) as Lab) {
    this.lab = lab
    this.random = seededRandom(this.lab.seed ^ 12345)
    if (enemies) this.lab.enemySpawns.forEach((point, i) => {
      const enemy = createActor('bone-' + i, i === 0 ? 'skeleton' : 'guard', point)
      enemy.yaw = 0
      this.actors.push(enemy)
    })
  }
  addPlayer(id: string, point = this.lab.spawn, kit: Kit = 'armor') {
    const actor = createActor(id, 'human', point, kit)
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
      ...p, width: p.radius * 1.45, depth: p.radius * 1.45
    }))]
  }
  get cameraSolids() {
    return [...this.solids, ...(this.lab.dungeon?.ceilings ??
      [{ x: 0, z: -1.5, width: 19, depth: 28, bottom: 6, height: 9 }])]
  }
  invalidateWalls() { this.obstacleTick = -1 }
  nearbyInteraction(actor: Actor) {
    return this.drops.some(drop => Math.hypot(drop.x - actor.x, drop.z - actor.z) < 1.45) ||
      Boolean(this.lab.dungeon?.entities.some(entity => entity.kind !== 'trap' &&
        (entity.kind === 'door' || (entity.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(entity.id))) && Math.hypot(entity.x - actor.x, entity.z - actor.z) < 1.46))
  }
  private interact(actor: Actor) {
    const entity = this.lab.dungeon?.entities.find(item => item.kind !== 'trap' &&
      (item.kind === 'door' || (item.kind === 'exit' ? !this.escaped.has(actor.id) : !this.open.has(item.id))) && Math.hypot(item.x - actor.x, item.z - actor.z) < 1.46)
    if (!entity || entity.kind === 'trap') return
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
    } else if (entity.kind === 'exit') this.escaped.add(actor.id)
    this.events.push({ x: entity.x, z: entity.z, type: entity.kind, source: actor.id, yaw: actor.yaw })
  }
  private triggerTraps() {
    if (this.tick % 150 !== 108) return
    for (const trap of this.lab.dungeon?.entities ?? []) {
      if (trap.kind !== 'trap') continue
      for (const actor of this.actors) {
        if (actor.hp <= 0 || Math.hypot(actor.x - trap.x, actor.z - trap.z) > 1.05 ||
            (actor.action === 'dodge' && withinTicks(actor.elapsed, DODGE.safeStart, DODGE.safeEnd))) continue
        actor.hp = Math.max(0, actor.hp - 23)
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
      if (a.hp <= 0 || b.hp <= 0 || a.action === 'dodge' || b.action === 'dodge') continue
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
    const threat = this.threatened.get(actor.id)
    const focus = this.focuses.get(actor.id)
    let target: Actor | undefined
    let best = Infinity
    for (const other of this.actors) {
      if (other.kind !== 'human' || other.hp <= 0) continue
      const gap = Math.hypot(actor.x - other.x, actor.z - other.z)
      if (gap > 13) continue
      const score = gap - (focus && focus.id === other.id && this.tick < focus.until ? 1.7 : 0) -
        (threat && threat.id === other.id && this.tick < threat.until ? 3.4 : 0)
      if (score >= best || clipSegment({ x: actor.x, z: actor.z, y: 1.45 },
        { x: other.x, z: other.z, y: 1.45 }, this.walls, 0) < 1) continue
      target = other
      best = score
    }
    if (!target) { actor.alert = false; return }
    if (focus?.id !== target.id || focus.until <= this.tick) this.focuses.set(actor.id, { id: target.id, until: this.tick + 60 })
    const dx = target.x - actor.x, dz = target.z - actor.z, distance = Math.hypot(dx, dz)
    if (distance < (actor.kind === 'guard' ? 5.1 : 8.3)) actor.alert = true
    if (!actor.alert) return
    const targetYaw = heading(dx, dz)
    if (distance > 1.46) return { x: dx / distance, z: dz / distance, targetYaw }
    const guard = actor.kind === 'guard' && actor.cooldown > 8
    return { x: 0, z: 0, block: guard, targetYaw, attack: actor.cooldown === 0 ? 'light' : undefined }
  }
  predict(actor: Actor, command: Command) {
    if (actor.hp > 0) this.advanceActor(actor, command, this.solids, false)
  }
  private advanceActor(actor: Actor, cmd: Command | undefined, solids: Lab['solids'], emit = true) {
    actor.elapsed++
    if (actor.regen > 0) actor.regen--
    if (--actor.cooldown < 0) actor.cooldown = 0
    if (actor.regen === 0 && actor.action !== 'block') actor.stamina = Math.min(100, actor.stamina + .49)
    actor.posture = Math.max(0, actor.posture - .3)

    const rule = attackAction(actor.action) ? weaponRule(actor.action, actor.swingKit) : undefined
    const duration = rule ? rule.windup + rule.active + rule.recovery :
      ({ dodge: DODGE.duration, parry: PARRY.duration, hit: 16, stagger: 48 } as Partial<Record<Action, number>>)[actor.action]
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
      else if (cmd?.attack) {
        const attack = actor.kind === 'human' ? cmd.attack : 'enemy'
        if (actor.stamina >= weaponRule(attack, actor.kit).cost) {
          begin(actor, attack, weaponRule(attack, actor.kit).cost)
          if (attack === 'enemy') actor.cooldown = 82 + Math.floor(this.random() * 32)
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
      const pace = actor.action === 'block' ? 1.45 : GAITS[actor.gait].pace
      dx = mx * pace / 60
      dz = mz * pace / 60
    } else if (actor.action === 'dodge') {
      const pace = Math.max(0, Math.sin(Math.PI * Math.min(actor.elapsed + 5, 33) / 33)) * .155
      dx = actor.dodgeX * pace
      dz = actor.dodgeZ * pace
    } else if (rule && actor.elapsed === rule.windup && actor.kind === 'human') {
      dx = Math.sin(actor.attackYaw) * .16
      dz = Math.cos(actor.attackYaw) * .16
    }
    const oldX = actor.x, oldZ = actor.z
    moveBody(actor, dx, dz, .31, solids)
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
      const index = this.drops.findIndex(drop => Math.hypot(drop.x - actor.x, drop.z - actor.z) < 1.45)
      if (index >= 0) {
        const [drop] = this.drops.splice(index, 1)
        actor.gold += drop.amount
        this.events.push({ ...drop, type: 'loot', source: actor.id, yaw: actor.yaw })
      } else this.interact(actor)
    }
  }

  private resolveSwing(actor: Actor) {
    if (!attackAction(actor.action)) return
    const rule = weaponRule(actor.action, actor.swingKit)
    if (!withinTicks(actor.elapsed, rule.windup, rule.windup + rule.active)) return
    if (actor.elapsed === rule.windup) this.events.push({ ...actor, type: 'swing', source: actor.id })
    const progress = (actor.elapsed - rule.windup + .5) / rule.active
    const fromAngle = -rule.arc + (progress - .5 / rule.active) * rule.arc * 2
    const toAngle = -rule.arc + (progress + .5 / rule.active) * rule.arc * 2
    const intersects = (point: Vec2, radius: number) =>
      sweptBlade(actor, point, actor.attackYaw, fromAngle, toAngle, rule.reach, radius) &&
      clipSegment({ x: actor.x, y: .96, z: actor.z }, { x: point.x, y: .96, z: point.z }, this.walls, 0) === 1
    for (const target of this.actors) {
      if (actor.targets.size >= rule.targets) break
      if ((actor.kind === 'human') === (target.kind === 'human') || target.hp <= 0 ||
        actor.targets.has(target.id) || !intersects(target, .31)) continue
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
      target.body[region].damage += rule.damage
      if (target.body[region].damage >= 45) target.body[region].state = 'wounded'
      target.hp = Math.max(0, target.hp - rule.damage)
      if (target.kind !== 'human') this.threatened.set(target.id, { id: actor.id, until: this.tick + 150 })
      target.posture += rule.posture
      const stagger = target.posture >= 55 || target.stamina === 0
      if (stagger) target.posture = 0
      begin(target, target.hp <= 0 ? 'dead' : stagger ? 'stagger' : 'hit')
      this.events.push({ ...target, type: target.kind === 'human' ? 'blood' : 'bone', source: actor.id, target: target.id, region, yaw: actor.attackYaw })
      if (target.hp <= 0) {
        this.events.push({ ...target, type: 'death', source: actor.id, target: target.id })
        if (this.combatLoot && target.kind !== 'human') this.drops.push({
          id: -(this.actors.indexOf(target) + 1), x: target.x, z: target.z, amount: 7
        })
      }
    }
    if (actor.kind !== 'human') return
    for (const prop of this.lab.props) {
      if (this.broken.has(prop.id) || !intersects(prop, prop.radius)) continue
      this.broken.add(prop.id)
      const amount = 4 + Math.floor(this.random() * 9)
      this.drops.push({ id: prop.id, x: prop.x, z: prop.z, amount })
      this.events.push({ ...prop, type: 'break', source: actor.id, yaw: actor.attackYaw, amount })
    }
  }
}
