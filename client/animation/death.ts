import type { Actor } from '../../shared/combat/simulation.js'

const HOLD=900
const RETIRE=1050

export function corpseLife(actor:Pick<Actor,'kind'|'action'|'elapsed'>) {
  if(actor.action!=='dead'||actor.kind==='human')return { retired:false, sink:0 }
  const fraction=Math.min(1,Math.max(0,(actor.elapsed-HOLD)/(RETIRE-HOLD)))
  return { retired:actor.elapsed>=RETIRE, sink:.64*fraction*fraction }
}
export function deathPose(actor:Pick<Actor,'id'|'role'|'kind'|'elapsed'>) {
  const organic=actor.kind==='human'||actor.role==='rotter'||actor.role==='venomkin'
  const time=Math.max(0,actor.elapsed)
  const fall=Math.min(1,time/(organic?52:40))
  const easeFall=fall*fall*(3-2*fall)
  const settle=Math.min(1,time/132)
  const rest=settle*settle*(3-2*settle)
  const side=(actor.id.charCodeAt(actor.id.length-1)&1)?1:-1
  return { hipY:.865-.67*easeFall-.045*rest, hipX:-easeFall*(organic?1.43:1.55),
    hipZ:side*(.22*easeFall-.05*rest), spineX:-.14*easeFall, spineY:side*.18*easeFall,
    swordX:-.28*easeFall+.1*rest, swordZ:.18+rest*.96, shieldX:-.21*easeFall,
    shieldZ:.14+rest*.75, wrist:-.65*easeFall, elbow:-.08-.18*easeFall, headX:-.3*easeFall,
    thighL:-.32*easeFall, thighR:-.17*easeFall, kneeL:.25*easeFall, kneeR:.15*easeFall }
}
