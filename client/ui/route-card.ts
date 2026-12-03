import { BIOME_NAMES, depthSummary, type Route } from '../../shared/rpg/routes.js'
import type { DungeonOptions } from '../../shared/world/dungeon-options.js'
import { glyphSvg } from './icons.js'

const illustrations = {
  ash: ['#382b28','#db9a52','M0 72h180v32H0zM14 71V34h16v37m120 0V28h14v43M57 72V31a33 33 0 0 1 66 0v41M62 72V34a28 28 0 0 1 56 0v38M70 89l20-50 20 50'],
  rot: ['#23382f','#9eac77','M0 78l34-15 32 16 33-11 37 9 44-10v37H0zM22 79V53l9-12 13 8 2 26m80-1V42l10-12 15 7 2 34M17 0l18 27 22 8 18 20M164 0l-21 22-24 7-17 17'],
  ritual: ['#312434','#c083a4','M0 78h180v26H0zM18 76V9h14v67m117 0V9h13v67M48 80h84m-72-6h60m-42-7h25m-12-52 29 33-29 16-29-16zM91 24l18 24-18 10-18-10z'],
  frost: ['#1c3244','#a6d9e7','M0 0h180v10l-25 34-12-25-13 46-18-54-19 23-13-26-32 28-12-21-19 33L0 15zM0 92l42-24 24 8 25-34 25 35 29-15 35 28v14H0z'],
  mine: ['#392e25','#d7a770','M0 89h180v15H0zM13 83l14-59 20-14h89l19 17 15 56M40 80l9-46 9-7h64l10 8 10 45m-81 9 25-56 23 56M60 60h63m-56 15h51M29 27l13 14m112-14-14 14'],
  scarlet: ['#352229','#dd866a','M0 9l40 25 21 32-31 38H0zm180 0-37 19-23 38 29 38h31zM28 64h130v12H28zm7 12-5 24m113-24 7 24M29 57h122m-105 0v17m24-17v17m25-17v17m25-17v17'],
} as const satisfies Record<DungeonOptions['biome'],readonly [string,string,string]>
export function routeCard(biome:DungeonOptions['biome'], title:string, risk:string, reward:string, action:HTMLButtonElement, options?:DungeonOptions) {
  const [stone,glow,path]=illustrations[biome]
  const card=document.createElement('article')
  card.className='route-card'
  card.dataset.biome=biome
  const art=document.createElement('div')
  art.className='route-art'
  art.style.setProperty('--route-stone',stone)
  art.style.setProperty('--route-glow',glow)
  art.innerHTML='<svg viewBox="0 0 180 104" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path d="'+path+'"/></svg>'+glyphSvg(biome)
  const head=document.createElement('h4')
  head.textContent=options?title:BIOME_NAMES[biome]
  const description=document.createElement('div')
  description.className='route-description'
  if(options){
    const meta=document.createElement('small')
    meta.textContent=({short:'5–8',normal:'8–15',long:'15–25'}[options.length])+' oda hedefi · '+options.floors+' seviye · Zorluk '+options.difficulty
    description.append(meta)
  }else if(title!==BIOME_NAMES[biome]){
    const meta=document.createElement('small')
    meta.textContent=title
    description.append(meta)
  }
  for(const [key,value] of [['danger',risk],['gold',reward]]){
    if(!value)continue
    const line=document.createElement('span')
    line.innerHTML=glyphSvg(key)
    line.append(value)
    description.append(line)
  }
  card.append(art,head,description,action)
  return card
}

export const localRouteCard=(route:Route,button:HTMLButtonElement)=>{
  const card=routeCard(route.options.biome,route.title,route.risk,route.reward,button,route.options)
  const depth=document.createElement('small')
  depth.className='route-depth-scale'
  depth.textContent=depthSummary(route.depth??1)
  card.querySelector('.route-description')?.append(depth)
  return card
}
