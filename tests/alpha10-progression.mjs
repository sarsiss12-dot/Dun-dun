// Alpha.10 level 1–30 progression model from the real code tables plus measured route XP.
//   node tests/alpha10-progression.mjs [routes.json ...]  → reports/alpha10-progression.json
import { readFile, writeFile } from 'node:fs/promises'
import { xpForLevel, levelForXp, XP_CLEAR } from '../dist/server/shared/rpg/progression.js'
import { CLASSES } from '../dist/server/shared/rpg/classes.js'
import { SKILLS, rankPrice, rankableSkill } from '../dist/server/shared/rpg/skills.js'
import { branchAllows } from '../dist/server/shared/rpg/class-abilities.js'
import { ENEMIES } from '../dist/server/shared/combat/enemies.js'

const SP_PER_LEVEL=2
const milestones=[2,5,15,30]
const levels=milestones.map(level=>({level,xp:xpForLevel(level),sp:(level-1)*SP_PER_LEVEL}))

// SP to own every skill (and every rank) available on one representative path per root.
const paths=['farmer','drifter','student'].map(root=>{
  const path=[root]
  let node=root
  while(true){const next=CLASSES.find(c=>c.parent===node);if(!next)break;path.push(next.id);node=next.id}
  const owned=SKILLS.filter(skill=>skill.root===root&&(!skill.branch||path.some(id=>branchAllows(id,skill.branch))))
  const byTier={}
  for(const skill of owned){
    const tier=skill.level
    byTier[tier]??={skills:0,sp:0,ranks:0}
    byTier[tier].skills++
    byTier[tier].sp+=skill.sp
    if(rankableSkill(skill.id))byTier[tier].ranks+=rankPrice(1)+rankPrice(2)
  }
  const learn=owned.reduce((n,s)=>n+s.sp,0), ranks=owned.filter(s=>rankableSkill(s.id)).length*(rankPrice(1)+rankPrice(2))
  // Identity: class passive or gift plus the first active of each class tier the path reaches.
  const identity=[5,15,30].map(level=>{
    const tier=owned.filter(s=>s.level===level)
    const gift=tier.find(s=>!rankableSkill(s.id)), active=tier.find(s=>rankableSkill(s.id))
    return {level,sp:(gift?.sp??0)+(active?.sp??0),cumulativeAvailable:(level-1)*SP_PER_LEVEL}
  })
  return {root,path,skills:owned.length,learnSp:learn,rankSp:ranks,totalSp:learn+ranks,availableAt30:levels.at(-1).sp,byTier,identity}
})

const files=process.argv.slice(2)
const measured=[]
for(const file of files){
  const data=JSON.parse(await readFile(file,'utf8'))
  for(const size of [1,2,3,4]){
    const runs=data.outcomes.filter(run=>run.size===size&&!run.result.startsWith('bot-'))
    if(!runs.length)continue
    const perRun=[]
    for(const run of runs)for(const p of run.players){
      // xp is cumulative; per-run gain is approximated by the kill XP plus clear XP of this run.
      perRun.push({xp:p.kills,won:run.result==='success',seconds:run.seconds})
    }
    const chains=new Map()
    for(const run of runs)for(const [i,p] of run.players.entries()){
      const key=run.seed+':'+size+':'+i+':'+p.root
      const list=chains.get(key)??[]
      list.push({xp:p.xp,level:p.level,seconds:run.seconds,result:run.result,depth:run.depth})
      chains.set(key,list)
    }
    const gains=[]
    for(const list of chains.values())for(let i=1;i<list.length;i++)gains.push({xp:list[i].xp-list[i-1].xp,seconds:list[i].seconds})
    const first=[...chains.values()].map(list=>({xp:list[0].xp,seconds:list[0].seconds}))
    const all=[...first,...gains]
    const xpPerRun=all.reduce((n,g)=>n+g.xp,0)/all.length
    const secondsPerRun=all.reduce((n,g)=>n+g.seconds,0)/all.length
    const reached=Math.max(...[...chains.values()].map(list=>list.at(-1).level))
    measured.push({file,balance:data.parameters.balance,bot:data.parameters.bot,size,runs:runs.length,xpPerRun:Math.round(xpPerRun),
      secondsPerRun:Math.round(secondsPerRun),maxLevelReached:reached,
      runsTo:Object.fromEntries(milestones.map(level=>[level,Math.ceil(xpForLevel(level)/xpPerRun)])),
      // Expedition time only; camp preparation and walking between stations are not included.
      hoursTo:Object.fromEntries(milestones.map(level=>[level,+(Math.ceil(xpForLevel(level)/xpPerRun)*secondsPerRun/3600).toFixed(1)]))})
  }
}
const enemyXp=Object.fromEntries(Object.entries(ENEMIES).map(([role,v])=>[role,v.xp]))
const output={method:'Code tables (xpForLevel, 2 SP per level, skill/rank prices) and XP measured per completed route in the Alpha.10 matrix. Debug level jumps are not used.',
  levels,clearXp:XP_CLEAR,enemyXp,paths,measured,checks:{level30:levelForXp(xpForLevel(30)),level29:levelForXp(xpForLevel(30)-1)}}
await writeFile(process.env.ABYSS_TEST_OUTPUT??new URL('../reports/alpha10-progression.json',import.meta.url),JSON.stringify(output,null,2)+'\n')
console.log(JSON.stringify({levels,paths:paths.map(p=>({root:p.root,skills:p.skills,learnSp:p.learnSp,rankSp:p.rankSp,identity:p.identity})),measured:measured.map(m=>[m.balance,m.bot,m.size,m.xpPerRun,m.runsTo,m.hoursTo,m.maxLevelReached])},null,1))
