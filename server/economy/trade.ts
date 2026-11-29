import { randomUUID } from 'node:crypto'
import { quantity } from '../../shared/rpg/items.js'
import type { Offer, TradeCommand, TradeView } from '../../shared/protocol/economy.js'
import type { Database } from '../persistence/database.js'
import type { Room } from '../sessions/room.js'

interface Meeting {
  id:string; players:[string,string]; phase:TradeView['phase']; revision:number
  offers:[Offer,Offer]; ready:[boolean,boolean]
}
const empty = ():Offer => ({items:[],gold:0})

export class TradeDesk {
  private meetings=new Map<string,Meeting>()
  constructor(private room:Room,private database:Database,
    private tell:(id:string,view?:TradeView,message?:string)=>void,
    private busy:(id:string)=>boolean) {}
  has(id:string){return this.meetings.has(id)}
  get active(){return this.meetings.size>0}
  cancel(id:string,message='Takas iptal edildi.'){
    const meeting=this.meetings.get(id)
    if(meeting&&meeting.phase!=='committing') this.finish(meeting,message)
  }
  sweep(){
    for(const [a,meeting] of this.meetings) if(!this.room.nearbyPair(...meeting.players)) this.cancel(a,'Takas mesafesi aşıldı.')
  }
  private publish(meeting:Meeting){
    const items=meeting.players.flatMap((p,i)=>this.room.character(p)?.bag.filter(item=>meeting.offers[i].items.includes(item.id))??[])
    const names=Object.fromEntries(items.map(item=>[item.id,item.template]))
    for(const [i,id] of meeting.players.entries()){
      const peer=meeting.players[1-i], bag=this.room.character(id)!.bag
      this.tell(id,{id:meeting.id,peer,name:this.room.character(peer)!.name,phase:meeting.phase,invited:i===1,
        revision:meeting.revision,own:meeting.offers[i],theirs:meeting.offers[1-i],
        names:{...names,...Object.fromEntries(this.room.character(id)!.bag.map(item=>[item.id,item.template]))},
        available:bag.map(item=>item.id),
        quantities:Object.fromEntries([...items,...bag].map(item=>[item.id,quantity(item)])),
        ready:meeting.ready[i],otherReady:meeting.ready[1-i]})
    }
  }
  private finish(meeting:Meeting,message:string){
    for(const id of meeting.players){
      this.meetings.delete(id)
      this.tell(id,undefined,message)
    }
  }
  async command(id:string,action:TradeCommand){
    let meeting=this.meetings.get(id)
    if(action.kind==='invite'){
      if(meeting||action.peer===id||this.has(action.peer)||this.busy(id)||this.busy(action.peer)||!this.room.nearbyPair(id,action.peer)) return false
      meeting={id:randomUUID(),players:[id,action.peer],phase:'invite',revision:0,offers:[empty(),empty()],ready:[false,false]}
      for(const player of meeting.players)this.meetings.set(player,meeting)
      this.publish(meeting)
      return true
    }
    if(!meeting||meeting.id!==action.id||meeting.phase==='committing') return false
    if(!this.room.nearbyPair(...meeting.players)){this.finish(meeting,'Takas mesafesi aşıldı.');return false}
    const index=meeting.players[0]===id?0:1
    if(action.kind==='cancel'){this.finish(meeting,'Takas iptal edildi.');return true}
    if(action.kind==='accept'){
      if(index!==1||meeting.phase!=='invite')return false
      meeting.phase='open'
      this.publish(meeting)
      return true
    }
    if(meeting.phase!=='open')return false
    if(action.kind==='offer'){
      const character=this.room.character(id)!
      if(character.gold<action.offer.gold || action.offer.items.some(id=>{
        const item=character.bag.find(owned=>owned.id===id)
        return !item||Object.hasOwn(action.offer.amounts??{},id)&&action.offer.amounts![id]>quantity(item)
      })) return false
      meeting.offers[index]=action.offer
      meeting.revision++
      meeting.ready=[false,false]
      this.publish(meeting)
      return true
    }
    if(action.kind!=='confirm'||action.revision!==meeting.revision)return false
    meeting.ready[index]=true
    if(!meeting.ready.every(Boolean)){this.publish(meeting);return true}
    meeting.phase='committing'
    this.publish(meeting)
    const [left,right]=meeting.players
    const a=this.room.character(left)!.id,b=this.room.character(right)!.id
    try{
      const changed=await this.database.call('exchange',meeting.id,a,b,...meeting.offers)
      if(changed){
        const views=await Promise.all([this.database.call('inventory',a,this.room.currentDepth),this.database.call('inventory',b,this.room.currentDepth)])
        this.room.replaceCharacter(left,views[0].character)
        this.room.replaceCharacter(right,views[1].character)
      }
      this.finish(meeting,changed?'Takas tamamlandı.':'Takas reddedildi. Bakiye ve çanta kapasitesini denetle.')
    }catch{this.finish(meeting,'Takas durumu okunamadı. Doğrulanmış envanteri yeniden aç.')}
    return true
  }
}
