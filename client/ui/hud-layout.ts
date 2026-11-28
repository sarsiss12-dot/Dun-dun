export const HUD_ITEMS = ['stick', 'attack', 'block', 'dodge', 'lock', 'interact'] as const
export type HudItem = typeof HUD_ITEMS[number]
export interface Position { x: number; y: number }
export interface HudLayout {
  stickSize: number; stickOpacity: number; buttonSize: number; buttonOpacity: number; scale: number
  positions: Record<HudItem, Position>
  hidden: { lock: boolean; interact: boolean }
}
export const HUD_DEFAULT: HudLayout = {
  stickSize: 74, stickOpacity: .83, buttonSize: 40, buttonOpacity: .85, scale: 1,
  positions: {
    stick: { x: .093, y: .798 }, attack: { x: .94, y: .84 }, block: { x: .865, y: .771 },
    dodge: { x: .861, y: .917 }, lock: { x: .934, y: .674 }, interact: { x: .791, y: .843 }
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
    positions: Object.fromEntries(HUD_ITEMS.map(id => [id, {
      x: clamp(layout?.positions?.[id]?.x, defaults.positions[id].x, .04, .96),
      y: clamp(layout?.positions?.[id]?.y, defaults.positions[id].y, .23, .96)
    }])) as HudLayout['positions'],
    hidden: { lock: layout?.hidden?.lock === true, interact: layout?.hidden?.interact === true }
  }
}
