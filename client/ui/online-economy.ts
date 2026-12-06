import { RESIDENTS, residentNote } from '../assets/camp-npcs.js'
import { abilityAt } from '../../shared/rpg/class-abilities.js'
import { localId } from '../persistence/local-id.js'
import { bagCapacity, isConsumable, itemTemplate, quantity, template, type ItemKey } from '../../shared/rpg/items.js'
import { buyPrice, salePrice } from '../../shared/rpg/economy.js'
import { classNode } from '../../shared/rpg/classes.js'
import { activeSlots, canSlot, learnNotice, rankableSkill, rankPrice, skillRank, SKILLS, skillsFor, slotState } from '../../shared/rpg/skills.js'
import { STATS } from '../../shared/rpg/progression.js'
import { classTree } from './class-tree.js'
import { icon } from './icons.js'
import { attachComparison, confirmAction, equippedGrid, fillEmpty, gearJournal, itemCard, itemGrid, statCard } from './rpg-visuals.js'
import type { PanelLayout } from './panel-layout.js'
import type { EconomyCommand, EconomyPacket, InventoryView, Operation, Service, TradeView } from '../../shared/protocol/economy.js'

const titles:Record<Service|'expedition',string>={gear:'Çevrimiçi ekipman',merchant:'Tüccar',smith:'Demirci',stash:'Ortak depo',training:'Eğitim ve SP',teacher:'Büyü öğretmeni',expedition:'Sefer çantası'}
const button = (label:string,action:()=>void)=>{
  const element=document.createElement('button')
  element.type='button'
  element.textContent=label
  element.addEventListener('click',action)
  return element
}
const line=(text:string,...controls:HTMLElement[])=>{
  const element=document.createElement('div')
  element.className='rpg-slot'
  const textNode=document.createElement('span')
  textNode.textContent=text
  element.append(textNode,...controls)
  return element
}
function amountControls(limit:number, label:string, action:(amount:number)=>void, initial=1, confirm?:string) {
  const commit=button(label,()=>{ if(!confirm||confirmAction(commit,confirm,String(count)))action(count) })


  let count = initial
  if (limit<=1)return [commit]
  const output=document.createElement('output')
  output.textContent=String(count)
  function set(next:number){count=Math.min(limit,Math.max(1,next));output.textContent=String(count)}
  return [button('−',()=>set(count-1)),output,button('+',()=>set(count+1)),button('Tümü',()=>set(limit)),commit]
}
export class OnlineEconomy {
  readonly dialog=document.createElement('dialog')
  /** Opt-in movable layout for the gear and expedition inventory views only. */
  layout?:Pick<PanelLayout,'attach'|'detach'>
  private request?:string
  private trade?:TradeView
  private notice=''
  constructor(root:HTMLElement,private send:(packet:EconomyCommand)=>boolean,private release:()=>void,private say:(text:string)=>void){
    this.dialog.className='rpg-dialog journal online-economy'
    root.append(this.dialog)
    this.dialog.addEventListener('cancel',event=>{
      if(this.trade){event.preventDefault(); this.send({type:'trade',action:{kind:'cancel',id:this.trade.id}})}
    })
  }
  close(){this.dialog.close();this.request=undefined;delete this.dialog.dataset.pending;this.trade=undefined;this.notice=''}
  open(service:Service|'expedition'){this.send({type:'inventory',service})}
  showPeers(peers:readonly {id:string;name:string}[]){
    this.layout?.detach(this.dialog)
    const fields=this.panel('Takas')
    if(!peers.length){fields.append(line('Yakında doğrulanmış bir gezgin yok.'));return}
    for(const peer of peers) fields.append(line(peer.name,button('Takas daveti',()=>this.send({type:'trade',action:{kind:'invite',peer:peer.id}}))))
  }
  receive(packet:EconomyPacket){
    if(packet.type==='economy-result'){
      if(!packet.request||packet.request===this.request){this.request=undefined;delete this.dialog.dataset.pending}
      // After a confirmed learn, say what the skill is and where its button is (server state is authoritative).
      const learned=packet.ok&&this.learning&&this.character?.skills.includes(this.learning)?learnNotice(this.character,this.learning):undefined
      if(packet.ok)this.learning=undefined
      this.notice=learned??packet.message
      const output=this.dialog.querySelector('output')
      if(this.dialog.open&&output)output.textContent=this.notice
      else this.say(this.notice)
    }else if(packet.type==='inventory'){
      if(!this.trade)this.inventory(packet.service,packet.view)
    }else{
      this.trade=packet.view
      if(packet.view)this.meeting(packet.view)
      else {this.close();if(packet.message)this.say(packet.message)}
    }
  }
  private panel(title:string){
    this.release()
    const header=document.createElement('header')
    header.className='dialog-head'
    const heading=document.createElement('h2')
    heading.textContent=title
    header.append(heading,button('Kapat',()=>{
      if(this.trade)this.send({type:'trade',action:{kind:'cancel',id:this.trade.id}})
      else this.close()
    }))
    const status=document.createElement('output')
    status.setAttribute('aria-live','polite')
    status.textContent=this.notice
    const list=document.createElement('section')
    list.className='online-list'
    this.dialog.replaceChildren(header,status,list)
    if(!this.dialog.open)this.dialog.showModal()
    return list
  }
  private learning?:string
  private character?:InventoryView['character']
  private change(operation:Operation){
    if(this.request) return
    this.learning=operation.kind==='learn'?operation.key:undefined
    const request=localId()
    if(this.send({type:'economy',request,operation})){
      this.request=request
      this.dialog.dataset.pending='true'
      this.dialog.querySelector('output')!.textContent='İşlem onayı bekleniyor.'
    }
  }
  private inventory(service:Service|'expedition',view:InventoryView){
    this.character=view.character
    const fields=this.panel(titles[service])
    for(const resident of RESIDENTS.filter(resident=>resident.station===service)) {
      fields.append(residentNote(resident))
    }
    const {character,stash}=view,gear=character.gear
    fields.append(line(character.name+' · '+character.gold+' altın · '+character.sp+' SP · '+character.bag.length+'/'+bagCapacity(gear)+' yuva'))
    const action=(label:string,operation:Operation)=>button(label,()=>this.change(operation))
    if(service==='training'||service==='teacher'){
      const current=classNode(character.classId)
      fields.append(line('Mevcut sınıf · '+(current?.name??character.classId)))
      if(service==='training'){
        const stats=document.createElement('div')
        stats.className='stat-grid'
        for(const stat of STATS)stats.append(statCard(character,stat,action('Geliştir · 1 SP',{kind:'train',key:stat})))
        const classes=document.createElement('details')
        const label=document.createElement('summary')
        label.textContent='Sınıf ağacı'
        classes.append(label,classTree(character,true,id=>{
          classes.querySelector('.class-confirmation')?.remove()
          const row=line(classNode(id)!.name+' dalına geç',action('Sınıf geçişini onayla',{kind:'advance',key:id}))
          row.classList.add('class-confirmation')
          classes.append(row)
          row.scrollIntoView({block:'nearest'})
        }))
        fields.append(stats,classes)
      }
      for(const skill of skillsFor(character)){
        const ability=abilityAt(skill.id)
        const info=ability?' · '+[ability.mana&&ability.mana+' mana',ability.stamina&&ability.stamina+' stamina',
          (ability.cooldown/60).toLocaleString('tr-TR',{maximumFractionDigits:1})+' sn'].filter(Boolean).join(' · '):''
        const learned=character.skills.includes(skill.id)
        const rank=skillRank(character,skill.id), slots=activeSlots(character), ranked=rankableSkill(skill.id)
        const controls=learned ? [] : [action('Öğren',{kind:'learn',key:skill.id})]
        if (learned && canSlot(character,skill.id)){
          if(ranked&&rank<3)controls.push(action('Rütbe '+(rank+1)+' · '+rankPrice(rank)+' SP',{kind:'rank',key:skill.id}))
          for(const index of [0,1]){
            const selected=slots[index]===skill.id
            const current=slots[index], replaces=current&&!selected?SKILLS.find(entry=>entry.id===current)?.name??current:undefined
            const key=(index===0?'Z':'X'), operation:Operation={kind:'bind',key:(index+1)+':'+(selected?'none':skill.id)}
            // Replacing a bound skill needs a confirming second tap: no silent overwrite.
            const bind:HTMLButtonElement=button(key+(selected?' · Boşalt':replaces?' · Değiştir ('+replaces+')':' · Ata'),()=>{
              if(!replaces||confirmAction(bind,key+' · Değiştirmeyi onayla',operation.key))this.change(operation)
            })
            controls.push(bind)
          }
        }
        const state=slotState(character,skill.id)
        const where=state.kind==='passive'?'Pasif · otomatik çalışır, buton gerekmez':!learned?'Aktif · savaşta buton':
          state.key==='G'?'Aktif · G / Teknik düğmesi':state.key?'Aktif · '+state.key+' yuvasında':'Aktif · atanmadı'
        const row=line(skill.name+' · '+where+' · '+skill.text+info+(learned?(ranked?' · Rütbe '+rank+'/3':' · Öğrenildi'):' · '+skill.sp+' SP · Sv. '+skill.level),...controls)
        row.dataset.skill=skill.id
        row.dataset.kind=state.kind
        row.dataset.slot=state.key??''
        row.prepend(icon(skill.id))
        fields.append(row)
      }
    }else if(service==='merchant'){
      const store=itemGrid('Satın al'), sales=itemGrid('Sat')
      for(const item of view.stock)if(buyPrice(item))store.append(attachComparison(itemCard(item,amountControls(itemTemplate(item).stack,
        'Satın al',amount=>this.change({kind:'buy',item,amount})),gear,false,buyPrice(item)),character,item))
      for(const item of character.bag)if(salePrice(item.template))sales.append(itemCard(item,amountControls(quantity(item),
        'Sat · '+salePrice(item.template),amount=>this.change({kind:'sell',item:item.id,amount}),quantity(item),'Satışı onayla'),gear,false,salePrice(item.template)))
      fields.append(store,sales)
    }else if(service==='stash'){
      fields.append(line('Ortak depo '+stash.length+'/100'))
      const bag=itemGrid('Çanta'), vault=itemGrid('Ortak depo')
      for(const item of character.bag)bag.append(itemCard(item,amountControls(quantity(item),'Depola',amount=>this.change({kind:'deposit',item:item.id,amount}),quantity(item)),gear))
      for(const item of stash)vault.append(itemCard(item,amountControls(quantity(item),'Çantaya al',amount=>this.change({kind:'withdraw',item:item.id,amount}),quantity(item)),gear))
      fillEmpty(bag,bagCapacity(gear)-character.bag.length)
      fillEmpty(vault,100-stash.length)
      fields.append(bag,vault)
    }else if(service==='expedition'){
      const bag=itemGrid('Sefer çantası')
      for(const item of character.bag)bag.append(itemCard(item,[...amountControls(quantity(item),'Yere bırak',amount=>this.change({kind:'drop',item:item.id,amount}),quantity(item),'Bırakmayı onayla'),
        ...(isConsumable(item.template)?[action('Kullan',{kind:'use',item:item.id})]:[])],gear))
      fillEmpty(bag,bagCapacity(gear)-character.bag.length)
      fields.append(bag)
    }else{
      const bag=itemGrid('Çanta')
      const equipped=equippedGrid(gear,(item,slot)=>[
        ...(slot!=='right'?[action('Çıkar',{kind:'unequip',slot})]:[]),
        ...(['torso','right','left'].includes(slot) ? [action(item.durability<100?'Tamir':'Geliştir',{kind:item.durability<100?'repair':'upgrade',item:item.id})]:[])
      ])
      for(const item of character.bag)bag.append(attachComparison(itemCard(item,template(item).slot?[action('Kuşan',{kind:'equip',item:item.id})]:[],gear),character,item))
      fillEmpty(bag,bagCapacity(gear)-character.bag.length)
      fields.append(gearJournal(equipped,bag))
    }
    if(service==='gear'||service==='expedition')this.layout?.attach(this.dialog)
    else this.layout?.detach(this.dialog)
  }
  private meeting(view:TradeView){
    this.layout?.detach(this.dialog)
    const fields=this.panel('Takas · '+view.name)
    const change=(items:string[],gold:number,amounts=view.own.amounts??{})=>this.send({type:'trade',action:{kind:'offer',id:view.id,
      offer:{items,gold,amounts:Object.fromEntries(Object.entries(amounts).filter(([id])=>items.includes(id)))}}})
    if(view.phase==='invite'){
      fields.append(line(view.invited?'Takas daveti geldi.':'Davet yanıtı bekleniyor.',
        ...(view.invited?[button('Kabul et',()=>this.send({type:'trade',action:{kind:'accept',id:view.id}}))]:[])))
      return
    }
    const label=(id:string)=>itemTemplate(view.names[id] as ItemKey)?.name??'Eşya'
    const list=(offer:TradeView['own'])=>offer.items.map(id=>label(id)+' ×'+(offer.amounts?.[id]??view.quantities[id]??1)).join(', ')
    fields.append(line((view.ready?'Onayladın · ':'')+'Teklifin '+view.own.gold+' altın · '+list(view.own)))
    fields.append(line((view.otherReady?'Onayladı · ':'')+'Karşı teklif '+view.theirs.gold+' altın · '+list(view.theirs)))
    if(view.phase==='committing'){ fields.append(line('Sonuç kaydediliyor.'));return }
    const own=new Set(view.available), grid=itemGrid('Takas edilebilir eşyalar')
    fields.append(line('Altın teklifi',
      ...[-10,-1,1,10].map(amount=>button((amount>0?'+':'')+amount,()=>change(view.own.items,Math.max(0,view.own.gold+amount))))))
    for(const id of own){
      const offered=view.own.items.includes(id)
      const units=view.quantities[id]??1
      const item=view.names[id] as ItemKey
      if(!itemTemplate(item))continue
      const controls=[
        ...(offered?[button('Tekliften çıkar',()=>change(view.own.items.filter(item=>item!==id),view.own.gold))]:[]),
        ...amountControls(units,offered?'Miktarı değiştir':'Teklife ekle',amount=>change(offered?view.own.items:[...view.own.items,id],
          view.own.gold,{...view.own.amounts,[id]:amount}),view.own.amounts?.[id]??units)]
      grid.append(itemCard(item,controls,undefined,offered?'reserved':false))
    }
    fields.append(grid,button('Bu teklifi onayla',()=>this.send({type:'trade',action:{kind:'confirm',id:view.id,revision:view.revision}})))
  }
}
