import { GEAR_SLOTS, ITEMS, type Item, type ItemKey, type Slot } from '../rpg/items.js'
import type { Character } from '../rpg/save.js'
import type { CampPoint } from '../rpg/camp.js'

export const STORES = ['gear','merchant','smith','stash','training','teacher'] as const
export type Service = typeof STORES[number]
export type Station = Exclude<CampPoint['id'], 'portal'>
export type Operation =
  | { kind:'buy'; item:ItemKey; amount?:number }
  | { kind:'repair' | 'upgrade' | 'equip' | 'use'; item:string }
  | { kind:'sell' | 'deposit' | 'withdraw' | 'drop'; item:string; amount?:number }
  | { kind:'unequip'; slot:Slot }
  | { kind:'train' | 'learn' | 'advance' | 'rank' | 'bind'; key:string }
export type Offer = { gold:number; items:string[]; amounts?:Record<string,number> }
export type TradeCommand = { kind:'invite'; peer:string } |
  { kind:'accept' | 'cancel'; id:string } |
  { kind:'offer'; id:string; offer:Offer } |
  { kind:'confirm'; id:string; revision:number }
export type TradeView = {
  id:string; peer:string; name:string; phase:'invite' | 'open' | 'committing'; invited:boolean
  revision:number; own:Offer; theirs:Offer; names:Record<string,string>; available:string[]; quantities:Record<string,number>; ready:boolean; otherReady:boolean
}
export interface InventoryView { character:Character; revision:number; stash:Item[]; stock:ItemKey[] }
export type EconomyCommand = { type:'inventory'; service:Service | 'expedition' } |
  { type:'economy'; request:string; operation:Operation } | { type:'trade'; action:TradeCommand }
export type EconomyPacket = { type:'inventory'; service:Service | 'expedition'; view:InventoryView } |
  { type:'economy-result'; request?:string; ok:boolean; message:string } |
  { type:'trade'; view?:TradeView; message?:string }

const identifier = (value:unknown):value is string => typeof value === 'string' && /^[\w:-]{1,96}$/.test(value)
const uuid = (value:unknown):value is string => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value)
const object = (value:unknown) => (value && typeof value === 'object' ? value : {}) as Record<string,unknown>

export function economyCommand(input: unknown): EconomyCommand | undefined {
  const v = object(input)
  if (v.type === 'inventory' && (v.service === 'expedition' || STORES.some(service=>service===v.service)))
    return {type:'inventory',service:v.service as Service | 'expedition'}
  if (v.type === 'economy' && uuid(v.request)) {
    const operation = object(v.operation)
    const {kind,item,slot,key,amount} = operation
    if (amount !== undefined && (typeof amount !== 'number' || !Number.isSafeInteger(amount) || amount < 1 || amount > 25)) return
    const quantity = amount === undefined ? {} : { amount }
    if (kind === 'buy' && typeof item === 'string' && Object.hasOwn(ITEMS,item))
      return {type:'economy',request:v.request,operation:{kind,item:item as ItemKey,...quantity}}
    if ((kind==='sell'||kind==='deposit'||kind==='withdraw'||kind==='drop') && identifier(item))
      return {type:'economy',request:v.request,operation:{kind,item,...quantity}}
    if (amount !== undefined) return
    if ((kind==='repair'||kind==='upgrade'||kind==='equip'||kind==='use') && identifier(item))
      return {type:'economy',request:v.request,operation:{kind,item}}
    if (kind==='unequip' && GEAR_SLOTS.some(name=>name===slot))
      return {type:'economy',request:v.request,operation:{kind,slot:slot as Slot}}
    if ((kind==='train'||kind==='learn'||kind==='advance'||kind==='rank'||kind==='bind') && identifier(key))
      return {type:'economy',request:v.request,operation:{kind,key}}
  }
  if (v.type === 'trade') {
    const action=object(v.action)
    const {kind,id,peer,revision}=action
    if(kind==='invite' && uuid(peer)) return {type:'trade',action:{kind,peer}}
    if(!uuid(id)) return
    if(kind==='accept'||kind==='cancel') return {type:'trade',action:{kind,id}}
    if(kind==='confirm' && typeof revision==='number' && Number.isSafeInteger(revision) && revision>=0)
      return {type:'trade',action:{kind,id,revision}}
    const {gold,items,amounts}=object(action.offer)
    if(kind==='offer' && typeof gold==='number' && Number.isSafeInteger(gold) && gold>=0 && gold<=100_000_000 &&
        Array.isArray(items) && items.length<=20 && new Set(items).size===items.length && items.every(identifier)){
      if (amounts === undefined) return {type:'trade',action:{kind,id,offer:{gold,items}}}
      if (!amounts || typeof amounts !== 'object' || Array.isArray(amounts)) return
      const entries=Object.entries(amounts)
      if (entries.length>items.length || entries.some(([key,units])=>!items.includes(key)||!Number.isSafeInteger(units)||units<1||units>25)) return
      return {type:'trade',action:{kind,id,offer:{gold,items,amounts:Object.fromEntries(entries)}}}
    }
  }
}

export function stationFor(operation:Operation):Station {
  switch(operation.kind){
    case 'buy': case 'sell': return 'merchant'
    case 'repair': case 'upgrade': case 'equip': case 'unequip': return 'smith'
    case 'deposit': case 'withdraw': return 'stash'
    default: return 'training'
  }
}
