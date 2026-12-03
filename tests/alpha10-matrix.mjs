// Runs the full Alpha.10 balance matrix (A/B arms, validation seeds, skill profiles and gold
// experiments) with up to four parallel processes. Output: reports/alpha10-raw/<arm>.json/.log
//   npm run build && node tests/alpha10-matrix.mjs [arm ...]
import { spawn } from 'node:child_process'
import { mkdir, writeFile } from 'node:fs/promises'
import { createWriteStream } from 'node:fs'

const reference='23,91,134', validation='7,58,211'
const ARMS={
  'a-oldbot-oldgame':{ABYSS_BOT:'alpha9',ABYSS_BALANCE:'alpha9',ABYSS_SEEDS:reference},
  'b-oldbot-newgame':{ABYSS_BOT:'alpha9',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference},
  'c-newbot-oldgame':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha9',ABYSS_SEEDS:reference},
  'd-newbot-newgame':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference},
  'e-validation-oldgame':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha9',ABYSS_SEEDS:validation},
  'f-validation-newgame':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:validation},
  'g-novice-newgame':{ABYSS_BOT:'novice',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference},
  'h-guarded-newgame':{ABYSS_BOT:'guarded',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference},
  'i-gold-party-split':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_GOLD_RULE:'party-split'},
  'j-gold-nearby-split':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_GOLD_RULE:'nearby-split'},
  'k-gold-fair-etiquette':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_LOOT:'fair'},
  'l-afk-first-pickup':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_AFK:'1'},
  'm-afk-party-split':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_AFK:'1',ABYSS_GOLD_RULE:'party-split'},
  // Alpha.11 arms (same bot and seeds; balance alpha11 = alpha10 + depth curve + drifter evade + Rot King minions)
  'q-alpha10-reference':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference},
  'r0-alpha11-no-ai-slots':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_AI_SLOTS:'0'},
  'r-alpha11-reference':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference},
  's-alpha11-validation':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:validation},
  't-alpha11-novice':{ABYSS_BOT:'novice',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference},
  'u-alpha11-deep-solo':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:'23,91',ABYSS_GROUPS:'1',ABYSS_ROUTE_ATTEMPTS:'150',ABYSS_MAX_DEPTH:'200'},
  'v-reward-A-default':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4'},
  'w-reward-B-gold':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_GOLD_RULE:'contribution'},
  'x-reward-C-xp':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_XP_RULE:'contribution'},
  'y-reward-D-both':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_GOLD_RULE:'contribution',ABYSS_XP_RULE:'contribution'},
  'z1-reward-A-afk':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_AFK:'1'},
  'z2-reward-D-afk':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha11',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_AFK:'1',ABYSS_GOLD_RULE:'contribution',ABYSS_XP_RULE:'contribution'},
  'n-afk-nearby-split':{ABYSS_BOT:'tactical',ABYSS_BALANCE:'alpha10',ABYSS_SEEDS:reference,ABYSS_GROUPS:'2,3,4',ABYSS_AFK:'1',ABYSS_GOLD_RULE:'nearby-split'}
}
const selected=process.argv.slice(2).length?process.argv.slice(2):Object.keys(ARMS)
const dir=new URL(process.env.ABYSS_MATRIX_DIR??'../reports/alpha10-raw/',import.meta.url)
await mkdir(dir,{recursive:true})
const queue=[...selected], results={}
async function worker(){
  while(queue.length){
    const arm=queue.shift()
    const started=Date.now()
    const log=createWriteStream(new URL(arm+'.log',dir))
    const code=await new Promise(resolve=>{
      const child=spawn(process.execPath,['tests/alpha10-routes.mjs'],{env:{...process.env,...ARMS[arm],ABYSS_TEST_OUTPUT:new URL(arm+'.json',dir).pathname},stdio:['ignore','pipe','pipe']})
      child.stdout.pipe(log);child.stderr.pipe(log)
      child.on('exit',resolve)
    })
    results[arm]={code,seconds:Math.round((Date.now()-started)/1000),env:ARMS[arm]}
    console.log(arm,code,results[arm].seconds+'s')
  }
}
await Promise.all([worker(),worker(),worker(),worker()])
await writeFile(new URL('matrix.json',dir),JSON.stringify({node:process.version,results},null,2)+'\n')
if(Object.values(results).some(r=>r.code!==0))process.exitCode=1
