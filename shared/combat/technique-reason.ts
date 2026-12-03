// Why a G/Z/X/B press would not start a technique right now. Mirrors the checks of
// Simulation.technique(); the simulation (and the server online) stays authoritative — this is only
// the player-facing reason shown on the skill bar and after a refused press.
import { abilityAt, rankedAbility } from '../rpg/class-abilities.js'
import { ROOT_TECHNIQUE } from '../rpg/skills.js'
import { weaponRule } from './rules.js'
import type { Actor, Technique } from './simulation.js'

export function techniqueBlock(actor: Actor, kind: Technique, tick: number): string | undefined {
  const rpg = actor.rpg
  if (!rpg || actor.hp <= 0) return 'Karakter savaşamaz'
  if (actor.action !== 'idle' && actor.action !== 'block') return 'Önceki hareket bitmeli'
  if (kind === 'race') return rpg.raceCooldown > 0 ? 'Irk yeteneği ' + Math.ceil(rpg.raceCooldown / 60) + ' sn bekliyor' : undefined
  if (kind === 'class') {
    if (!rpg.technique) return 'Kök tekniği öğrenilmedi'
    if (rpg.classCooldown > 0) return 'Teknik ' + Math.ceil(rpg.classCooldown / 60) + ' sn bekliyor'
    if (rpg.technique === 'farmer' && actor.body.rightArm.state === 'lost') return 'Sağ kol kullanılamıyor'
    if (rpg.technique === 'farmer' && actor.stamina < weaponRule('heavy', actor.kit).cost) return 'Yetersiz stamina'
    if (rpg.technique === 'drifter' && actor.stamina < 12) return 'Yetersiz stamina'
    return undefined
  }
  const equipped = rpg.abilities?.[kind === 'primary' ? 0 : 1]
  if (!equipped) return 'Bu yuvada yetenek yok · Abyss öğretmeninde ata'
  if (rpg.technique && equipped === ROOT_TECHNIQUE[rpg.technique]) return techniqueBlock(actor, 'class', tick)
  const raw = abilityAt(equipped)
  if (!raw) return 'Bilinmeyen yetenek'
  const ability = rankedAbility(raw, rpg.ranks?.[raw.id])
  const wait = (rpg.abilityReady?.[ability.id] ?? 0) - tick
  if (wait > 0) return ability.title + ' ' + Math.ceil(wait / 60) + ' sn bekliyor'
  if (ability.weapon && ability.weapon !== rpg.weapon) return ability.title + ' bu silahla kullanılamaz'
  if (ability.shield && (!rpg.shield || actor.body.leftArm.state === 'lost')) return ability.title + ' için kalkan gerekir'
  if (ability.counter && (actor.counterUntil ?? 0) < tick) return ability.title + ' başarılı blok veya parry sonrası açılır'
  if (ability.kind === 'strike' && actor.body.rightArm.state === 'lost' && !['trip-kick', 'low-break'].includes(ability.id)) return 'Sağ kol kullanılamıyor'
  if (ability.shot === 'bolt' && (!rpg.loaded || !rpg.ammo?.bolt)) return 'Arbalet dolu değil'
  if (actor.stamina < (ability.stamina ?? 0)) return 'Yetersiz stamina'
  if ((actor.mana ?? 0) < Math.ceil((ability.mana ?? 0) * (rpg.gift === 'runes' ? .8 : 1))) return 'Yetersiz mana'
  if (actor.hp <= (ability.health ?? 0)) return 'Can bedeli karşılanmıyor'
  if (rpg.souls < (ability.souls ?? 0)) return 'Yeterli ruh yok'
  return undefined
}
