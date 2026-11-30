import { CLASSES, ROOTS, classNode } from '../../shared/rpg/classes.js'
import { RACES } from '../../shared/rpg/races.js'
import { SKILLS, type Skill } from '../../shared/rpg/skills.js'
import { levelForXp } from '../../shared/rpg/progression.js'
import type { Character } from '../../shared/rpg/save.js'
import type { RootKit } from '../../shared/characters/kit.js'
import { glyphSvg, icon } from './icons.js'

const COLUMN=126, ROW=53
export function treeLayout(root: RootKit) {
  const nodes=CLASSES.filter(node=>node.root===root)
  return nodes.map(node=>{
    const [base,spec,leaf]=node.id.split('-').slice(1).map(Number)
    const tier=[1,5,15,30].indexOf(node.level)
    const slot=tier===0?5.5:tier===1?(base-1)*4+1.5:tier===2?(base-1)*4+(spec-1)*2+.5:(base-1)*4+(spec-1)*2+leaf-1
    return { ...node, x: COLUMN*tier+6, y: slot*ROW+8 }
  })
}
export function classTree(character: Character | undefined, inAbyss: boolean, advance: (id:string)=>void) {
  const tree=document.createElement('section')
  tree.className='class-tree'
  tree.innerHTML='<div class="tree-tools"><div class="tree-roots" aria-label="Kök meslek"></div><div class="tree-zoom"><button type="button" aria-label="Ağacı küçült">−</button><button type="button" aria-label="Ağacı büyüt">+</button></div></div>'+
    '<div class="tree-grid"><div class="tree-scroll" tabindex="0" aria-label="Sınıf grafiği"><div class="tree-canvas"></div></div><aside class="tree-inspect" aria-live="polite"></aside></div>'
  const roots=tree.querySelector('.tree-roots')!
  const viewport=tree.querySelector<HTMLElement>('.tree-scroll')!
  const canvas=tree.querySelector<HTMLElement>('.tree-canvas')!
  const detail=tree.querySelector('.tree-inspect')!
  const zoom=tree.querySelectorAll<HTMLButtonElement>('.tree-zoom button')
  let scale=.91
  let root=character?.root??'farmer'
  const history=new Set<string>()
  for(let id=character?.classId;id;id=classNode(id)?.parent)history.add(id)
  function draw(selectedId:string, focus = true) {
    for(const tab of roots.querySelectorAll('button'))tab.setAttribute('aria-pressed',String(tab.dataset.root===root))
    const nodes=treeLayout(root)
    const byId=new Map(nodes.map(node=>[node.id,node]))
    const selected=byId.get(selectedId)??nodes[0]
    const lines=nodes.flatMap(node=>{
      const parent=node.parent&&byId.get(node.parent)
      return parent ? ['<path d="M'+(parent.x+110)+' '+(parent.y+22)+' C '+(parent.x+119)+' '+(parent.y+22)+','+(node.x-9)+' '+(node.y+22)+','+node.x+' '+(node.y+22)+'"/>'] : []
    })
    canvas.style.zoom=String(scale)
    canvas.innerHTML='<svg class="tree-lines" viewBox="0 0 510 650" aria-hidden="true">'+lines.join('')+'</svg>'
    for(const node of nodes){
      const current=node.id===character?.classId
      const accessible=Boolean(inAbyss&&character&&node.parent===character.classId&&levelForXp(character.xp)>=node.level)
      const button=document.createElement('button')
      button.type='button'
      button.className='tree-node'
      button.dataset.node=node.id
      button.dataset.state=current?'current':history.has(node.id)?'passed':accessible?'available':'locked'
      button.style.insetInlineStart=node.x+'px'
      button.style.insetBlockStart=node.y+'px'
      button.setAttribute('aria-pressed',String(node.id===selected.id))
      button.append(icon(node.id))
      const title=document.createElement('span')
      title.textContent=node.name
      const state=document.createElement('small')
      state.textContent=current?'Mevcut':history.has(node.id)?'Geçildi':accessible?'Açık':'Sv. '+node.level
      title.append(state)
      button.append(title)
      button.onclick=()=>draw(node.id,false)
      canvas.append(button)
    }
    const active=canvas.querySelector<HTMLButtonElement>('[aria-pressed=true]')
    if(focus)requestAnimationFrame(()=>{
      if(!active?.isConnected) return
      const box=active.getBoundingClientRect(), bounds=viewport.getBoundingClientRect()
      viewport.scrollBy({top:box.top-bounds.top-viewport.clientHeight*.42,left:box.left-bounds.left-viewport.clientWidth*.42})
    })
    else active?.focus({preventScroll:true})
    detail.replaceChildren(icon(selected.id))
    const name=document.createElement('h3')
    name.textContent=selected.name
    const req=document.createElement('p')
    req.textContent='Seviye '+selected.level+(selected.parent?' · '+classNode(selected.parent)?.name:' · Kök meslek')
    detail.append(name,req)
    for(const skill of SKILLS.filter(skill=>selected.parent ? skill.branch===selected.id : skill.root===root&&!skill.branch))
      detail.append(skillNote(skill))
    if(character&&selected.parent===character.classId){
      const action=document.createElement('button')
      action.type='button'
      action.textContent='Geçişi incele'
      action.disabled=!inAbyss||levelForXp(character.xp)<selected.level
      action.title=!inAbyss?'Sınıf geçişi Abyss’te yapılır':action.disabled?'Gerekli seviye '+selected.level:''
      action.onclick=()=>advance(selected.id)
      detail.append(action)
    }
    const catalogue=document.createElement('details')
    const label=document.createElement('summary')
    label.textContent='Irk yetenekleri'
    catalogue.append(label)
    for(const race of Object.values(RACES)){
      const line=document.createElement('span')
      line.className='skill-note'
      line.append(icon(race.active[0]),race.name+' · '+race.active[1])
      catalogue.append(line)
    }
    detail.append(catalogue)
  }
  for(const [id,name] of Object.entries(ROOTS)){
    const tab=document.createElement('button')
    tab.type='button'
    tab.dataset.root=id
    tab.append(icon(id),name)
    tab.onclick=()=>{root=id as RootKit;draw(character?.root===root?character.classId:root)}
    roots.append(tab)
  }
  zoom[0].onclick=()=>{scale=Math.max(.66,scale-.13);canvas.style.zoom=String(scale)}
  zoom[1].onclick=()=>{scale=Math.min(1.3,scale+.13);canvas.style.zoom=String(scale)}
  draw(character?.classId??root)
  return tree
}

function skillNote(skill:Skill) {
  const row=document.createElement('p')
  row.className='skill-note'
  row.append(icon(skill.id))
  const body=document.createElement('span')
  const title=document.createElement('strong')
  title.textContent=skill.name+' · '+skill.sp+' SP'
  const notes=document.createElement('small')
  notes.textContent=skill.text+(skill.prerequisite?' Ön koşul: '+SKILLS.find(entry=>entry.id===skill.prerequisite)?.name+'.':'')
  body.append(title,notes)
  row.append(body)
  return row
}
