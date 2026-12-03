// Authoritative tick cost on real routes: same seeds, 1–4 tactical bots, alpha9 vs alpha10 profile
// (alpha10 adds party reinforcements and boss armor). Room.step() wall time per 60 Hz tick.
//   npm run build && node tests/alpha10-route-perf.mjs
import { writeFile } from 'node:fs/promises'
import { Room } from '../dist/server/server/sessions/room.js'
import { newCharacter } from '../dist/server/shared/rpg/save.js'
import { DEFAULT_LOOK } from '../dist/server/shared/rpg/races.js'
import { dungeonLab } from '../dist/server/shared/world/dungeon.js'
import { CAMP_POINTS } from '../dist/server/shared/rpg/camp.js'
import { detour } from '../dist/server/shared/world/avoidance.js'
import { setBalanceProfile } from '../dist/server/shared/combat/tuning.js'
import { routeWalk, tacticalCommands, distance, flat } from './alpha10-bot.mjs'

const roots=['farmer','drifter','student']
const quantile=(values,p)=>values[Math.min(values.length-1,Math.floor(p*(values.length-1)+.5))]
const samples=[]
for(const profile of (process.env.ABYSS_PROFILES??'alpha10,alpha11').split(','))for(const seed of [23,91,134])for(const size of [1,2,3,4]){
  setBalanceProfile(profile)
  const world={id:'w-'+seed,ownerId:'o',name:'Ölçüm',seed,depth:0,generator:6,options:{length:'normal',floors:2,biome:['ash','rot','ritual'][seed%3],difficulty:1,traps:1,encounters:1,treasure:1,secrets:true}}
  const room=new Room(false,true,undefined,true,{world,complete(){},release(){}})
  for(let i=0;i<size;i++){
    const character=newCharacter('c'+i,'p'+i,'Gezgin '+String.fromCharCode(65+i),'human',roots[(seed+i)%3],DEFAULT_LOOK)
    room.add('p-'+i,character.name,character.root,undefined,{character,persist(){},release(){}})
  }
  let sequence=1
  while(distance(room.position('p-0'),CAMP_POINTS[0])>1.31&&sequence<1200){
    const host=room.position('p-0')
    room.input('p-0',{type:'input',sequence:sequence++,...flat(host,detour(host,CAMP_POINTS[0],room.simulation.solids)),sprint:true})
    room.step()
  }
  for(const id of room.actorIds)room.ready(id,true)
  if(room.start('p-0')!==undefined)throw Error('start refused')
  const ctx={walk:routeWalk(room.simulation.lab.dungeon),indices:new Map(),bags:new Map(),state:new Map(),policy:'tactical',cohesion:true}
  const times=[]
  for(let tick=0;tick<7200&&room.outcome==='active';tick++){
    tacticalCommands(room,ctx,sequence++)
    const start=performance.now()
    room.step()
    times.push(performance.now()-start)
  }
  times.sort((a,b)=>a-b)
  samples.push({profile,seed,players:size,actors:room.simulation.actors.length,ticks:times.length,outcome:room.outcome,
    medianMs:+quantile(times,.5).toFixed(3),p95Ms:+quantile(times,.95).toFixed(3),p99Ms:+quantile(times,.99).toFixed(3),maxMs:+times.at(-1).toFixed(3)})
  room.dispose()
}
setBalanceProfile('alpha10')
const summary=(process.env.ABYSS_PROFILES??'alpha10,alpha11').split(',').flatMap(profile=>[1,2,3,4].map(players=>{
  const rows=samples.filter(s=>s.profile===profile&&s.players===players)
  return {profile,players,actors:Math.max(...rows.map(r=>r.actors)),p95Ms:Math.max(...rows.map(r=>r.p95Ms)),p99Ms:Math.max(...rows.map(r=>r.p99Ms))}
}))
await writeFile(process.env.ABYSS_TEST_OUTPUT??new URL('../reports/alpha10-route-perf.json',import.meta.url),JSON.stringify({node:process.version,
  method:'Room.step() wall time on real generated routes driven by tactical bots; tick budget is 16.7 ms at 60 Hz.',summary,samples},null,2)+'\n')
console.table(summary)
