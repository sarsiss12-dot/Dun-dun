import { RESIDENTS } from '../assets/camp-npcs.js'
import { abilityAt } from '../../shared/rpg/class-abilities.js'
import { localId } from '../persistence/local-id.js'
import { bagCapacity, isConsumable, itemTemplate, template, type Item, type ItemKey, type Slot } from '../../shared/rpg/items.js'
import { buyPrice, salePrice } from '../../shared/rpg/economy.js'
import { CLASSES } from '../../shared/rpg/classes.js'
import { skillsFor } from '../../shared/rpg/skills.js'
import { STATS } from '../../shared/rpg/progression.js'
import type { EconomyCommand, EconomyPacket, InventoryView, Operation, Service, TradeView } from '../../shared/protocol/economy.js'

const titles:Record<Service|'expedition',string>={gear:'Çevrimiçi ekipman',merchant:'Tüccar',smith:'Demirci',stash:'Ortak depo',training:'Eğitim ve büyü',expedition:'Sefer çantası'}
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
export class OnlineEconomy {
  readonly dialog=document.createElement('dialog')
  private request?:string
  private trade?:TradeView
  private notice=''
  constructor(root:HTMLElement,private send:(packet:EconomyCommand)=>boolean,private release:()=>void,private say:(text:string)=>void){
    this.dialog.className='rpg-dialog online-economy'
    root.append(this.dialog)
    this.dialog.addEventListener('cancel',event=>{
      if(this.trade){event.preventDefault(); this.send({type:'trade',action:{kind:'cancel',id:this.trade.id}})}
    })
  }
  close(){this.dialog.close();this.request=undefined;this.trade=undefined;this.notice=''}
  open(service:Service|'expedition'){this.send({type:'inventory',service})}
  showPeers(peers:readonly {id:string;name:string}[]){
    const fields=this.panel('Takas')
    if(!peers.length){fields.append(line('Yakında doğrulanmış bir gezgin yok.'));return}
    for(const peer of peers) fields.append(line(peer.name,button('Takas daveti',()=>this.send({type:'trade',action:{kind:'invite',peer:peer.id}}))))
  }
  receive(packet:EconomyPacket){
    if(packet.type==='economy-result'){
      this.request=undefined
      this.notice=packet.message
      const output=this.dialog.querySelector('output')
      if(this.dialog.open&&output)output.textContent=packet.message
      else this.say(packet.message)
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
  private change(operation:Operation){
    if(this.request) return
    const request=localId()
    if(this.send({type:'economy',request,operation})) this.request=request
  }
  private inventory(service:Service|'expedition',view:InventoryView){
    const fields=this.panel(titles[service])
    for(const resident of RESIDENTS.filter(resident=>resident.station===service)) {
      const note=document.createElement('p')
      note.className='resident-line'
      note.textContent=resident.name+' · '+resident.line
      fields.append(note)
    }
    const {character,stash}=view,gear=character.gear
    fields.append(line(character.name+' · '+character.gold+' altın · '+character.sp+' SP · '+character.bag.length+'/'+bagCapacity(gear)+' yuva'))
    const action=(label:string,operation:Operation)=>button(label,()=>this.change(operation))
    const entry=(item:Item,...actions:HTMLButtonElement[])=>line(template(item).name+' · %'+item.durability+(item.rank?' · +'+item.rank:''),...actions)
    if(service==='training'){
      const current=CLASSES.find(node=>node.id===character.classId)
      fields.append(line('Mevcut sınıf · '+(current?.name??character.classId)))
      for(const node of CLASSES.filter(node=>node.parent===character.classId)) fields.append(line(node.name+' · Sv. '+node.level,
        button('Geçişi incele',()=>{fields.append(line(node.name+' dalını onayla.',action('Onayla',{kind:'advance',key:node.id})))})))
      for(const skill of skillsFor(character)){
        const ability=abilityAt(skill.id)
        const info=ability?' · '+[ability.mana&&ability.mana+' mana',ability.stamina&&ability.stamina+' stamina',
          (ability.cooldown/60).toLocaleString('tr-TR',{maximumFractionDigits:1})+' sn'].filter(Boolean).join(' · '):''
        const learned=character.skills.includes(skill.id)
        fields.append(line(skill.name+' · '+skill.text+info+(learned?' · Öğrenildi':' · '+skill.sp+' SP · Sv. '+skill.level),
          ...(learned?[]:[action('Öğren',{kind:'learn',key:skill.id})])))
      }
      const labels = {strength:'Güç',dexterity:'Çeviklik',endurance:'Dayanıklılık',intelligence:'Zekâ',willpower:'İrade',perception:'Algı'}
      for(const stat of STATS)fields.append(line(labels[stat]+' · '+character.stats[stat],action('Geliştir',{kind:'train',key:stat})))
    }else if(service==='merchant'){
      for(const item of view.stock)if(buyPrice(item)) fields.append(line(itemTemplate(item).name+' · '+buyPrice(item)+' altın',action('Satın al',{kind:'buy',item})))
      for(const item of character.bag)if(salePrice(item.template))fields.append(entry(item,action('Sat · '+salePrice(item.template),{kind:'sell',item:item.id})))
    }else if(service==='stash'){
      fields.append(line('Ortak depo '+stash.length+'/100'))
      for(const item of character.bag)fields.append(entry(item,action('Depola',{kind:'deposit',item:item.id})))
      for(const item of stash)fields.append(entry(item,action('Çantaya al',{kind:'withdraw',item:item.id})))
    }else if(service==='expedition'){
      for(const item of character.bag) fields.append(entry(item,action('Yere bırak',{kind:'drop',item:item.id}),
        ...(isConsumable(item.template)?[action('Kullan',{kind:'use',item:item.id})]:[])))
    }else{
      for(const [slot,item] of Object.entries(gear)) fields.append(entry(item,
        ...(slot!=='right'?[action('Çıkar',{kind:'unequip',slot:slot as Slot})]:[]),
        ...(['torso','right','left'].includes(slot) ? [action(item.durability<100?'Tamir':'Geliştir',{kind:item.durability<100?'repair':'upgrade',item:item.id})]:[])))
      for(const item of character.bag)if(template(item).slot)fields.append(entry(item,action('Kuşan',{kind:'equip',item:item.id})))
    }
  }
  private meeting(view:TradeView){
    const fields=this.panel('Takas · '+view.name)
    const change=(items:string[],gold:number)=>this.send({type:'trade',action:{kind:'offer',id:view.id,offer:{items,gold}}})
    if(view.phase==='invite'){
      fields.append(line(view.invited?'Takas daveti geldi.':'Davet yanıtı bekleniyor.',
        ...(view.invited?[button('Kabul et',()=>this.send({type:'trade',action:{kind:'accept',id:view.id}}))]:[])))
      return
    }
    const label=(id:string)=>itemTemplate(view.names[id] as ItemKey)?.name??'Eşya'
    fields.append(line((view.ready?'Onayladın · ':'')+'Teklifin '+view.own.gold+' altın · '+view.own.items.map(label).join(', ')))
    fields.append(line((view.otherReady?'Onayladı · ':'')+'Karşı teklif '+view.theirs.gold+' altın · '+view.theirs.items.map(label).join(', ')))
    if(view.phase==='committing'){ fields.append(line('Sonuç kaydediliyor.'));return }
    const own=new Set(view.available)
    fields.append(line('Altın teklifi',
      ...[-10,-1,1,10].map(amount=>button((amount>0?'+':'')+amount,()=>change(view.own.items,Math.max(0,view.own.gold+amount))))))
    for(const id of own)fields.append(line(label(id),button(view.own.items.includes(id)?'Tekliften çıkar':'Teklife ekle',()=>{
      const items=view.own.items.includes(id)?view.own.items.filter(item=>item!==id):[...view.own.items,id]
      change(items,view.own.gold)
    })))
    fields.append(button('Bu teklifi onayla',()=>this.send({type:'trade',action:{kind:'confirm',id:view.id,revision:view.revision}})))
  }
}
