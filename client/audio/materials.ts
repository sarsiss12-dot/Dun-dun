import type { Actor } from '../../shared/combat/simulation.js'
import type { HitMaterial } from './lab-audio.js'

/** Cosmetic only: which material layer a hit on this actor sounds like. No gameplay value is read or changed. */
export function hitMaterial(actor: Actor): HitMaterial {
  if (actor.kind === 'human') {
    const torso = actor.protection?.torso ?? 0
    return torso >= 6 ? 'metal' : torso > 0 ? 'leather' : 'flesh'
  }
  switch (actor.role) {
    case 'knight': case 'boss': return 'metal'
    case 'mage': case 'warlock': case 'high-priest': return 'leather'
    case 'rotter': case 'rot-king': case 'brute': case 'venomkin': return 'flesh'
    default: return 'bone'
  }
}
