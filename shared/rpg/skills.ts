import { ABILITIES, CLASS_PASSIVES, abilityAt, branchAllows } from './class-abilities.js'
import type { RootKit } from '../characters/kit.js'
import { ADVANCED } from './advanced-abilities.js'
import { SPECIALIZATIONS } from './specializations.js'
import { canAdvance, classNode } from './classes.js'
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
  branch?:string
}
export const SKILLS: readonly Skill[] = [
  { id:'farm-labor',root:'farmer',name:'Bedensel Emek',text:'Azami stamina ve toparlanma artar.',level:2,sp:1 },
  { id:'farm-sweep',root:'farmer',name:'Güçlü Savuruş',text:'Güçlendirilmiş ağır saldırı. 5 sn bekleme.',level:2,sp:1,prerequisite:'farm-labor' },
  { id:'street-sense',root:'drifter',name:'Sokak İçgüdüsü',text:'Dodge sırasında daha uzağa açıl.',level:2,sp:1 },
  { id:'dirty-trick',root:'drifter',name:'Kirli Numara',text:'Yakındaki düşmanın duruşunu sars. 12 stamina, 5 sn.',level:2,sp:1,prerequisite:'street-sense' },
  { id:'curious-mind',root:'student',name:'Meraklı Zihin',text:'Azami mana ve yenilenme artar.',level:2,sp:1 },
  { id:'arcane-spark',root:'student',name:'Arkan Kıvılcım',text:'Fiziksel bir büyü mermisi gönder. 9 mana, 3 sn.',level:2,sp:1,prerequisite:'curious-mind' },
  ...CLASS_PASSIVES.map(([branch,passive,name,text]):Skill=>({id:passive,root:branch.split('-')[0] as RootKit,name,text,branch,level:5,sp:1})),
  ...[...SPECIALIZATIONS,...ADVANCED].map(spec=>({id:spec.gift,root:spec.branch.split('-')[0] as RootKit,name:spec.title,text:spec.text,branch:spec.branch,level:classNode(spec.branch)!.level,sp:classNode(spec.branch)!.level===30?4:2})),
  ...ABILITIES.map(ability=>({id:ability.id, root:ability.branch.split('-')[0] as RootKit,name:ability.title,
    text:ability.description+' '+(ability.mana?ability.mana+' mana. ':ability.stamina+' stamina. ')+ability.cooldown/60+' sn.',
    branch:ability.branch,level:classNode(ability.branch)!.level,sp:classNode(ability.branch)!.level===30?6:classNode(ability.branch)!.level===15?3:2,
    prerequisite:CLASS_PASSIVES.find(entry=>entry[0]===ability.branch)?.[1]??[...SPECIALIZATIONS,...ADVANCED].find(entry=>entry.branch===ability.branch)?.gift}))
]
export const ROOT_TECHNIQUE = { farmer:'farm-sweep', drifter:'dirty-trick', student:'arcane-spark' } as const
export function advanceClass(character: Character, next: string, inAbyss: boolean) {
  if (!inAbyss || !canAdvance(character.classId, next, levelForXp(character.xp))) return false
  character.classId = next
  return true
}
const foreignPassive=(character:Character,skill:Skill)=>character.race==='human'&&skill.root!==character.root&&!skill.branch&&!skill.prerequisite
export function skillsFor(character:Character){
  return SKILLS.flatMap(skill=>{
    if(skill.root===character.root)return !skill.branch||branchAllows(character.classId,skill.branch)?[skill]:[]
    if(!foreignPassive(character,skill))return []
    if(character.skills.includes(skill.id)||!SKILLS.some(other=>foreignPassive(character,other)&&character.skills.includes(other.id)))
      return [{...skill,level:5,sp:2,text:skill.text+' Doğuştan Öğrenci.'}]
    return []
  })
}
export function learnSkill(character: Character, id: string, inAbyss: boolean) {
  const skill=skillsFor(character).find(value=>value.id===id)
  if (!inAbyss || !skill || levelForXp(character.xp) < skill.level ||
    character.sp < skill.sp || character.skills.includes(id) ||
    (skill.prerequisite && !character.skills.includes(skill.prerequisite))) return false
  character.sp -= skill.sp
  character.skills.push(id)
  return true
}

export function rankableSkill(id:string) { return Boolean(abilityAt(id) || Object.values(ROOT_TECHNIQUE).some(technique=>technique===id)) }
export function skillRank(character:Character,id:string) { return character.skills.includes(id)?character.skillRanks?.[id]??1:0 }
export const rankPrice=(current:number)=>current===1?3:5
export function upgradeSkill(character:Character,id:string,inAbyss:boolean) {
  const current=skillRank(character,id), skill=skillsFor(character).find(value=>value.id===id)
  if(!inAbyss||!rankableSkill(id)||!skill||current<1||current>=3||character.sp<rankPrice(current)||
    levelForXp(character.xp)<skill.level+current*2)return false
  character.sp-=rankPrice(current)
  const ranks=character.skillRanks??={}
  ranks[id]=current+1
  return true
}
export function bindSkill(character:Character,key:string,inAbyss:boolean) {
  const match=/^([12]):([a-z-]{1,60}|none)$/.exec(key)
  if(!inAbyss||!match)return false
  const id=match[2]
  if(id!=='none'&&!canSlot(character,id))return false
  const slots=character.activeSkills??=[...defaultSlots(character)]
  const at=Number(match[1])-1
  if(id!=='none'&&slots[1-at]===id)slots[1-at]=null
  slots[at]=id==='none'?null:id
  return true
}
function defaultSlots(character:Character) {
  return ([1,2] as const).map(slot=>ABILITIES.find(ability=>ability.slot===slot&&classNode(ability.branch)?.level===5&&
    branchAllows(character.classId,ability.branch)&&character.skills.includes(ability.id))?.id??null)
}
export function canSlot(character:Pick<Character,'root'|'classId'|'skills'>,id:string) {
  if(!character.skills.includes(id))return false
  const ability=abilityAt(id)
  return ROOT_TECHNIQUE[character.root]===id||Boolean(ability&&branchAllows(character.classId,ability.branch))
}
export function activeSlots(character:Character) {
  return (character.activeSkills??defaultSlots(character)).map(id=>id&&canSlot(character,id)?id:null)
}
