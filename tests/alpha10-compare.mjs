// Prints a Markdown comparison of Alpha.10 route-matrix outputs.
//   node tests/alpha10-compare.mjs label=path.json ...
import { readFile } from 'node:fs/promises'

const arms=[]
for(const arg of process.argv.slice(2)){
  const [label,file]=arg.includes('=')?arg.split('='):[arg,arg]
  arms.push({label,data:JSON.parse(await readFile(file,'utf8'))})
}
const pct=x=>x===null||x===undefined?'–':Math.round(x*100)+'%'
const top=(obj,n=3)=>Object.entries(obj??{}).sort((a,b)=>b[1]-a[1]).slice(0,n).map(([k,v])=>k+' '+(v<1?pct(v):v)).join(', ')||'–'
console.log('| Kol | Grup | Deneme | Başarı | Yenilgi | Bot zaman aşımı | Başarı oranı | En yüksek derinlik | Ölüm/sefer | Boss sn (medyan) | Kalan altın p10/medyan/p90 | Sıfır gelir | Çanta yükseltmesi | En yüksek seviye |')
console.log('| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: | ---: | ---: |')
for(const {label,data} of arms)for(const s of data.summary)
  console.log('| '+[label,s.group,s.runs,s.success,s.failed,s.timeouts,pct(s.successRate),s.highestDepth,s.deathsPerRun??'–',
    s.bossSeconds.median?s.bossSeconds.median.toFixed(1):'–',[s.retained.p10,s.retained.median,s.retained.p90].join(' / '),pct(s.retained.zeroShare),s.bagUpgrades,s.maxLevel].join(' | ')+' |')
console.log()
console.log('| Kol | Solo kök | Başarı / tamamlanan | Ölüm nedenleri |')
console.log('| --- | --- | --- | --- |')
for(const {label,data} of arms)for(const [root,s] of Object.entries(data.soloByRoot??{}))
  console.log('| '+[label,root,s.success+' / '+s.completed,top(s.deathCauses)].join(' | ')+' |')
console.log()
console.log('| Kol | Grup | Hasar payı (ilk 3) | Ölüm nedenleri (ilk 3) |')
console.log('| --- | ---: | --- | --- |')
for(const {label,data} of arms)for(const s of data.summary)console.log('| '+[label,s.group,top(s.damageShare),top(s.deathCauses)].join(' | ')+' |')
console.log()
// Gold source and role split from completed runs.
console.log('| Kol | Grup | Altın kaynağı düşman/sandık/diğer | Kök başına medyan kazanç (Çiftçi/Serseri/Öğrenci) | Sefer başı toplam altın medyanı |')
console.log('| --- | ---: | --- | --- | ---: |')
const median=values=>{if(!values.length)return '–';const s=values.slice().sort((a,b)=>a-b);return s[Math.floor((s.length-1)/2)]}
for(const {label,data} of arms)for(const size of [1,2,3,4]){
  const runs=data.outcomes.filter(r=>r.size===size&&!r.result.startsWith('bot-'))
  if(!runs.length)continue
  const players=runs.flatMap(r=>r.players)
  const sum=k=>players.reduce((n,p)=>n+(p.gold?.[k]??0),0)
  const total=sum('enemy')+sum('chest')+sum('other')||1
  const byRoot=['farmer','drifter','student'].map(root=>median(players.filter(p=>p.root===root).map(p=>p.earned)))
  console.log('| '+[label,size,[sum('enemy'),sum('chest'),sum('other')].map(v=>pct(v/total)).join(' / '),byRoot.join(' / '),median(runs.map(r=>r.players.reduce((n,p)=>n+p.earned,0)))].join(' | ')+' |')
}
console.log()
console.log('| Kol | Boss | Grup | Boss odasına varılan | Öldürülen | Medyan / p90 sn | Boss kaynaklı oyuncu ölümü |')
console.log('| --- | --- | ---: | ---: | ---: | --- | ---: |')
for(const {label,data} of arms)for(const role of ['boss','rot-king','high-priest'])for(const size of [1,2,3,4]){
  const runs=data.outcomes.filter(r=>r.size===size&&!r.result.startsWith('bot-')&&r.boss.some(b=>b.role===role))
  const engaged=runs.filter(r=>r.boss.some(b=>b.role===role&&b.health<b.max))
  if(!engaged.length)continue
  const killed=engaged.filter(r=>r.boss.some(b=>b.role===role&&b.health===0))
  const times=killed.map(r=>r.boss.find(b=>b.role===role).seconds).filter(x=>x!==undefined).sort((a,b)=>a-b)
  const deaths=engaged.flatMap(r=>r.players.flatMap(p=>p.deaths)).filter(d=>d.cause===role).length
  const q=p=>times.length?times[Math.min(times.length-1,Math.floor(p*(times.length-1)+.5))].toFixed(1):'–'
  console.log('| '+[label,role,size,engaged.length,killed.length,q(.5)+' / '+q(.9),deaths].join(' | ')+' |')
}
