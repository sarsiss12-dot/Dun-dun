import type { Race } from '../../shared/rpg/races.js'

const profiles: Record<Race, { seconds: number; chest: number; sway: number; shoulder: number; glance: number }> = {
  human: { seconds: 4.3, chest: .023, sway: .027, shoulder: .021, glance: .052 },
  elf: { seconds: 4.9, chest: .018, sway: .016, shoulder: .015, glance: .068 },
  dwarf: { seconds: 4.5, chest: .036, sway: .028, shoulder: .036, glance: .029 },
  orc: { seconds: 3.8, chest: .034, sway: .041, shoulder: .032, glance: .042 },
  ashborn: { seconds: 5.8, chest: .016, sway: .012, shoulder: .011, glance: .034 },
  reptile: { seconds: 5.2, chest: .025, sway: .021, shoulder: .017, glance: .081 },
}

export function idleOffset(id: string) {
  let hash = 2166136261
  for (let i = 0; i < id.length; i++) hash = Math.imul(hash ^ id.charCodeAt(i), 16777619)
  return (hash >>> 0) / 4294967296 * 47
}

export function idleMotion(race: Race, seconds: number, offset: number, exertion: number, life: number, undead: boolean) {
  const profile = profiles[race]
  const strain = Math.max(0, Math.min(1, exertion))
  const breath = Math.cos((seconds + offset) * Math.PI * 2 / (profile.seconds * (1 - strain * .39)))
  const balance = Math.sin((seconds + offset * 1.7) * (undead ? .66 : .89))
  const glance = Math.sin(seconds * .42 + offset * 2) ** 9
  const pulse = (seconds + offset * 1.33) % (4.1 + offset % 2.7)
  return {
    breath: undead ? 0 : breath * profile.chest * (1 + strain * .66),
    balance: balance * profile.sway,
    shoulder: undead ? balance * .014 : breath * profile.shoulder,
    glance: glance * profile.glance,
    pain: undead ? 0 : Math.max(0, .44 - life) * .23,
    blink: undead || pulse > .17 ? 1 : 1 - Math.sin(pulse / .17 * Math.PI) * .92,
  }
}

export const RACE_MOTION:Record<Race,{ lean:number; roll:number; weight:number }> = {
  human:{lean:0,roll:1,weight:1}, elf:{lean:.03,roll:.67,weight:.64},
  dwarf:{lean:-.025,roll:1.15,weight:1.12}, orc:{lean:.066,roll:1.3,weight:1.31},
  ashborn:{lean:-.017,roll:.58,weight:.75}, reptile:{lean:.047,roll:.95,weight:1.08},
}
