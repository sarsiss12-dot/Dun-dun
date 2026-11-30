import type { Race } from '../../shared/rpg/races.js'

export const BODY_PROPORTIONS: Record<Race,{ width:number; height:number; eye:number }> = {
  human:{width:1,height:1,eye:1.66},
  elf:{width:.89,height:1.075,eye:1.78},
  dwarf:{width:1.16,height:.81,eye:1.35},
  orc:{width:1.22,height:1.09,eye:1.81},
  ashborn:{width:.94,height:1.02,eye:1.69},
  reptile:{width:1.04,height:.96,eye:1.59}
}

/** These offsets belong to presentation. Simulation volumes and melee reach use their own values. */
export function eyeLevel(race:Race, crouched:boolean, limbs:number){
  const standing=BODY_PROPORTIONS[race].eye
  const legs=limbs&12
  return standing-(legs===12?.45:legs?.14:0)-(crouched?.09:0)
}
