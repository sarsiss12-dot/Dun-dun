import type { Operation } from '../protocol/economy.js'
import { STATS, trainable, type Stats } from './progression.js'
import type { Character } from './save.js'
import { advanceClass, bindSkill, learnSkill, upgradeSkill } from './skills.js'

/** The caller verifies the Abyss station, ownership and the operation receipt. */
export function trainInAbyss(character: Character, operation: Operation) {
  switch (operation.kind) {
    case 'train': {
      const stat = operation.key as keyof Stats
      if (!STATS.includes(stat) || character.sp < 1 || !trainable(character.stats, stat)) return false
      character.sp--
      character.stats[stat]++
      return true
    }
    case 'advance': return advanceClass(character, operation.key, true)
    case 'learn': return learnSkill(character, operation.key, true)
    case 'rank': return upgradeSkill(character, operation.key, true)
    case 'bind': return bindSkill(character, operation.key, true)
    default: return false
  }
}
