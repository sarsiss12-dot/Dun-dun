import { JOYSTICK_MODES, type JoystickMode } from '../input/joystick.js'
export const HUD_ITEMS = ['stick', 'attack', 'block', 'dodge', 'lock', 'interact', 'camera', 'skills'] as const
export type HudItem = typeof HUD_ITEMS[number]
export interface Position { x: number; y: number }
export interface HudLayout {
  stickSize: number; stickOpacity: number; buttonSize: number; buttonOpacity: number; scale: number
  deadzone: number; joystickMode: JoystickMode; catchRadius: number
  individual: Partial<Record<HudItem, { size: number; opacity: number }>>
  positions: Record<HudItem, Position>
  hidden: { lock: boolean; interact: boolean }
}
export const HUD_DEFAULT: HudLayout = {
  stickSize: 74, stickOpacity: .83, buttonSize: 40, buttonOpacity: .85, scale: 1,
  deadzone: .12, joystickMode:'hybrid', catchRadius:1.85, individual: {},
  positions: {
    stick: { x: .093, y: .798 }, attack: { x: .94, y: .84 }, block: { x: .865, y: .771 },
    dodge: { x: .861, y: .917 }, lock: { x: .934, y: .674 }, interact: { x: .791, y: .843 }, camera: { x: .33, y: .12 },
    // Alpha.11: learned skills sit on a bar above the joystick side of the action cluster. Older layouts get this default.
    skills: { x: .58, y: .9 }
  },
  hidden: { lock: false, interact: false }
}
const clamp = (value: unknown, defaultValue: number, min: number, max: number) =>
  typeof value === 'number' && Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : defaultValue

export function normalizeHud(layout?: Partial<HudLayout>): HudLayout {
  const defaults = HUD_DEFAULT
  return {
    stickSize: clamp(layout?.stickSize, defaults.stickSize, 48, 104),
    stickOpacity: clamp(layout?.stickOpacity, defaults.stickOpacity, .25, 1),
    buttonSize: clamp(layout?.buttonSize, defaults.buttonSize, 32, 60),
    buttonOpacity: clamp(layout?.buttonOpacity, defaults.buttonOpacity, .25, 1),
    scale: clamp(layout?.scale, defaults.scale, .75, 1.3),
    deadzone: clamp(layout?.deadzone, defaults.deadzone, 0, .36),
    joystickMode: layout?.joystickMode && JOYSTICK_MODES.includes(layout.joystickMode) ? layout.joystickMode : defaults.joystickMode,
    catchRadius: clamp(layout?.catchRadius, defaults.catchRadius, 1.25, 2.5),
    individual: Object.fromEntries(HUD_ITEMS.flatMap(id => {
      const item = layout?.individual?.[id]
      return item ? [[id, { size: clamp(item.size, 1, .72, 1.35), opacity: clamp(item.opacity, 1, .25, 1) }]] : []
    })),
    positions: Object.fromEntries(HUD_ITEMS.map(id => [id, {
      x: clamp(layout?.positions?.[id]?.x, defaults.positions[id].x, .04, .96),
      y: clamp(layout?.positions?.[id]?.y, defaults.positions[id].y, id === 'camera' ? .06 : .23, .96)
    }])) as HudLayout['positions'],
    hidden: { lock: layout?.hidden?.lock === true, interact: layout?.hidden?.interact === true }
  }
}

export function hudSize(id: HudItem, layout: HudLayout) {
  return (id === 'stick' ? layout.stickSize : id === 'camera' ? 34 : layout.buttonSize * (id === 'attack' ? 1.1 : id === 'skills' ? .95 : 1)) *
    layout.scale * (layout.individual[id]?.size ?? 1)
}
export function hudOverlap(layout: HudLayout, width: number, height: number) {
  const occupied = HUD_ITEMS.filter(id => (id !== 'lock' && id !== 'interact') || !layout.hidden[id])
  const center = (normalized: number, extent: number, radius: number) => Math.max(radius + 5, Math.min(extent - radius - 5, normalized * extent))
  return occupied.some((id, i) => occupied.slice(i + 1).some(other => {
    const a = layout.positions[id], b = layout.positions[other], r = hudSize(id, layout) * (id === 'skills' ? 2.6 : .5), s = hudSize(other, layout) * (other === 'skills' ? 2.6 : .5)
    return Math.hypot(center(a.x, width, r) - center(b.x, width, s), center(a.y, height, r) - center(b.y, height, s)) < r + s
  }))
}
