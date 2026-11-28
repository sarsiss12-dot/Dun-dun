import type { RootKit } from '../characters/kit.js'
import { canAdvance } from './classes.js'
import { levelForXp } from './progression.js'
import type { Character } from './save.js'

export interface Skill {
  id: string
  root: RootKit
  name: string
  text: string
  level: number
  sp: number
  prerequisite?: string
}
export const SKILLS: readonly Skill[] = [
  { id:'farm-labor',root:'farmer',name:'Bedensel Emek',text:'Azami stamina ve toparlanma artar.',level:2,sp:1 },
  { id:'farm-sweep',root:'farmer',name:'Güçlü Savuruş',text:'Güçlendirilmiş ağır saldırı. 5 sn bekleme.',level:2,sp:1,prerequisite:'farm-labor' },
  { id:'street-sense',root:'drifter',name:'Sokak İçgüdüsü',text:'Dodge sırasında daha uzağa açıl.',level:2,sp:1 },
  { id:'dirty-trick',root:'drifter',name:'Kirli Numara',text:'Yakındaki düşmanın duruşunu sars. 12 stamina, 5 sn.',level:2,sp:1,prerequisite:'street-sense' },
  { id:'curious-mind',root:'student',name:'Meraklı Zihin',text:'Azami mana ve yenilenme artar.',level:2,sp:1 },
  { id:'arcane-spark',root:'student',name:'Arkan Kıvılcım',text:'6 m içindeki düşmana kıvılcım gönder. 9 mana, 3 sn.',level:2,sp:1,prerequisite:'curious-mind' }
]
export const ROOT_TECHNIQUE = { farmer:'farm-sweep', drifter:'dirty-trick', student:'arcane-spark' } as const
export function advanceClass(character: Character, next: string, inAbyss: boolean) {
  if (!inAbyss || !canAdvance(character.classId, next, levelForXp(character.xp))) return false
  character.classId = next
  return true
}
export function learnSkill(character: Character, id: string, inAbyss: boolean) {
  const skill = SKILLS.find(value => value.id === id)
  if (!inAbyss || !skill || skill.root !== character.root || levelForXp(character.xp) < skill.level ||
    character.sp < skill.sp || character.skills.includes(id) ||
    (skill.prerequisite && !character.skills.includes(skill.prerequisite))) return false
  character.sp -= skill.sp
  character.skills.push(id)
  return true
}
