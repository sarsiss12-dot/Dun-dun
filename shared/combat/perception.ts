import type { Race } from '../rpg/races.js'
import type { Actor, Simulation } from './simulation.js'

export function racialHint(race:Race|undefined,actor:Actor,sim:Simulation,senseRange=0) {
  const nearby=(source:{x:number;y?:number;z:number},reach:number)=>Math.hypot(source.x-actor.x,source.z-actor.z)<reach&&Math.abs((source.y??0)-actor.y)<1.2
  if(race==='orc'&&sim.actors.some(enemy=>enemy.kind!=='human'&&enemy.hp>0&&enemy.hp<enemy.maxHp*.36&&nearby(enemy,8)))
    return 'Kan Kokusu · Yakında yaralı bir düşman var.'
  const entities=sim.lab.dungeon?.entities
  if(!entities)return
  if(race==='elf'&&entities.some(entity=>entity.kind==='trap'&&!sim.open.has(entity.id)&&nearby(entity,5.4)))
    return 'Keskin Duyular · Yakında aktif bir tuzak var.'
  if((race==='dwarf'||race==='elf')&&entities.some(entity=>entity.kind==='secretWall'&&!sim.open.has(entity.id)&&nearby(entity,race==='dwarf'?5.6:3.5)))
    return race==='dwarf'?'Taşın Hafızası · Yakında zayıf bir taş geçit var.':'Keskin Duyular · Yakında gizli bir geçit var.'
  // Perception 7+: any race senses unopened mechanisms within a short, stat-driven radius.
  if(senseRange>0&&entities.some(entity=>(entity.kind==='trap'||entity.kind==='secretWall')&&!sim.open.has(entity.id)&&nearby(entity,senseRange)))
    return 'Algı · Yakında bir düzenek ya da gizli geçit seziyorsun.'
}
