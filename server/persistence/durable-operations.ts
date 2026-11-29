import { randomUUID } from 'node:crypto'
import type { DatabaseSync } from 'node:sqlite'
import { bagCapacity, equipItem, moveStack, storeStack, takeStack, unequipItem, type Item } from '../../shared/rpg/items.js'
import { buy, sell, smith, stock } from '../../shared/rpg/economy.js'
import { levelForXp, STATS, type Stats } from '../../shared/rpg/progression.js'
import { advanceClass, bindSkill, learnSkill, upgradeSkill } from '../../shared/rpg/skills.js'
import type { Character, World } from '../../shared/rpg/save.js'
import type { Offer, Operation } from '../../shared/protocol/economy.js'
import type { DatabaseOperations, StoredCharacter, StoredWorld } from './database.js'
import { decodeExpedition, type ExpeditionRef, type ExpeditionState } from './expedition-state.js'

const LEASE = 15_000
const money = (value:number) => Number.isSafeInteger(value) && value>=0 && value<=100_000_000
type Durable = Pick<DatabaseOperations,'activeExpeditions'|'checkpoint'|'releaseExpedition'|'recover'|'inventory'|'economy'|'exchange'>

export function durableOperations(db:DatabaseSync, transaction:<T>(run:()=>T)=>T, profileFor:(session:string)=>string|undefined):Durable {
  const load = (id:string):StoredCharacter => {
    const row=db.prepare('SELECT body,revision FROM characters WHERE id=?').get(id)
    if(!row) throw new Error('Gezgin bulunamadı.')
    return {character:JSON.parse(row.body as string) as Character,revision:Number(row.revision)}
  }
  const readWorld = (id:string):StoredWorld => {
    const row=db.prepare('SELECT body,revision FROM worlds WHERE id=?').get(id)
    if(!row) throw new Error('Dünya bulunamadı.')
    return {world:JSON.parse(row.body as string) as World,revision:Number(row.revision)}
  }
  const stashFor=(profile:string):Item[] => JSON.parse(String(db.prepare('SELECT body FROM stashes WHERE profile=?').get(profile)?.body??'[]'))
  const isInExpedition=(id:string)=>Boolean(db.prepare('SELECT 1 FROM expedition_players WHERE character=?').get(id))
  function storeCharacters(states:StoredCharacter[], stash?:{profile:string; items:Item[]}) {
    const list=db.prepare('DELETE FROM item_locations WHERE character=?')
    for(const {character} of states) list.run(character.id)
    if(stash) db.prepare('DELETE FROM item_locations WHERE profile=?').run(stash.profile)
    const own=db.prepare('INSERT INTO item_locations VALUES(?,?,?)')
    for(const {character,revision} of states){
      for(const item of [...character.bag,...Object.values(character.gear)]) own.run(item.id,character.id,null)
      character.updated=Date.now()
      if(db.prepare('UPDATE characters SET body=?,revision=revision+1 WHERE id=? AND revision=?')
        .run(JSON.stringify(character),character.id,revision).changes!==1) throw new Error('Gezgin değişti.')
    }
    if(stash){
      for(const item of stash.items) own.run(item.id,null,stash.profile)
      db.prepare('INSERT INTO stashes VALUES(?,?) ON CONFLICT(profile) DO UPDATE SET body=excluded.body')
        .run(stash.profile,JSON.stringify(stash.items))
    }
  }
  function finish(saved:ExpeditionState){
    const records = saved.members.map(member=>{
      const state=load(member.character), character=state.character
      const actor=saved.state.actors.find(actor=>actor.id===member.actor)!
      if(member.bag.length>bagCapacity(character.gear) || !money(actor.gold) || !money(member.gainedXp)) throw new Error('Geçersiz sonuç.')
      const before=levelForXp(character.xp)
      character.xp=Math.min(100_000_000,character.xp+member.gainedXp)
      character.sp+=(levelForXp(character.xp)-before)*2
      character.gold=Math.min(100_000_000,character.gold+(saved.result==='success'?actor.gold:Math.floor(actor.gold/2)))
      character.bag=member.bag
      if(actor.rpg?.mastery) character.mastery=actor.rpg.mastery
      if(character.gear.right) character.gear.right.durability=Math.max(0,character.gear.right.durability-member.wear)
      return state
    })
    storeCharacters(records)
    if(saved.result==='success'){
      const {world,revision}=readWorld(saved.world)
      if(world.depth!==saved.depth) throw new Error('Derinlik daha önce kapatıldı.')
      db.prepare('INSERT INTO cleared_runs VALUES(?,?,?)').run(saved.world,saved.id,saved.depth)
      world.depth++
      world.wins++
      if(db.prepare('UPDATE worlds SET body=?,revision=revision+1 WHERE id=? AND revision=?')
        .run(JSON.stringify(world),world.id,revision).changes!==1) throw new Error('Dünya değişti.')
    }
    db.prepare('DELETE FROM expedition_players WHERE expedition=?').run(saved.id)
  }
  const inventory=(id:string,depth:number)=>{
    const {character,revision}=load(id)
    return {character,revision,stash:stashFor(character.profileId),stock:stock(depth)}
  }
  function apply(character:Character, stash:Item[], depth:number, operation:Operation) {
    switch(operation.kind){
      case 'buy': return buy(character,operation.item,randomUUID(),depth,operation.amount)
      case 'sell': return sell(character,operation.item,operation.amount)
      case 'repair': case 'upgrade': return smith(character,operation.item,operation.kind)
      case 'equip': return equipItem(character.gear,character.bag,operation.item)
      case 'unequip': return operation.slot!=='right' && unequipItem(character.gear,character.bag,operation.slot)
      case 'deposit': case 'withdraw': {
        const deposit=operation.kind==='deposit', source=deposit?character.bag:stash, dest=deposit?stash:character.bag
        return moveStack(source,dest,operation.item,deposit?100:bagCapacity(character.gear),operation.amount,randomUUID())
      }
      case 'train': {
        const key=operation.key as keyof Stats
        if(!STATS.includes(key)||character.sp<1||character.stats[key]>=99) return false
        character.sp--
        character.stats[key]++
        return true
      }
      case 'advance': return advanceClass(character,operation.key,true)
      case 'learn': return learnSkill(character,operation.key,true)
      case 'rank': return upgradeSkill(character,operation.key,true)
      case 'bind': return bindSkill(character,operation.key,true)
      default:return false
    }
  }
  return {
    activeExpeditions: session=>{
      const profile=profileFor(session)
      if(!profile) return []
      return db.prepare(`SELECT e.id,e.world,e.room,p.character FROM expedition_players p
        JOIN characters c ON p.character=c.id JOIN expeditions e ON p.expedition=e.id WHERE c.profile=? AND e.active=1`).all(profile) as unknown as ExpeditionRef[]
    },
    checkpoint:(owner,revision,saved)=>transaction(()=>{
      const body=JSON.stringify(saved), now=Date.now()
      if(body.length>524_288) throw new Error('Sefer kaydı sınırı.')
      const row=db.prepare('SELECT owner, revision, active, until FROM expeditions WHERE id=?').get(saved.id)
      if(!row){
        if(revision!==0 || saved.result!=='active'||readWorld(saved.world).world.depth!==saved.depth) throw new Error('Sefer tabanı değişti.')
        db.prepare('INSERT INTO expeditions VALUES(?,?,?,?,?,?,1,?,NULL)')
          .run(saved.id,saved.room,saved.world,1,owner,now+LEASE,body)
        const bind=db.prepare('INSERT INTO expedition_players VALUES(?,?)')
        for(const member of saved.members) bind.run(member.character,saved.id)
        return 1
      }
      if(row.owner!==owner || row.revision!==revision || row.active!==1 || Number(row.until)<now) throw new Error('Sefer sahipliği değişti.')
      const running=saved.result==='active'
      if(!running) finish(saved)
      db.prepare('UPDATE expeditions SET revision=revision+1,until=?,active=?,previous=current,current=? WHERE id=?')
        .run(now+LEASE,Number(running),body,saved.id)
      return revision+1
    }),
    releaseExpedition:(owner,id)=>{db.prepare('UPDATE expeditions SET until=0 WHERE id=? AND owner=?').run(id,owner)},
    recover:(owner,room,character)=>transaction(()=>{
      const row=db.prepare(`SELECT e.* FROM expeditions e JOIN expedition_players p ON e.id=p.expedition
        WHERE e.room=? AND p.character=? AND e.active=1`).get(room,character)
      if(!row || (row.owner!==owner && Number(row.until)>Date.now())) return
      const saved=decodeExpedition(row.current as string)??decodeExpedition(row.previous as string|null)
      if(!saved || saved.id!==row.id || saved.world!==row.world || saved.room!==room || saved.result!=='active') return
      const world=readWorld(saved.world)
      const characters=saved.members.map(member=>load(member.character))
      if(world.world.depth!==saved.depth || characters.some((value,i)=>value.character.profileId!==saved.members[i].profile)) return
      const roster=db.prepare('SELECT character FROM expedition_players WHERE expedition=?').all(saved.id)
      if(roster.length!==saved.members.length || roster.some(row=>!saved.members.some(member=>member.character===row.character))) return
      db.prepare('UPDATE expeditions SET owner=?,until=?,revision=revision+1 WHERE id=?').run(owner,Date.now()+LEASE,saved.id)
      return {revision:Number(row.revision)+1,saved,world,characters}
    }),
    inventory,
    economy:(id,depth,request,operation)=>transaction(()=>{
      if(isInExpedition(id)) return
      const fingerprint=JSON.stringify(operation)
      const done=db.prepare('SELECT actor,fingerprint FROM economy_events WHERE id=?').get(request)
      if(done) return done.actor===id && done.fingerprint===fingerprint ? inventory(id,depth) : undefined
      const state=load(id), profile=state.character.profileId, stash=stashFor(profile)
      if(!apply(state.character,stash,depth,operation)) return
      db.prepare('INSERT INTO economy_events VALUES(?,?,?)').run(request,id,fingerprint)
      const stashChange=operation.kind==='deposit'||operation.kind==='withdraw'
      storeCharacters([state],stashChange ? {profile,items:stash}:undefined)
      return inventory(id,depth)
    }),
    exchange:(id,a,b,one,two)=>transaction(()=>{
      if(a===b || !money(one.gold) || !money(two.gold) || isInExpedition(a) || isInExpedition(b)) return false
      const fingerprint=JSON.stringify({b,one,two})
      const done=db.prepare('SELECT actor,fingerprint FROM economy_events WHERE id=?').get(id)
      if(done) return done.actor===a && done.fingerprint===fingerprint
      const first=load(a),second=load(b)
      const left=first.character,right=second.character
      if(left.gold<one.gold||right.gold<two.gold||(!one.gold&&!two.gold&&!one.items.length&&!two.items.length)) return false
      const leftBag=left.bag.slice(), rightBag=right.bag.slice()
      function reserve(bag:Item[],offer:Offer) {
        const items:Item[]=[]
        for(const id of offer.items){
          const stack=takeStack(bag,id,offer.amounts&&Object.hasOwn(offer.amounts,id)?offer.amounts[id]:undefined,randomUUID())
          if(!stack)return
          items.push(stack)
        }
        return items
      }
      const outgoing=reserve(leftBag,one),incoming=reserve(rightBag,two)
      if(!outgoing||!incoming||!incoming.every(item=>storeStack(leftBag,item,bagCapacity(left.gear)))||
        !outgoing.every(item=>storeStack(rightBag,item,bagCapacity(right.gear))))return false
      const leftGold=left.gold-one.gold+two.gold,rightGold=right.gold-two.gold+one.gold
      if(!money(leftGold)||!money(rightGold)) return false
      left.bag=leftBag
      right.bag=rightBag
      left.gold=leftGold
      right.gold=rightGold
      db.prepare('INSERT INTO economy_events VALUES(?,?,?)').run(id,a,fingerprint)
      storeCharacters([first,second])
      return true
    })
  }
}
