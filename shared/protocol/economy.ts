import { GEAR_SLOTS, ITEMS, type Item, type ItemKey, type Slot } from '../rpg/items.js'
import type { Character } from '../rpg/save.js'
import type { CampPoint } from '../rpg/camp.js'

export const STORES = ['gear','merchant','smith','stash','training'] as const
export type Service = typeof STORES[number]
export type Station = Exclude<CampPoint['id'], 'portal'>
export type Operation =
  | { kind:'buy'; item:ItemKey }
  | { kind:'sell' | 'repair' | 'upgrade' | 'equip' | 'deposit' | 'withdraw' | 'drop' | 'use'; item:string }
  | { kind:'unequip'; slot:Slot }
  | { kind:'train' | 'learn' | 'advance'; key:string }
export type Offer = { gold:number; items:string[] }
export type TradeCommand = { kind:'invite'; peer:string } |
  { kind:'accept' | 'cancel'; id:string } |
  { kind:'offer'; id:string; offer:Offer } |
  { kind:'confirm'; id:string; revision:number }
export type TradeView = {
  id:string; peer:string; name:string; phase:'invite' | 'open' | 'committing'; invited:boolean
  revision:number; own:Offer; theirs:Offer; names:Record<string,string>; available:string[]; ready:boolean; otherReady:boolean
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
    const {kind,item,slot,key} = operation
    if (kind === 'buy' && typeof item === 'string' && Object.hasOwn(ITEMS,item))
      return {type:'economy',request:v.request,operation:{kind,item:item as ItemKey}}
    if ((kind==='sell'||kind==='repair'||kind==='upgrade'||kind==='equip'||kind==='deposit'||kind==='withdraw'||kind==='drop'||kind==='use') && identifier(item))
      return {type:'economy',request:v.request,operation:{kind,item}}
    if (kind==='unequip' && GEAR_SLOTS.some(name=>name===slot))
      return {type:'economy',request:v.request,operation:{kind,slot:slot as Slot}}
    if ((kind==='train'||kind==='learn'||kind==='advance') && identifier(key))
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
    const {gold,items}=object(action.offer)
    if(kind==='offer' && typeof gold==='number' && Number.isSafeInteger(gold) && gold>=0 && gold<=100_000_000 &&
        Array.isArray(items) && items.length<=20 && new Set(items).size===items.length && items.every(identifier))
      return {type:'trade',action:{kind,id,offer:{gold,items}}}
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
