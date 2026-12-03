import { randomUUID } from 'node:crypto'
import type { SqlConnection } from './sql-connection.js'
import { bagCapacity, equipItem, moveStack, storeStack, takeStack, unequipItem, type Item } from '../../shared/rpg/items.js'
import { buy, sell, smith, stock } from '../../shared/rpg/economy.js'
import { levelForXp, STATS, type Stats, trainable } from '../../shared/rpg/progression.js'
import { advanceClass, bindSkill, learnSkill, upgradeSkill } from '../../shared/rpg/skills.js'
import type { Character, World } from '../../shared/rpg/save.js'
import type { Offer, Operation } from '../../shared/protocol/economy.js'
import type { DatabaseOperations, StoredCharacter, StoredWorld } from './database.js'
import { decodeExpedition, type ExpeditionRef, type ExpeditionState } from './expedition-state.js'

const LEASE = 15_000
const money = (value:number) => Number.isSafeInteger(value) && value>=0 && value<=100_000_000
type Durable = Pick<DatabaseOperations,'activeExpeditions'|'checkpoint'|'releaseExpedition'|'recover'|'inventory'|'economy'|'exchange'>

export function durableOperations(db:SqlConnection, profileFor:(session:string)=>Promise<string|undefined>):Durable {
  const load = async (id:string):Promise<StoredCharacter> => {
    const row=await db.get('SELECT body,revision FROM characters WHERE id=?', id)
    if(!row) throw new Error('Gezgin bulunamadı.')
    return {character:JSON.parse(row.body as string) as Character,revision:Number(row.revision)}
  }
  const readWorld = async (id:string):Promise<StoredWorld> => {
    const row=await db.get('SELECT body,revision FROM worlds WHERE id=?', id)
    if(!row) throw new Error('Dünya bulunamadı.')
    return {world:JSON.parse(row.body as string) as World,revision:Number(row.revision)}
  }
  const stashFor=async (profile:string):Promise<Item[]> => JSON.parse(String((await db.get('SELECT body FROM stashes WHERE profile=?', profile))?.body??'[]'))
  const isInExpedition=async (id:string)=>Boolean(await db.get('SELECT 1 FROM expedition_players WHERE character=?', id))
  async function storeCharacters(states:StoredCharacter[], stash?:{profile:string; items:Item[]}) {
    for(const {character} of states) await db.run('DELETE FROM item_locations WHERE character=?',character.id)
    if(stash) await db.run('DELETE FROM item_locations WHERE profile=?', stash.profile)
    for(const {character,revision} of states){
      for(const item of [...character.bag,...Object.values(character.gear)]) await db.run('INSERT INTO item_locations VALUES(?,?,?)',item.id,character.id,null)
      character.updated=Date.now()
      if((await db.run('UPDATE characters SET body=?,revision=revision+1 WHERE id=? AND revision=?', JSON.stringify(character),character.id,revision)).changes!==1) throw new Error('Gezgin değişti.')
    }
    if(stash){
      for(const item of stash.items) await db.run('INSERT INTO item_locations VALUES(?,?,?)',item.id,null,stash.profile)
      await db.run('INSERT INTO stashes VALUES(?,?) ON CONFLICT(profile) DO UPDATE SET body=excluded.body', stash.profile,JSON.stringify(stash.items))
    }
  }
  async function finish(saved:ExpeditionState){
    const records:StoredCharacter[] = []
    for(const member of saved.members){
      const state=await load(member.character), character=state.character
      const actor=saved.state.actors.find(actor=>actor.id===member.actor)!
      if(member.bag.length>bagCapacity(character.gear) || !money(actor.gold) || !money(member.gainedXp)) throw new Error('Geçersiz sonuç.')
      const before=levelForXp(character.xp)
      character.xp=Math.min(100_000_000,character.xp+member.gainedXp)
      character.sp+=(levelForXp(character.xp)-before)*2
      character.gold=Math.min(100_000_000,character.gold+(saved.result==='success'?actor.gold:Math.floor(actor.gold/2)))
      character.bag=member.bag
      if(actor.rpg?.mastery) character.mastery=actor.rpg.mastery
      if(character.gear.right) character.gear.right.durability=Math.max(0,character.gear.right.durability-member.wear)
      records.push(state)
    }
    await storeCharacters(records)
    if(saved.result==='success'){
      const {world,revision}=await readWorld(saved.world)
      if(world.depth!==saved.depth) throw new Error('Derinlik daha önce kapatıldı.')
      await db.run('INSERT INTO cleared_runs VALUES(?,?,?)', saved.world,saved.id,saved.depth)
      world.depth++
      world.wins++
      if((await db.run('UPDATE worlds SET body=?,revision=revision+1 WHERE id=? AND revision=?', JSON.stringify(world),world.id,revision)).changes!==1) throw new Error('Dünya değişti.')
    }
    await db.run('DELETE FROM expedition_players WHERE expedition=?', saved.id)
  }
  const inventory=async (id:string,depth:number)=>{
    const {character,revision}=await load(id)
    return {character,revision,stash:await stashFor(character.profileId),stock:stock(depth)}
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
        if(!STATS.includes(key)||character.sp<1||!trainable(character.stats,key)) return false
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
    activeExpeditions: async session=>{
      const profile=await profileFor(session)
      if(!profile) return []
      return await db.all(`SELECT e.id,e.world,e.room,p.character FROM expedition_players p
        JOIN characters c ON p.character=c.id JOIN expeditions e ON p.expedition=e.id WHERE c.profile=? AND e.active=1`, profile) as unknown as ExpeditionRef[]
    },
    checkpoint:async (owner,revision,saved)=>{
      const body=JSON.stringify(saved), now=Date.now()
      if(body.length>524_288) throw new Error('Sefer kaydı sınırı.')
      const row=await db.get('SELECT owner, revision, active, until FROM expeditions WHERE id=?', saved.id)
      if(!row){
        if(revision!==0 || saved.result!=='active'||(await readWorld(saved.world)).world.depth!==saved.depth) throw new Error('Sefer tabanı değişti.')
        await db.run('INSERT INTO expeditions VALUES(?,?,?,?,?,?,1,?,NULL)', saved.id,saved.room,saved.world,1,owner,now+LEASE,body)
        for(const member of saved.members) await db.run('INSERT INTO expedition_players VALUES(?,?)',member.character,saved.id)
        return 1
      }
      if(row.owner!==owner || row.revision!==revision || row.active!==1 || Number(row.until)<now) throw new Error('Sefer sahipliği değişti.')
      const running=saved.result==='active'
      if(!running) await finish(saved)
      await db.run('UPDATE expeditions SET revision=revision+1,until=?,active=?,previous=current,current=? WHERE id=?', now+LEASE,Number(running),body,saved.id)
      return revision+1
    },
    releaseExpedition:async (owner,id)=>{await db.run('UPDATE expeditions SET until=0 WHERE id=? AND owner=?', id,owner)},
    recover:async (owner,room,character)=>{
      const row=await db.get(`SELECT e.* FROM expeditions e JOIN expedition_players p ON e.id=p.expedition
        WHERE e.room=? AND p.character=? AND e.active=1`, room,character)
      if(!row || (row.owner!==owner && Number(row.until)>Date.now())) return
      const saved=decodeExpedition(row.current as string)??decodeExpedition(row.previous as string|null)
      if(!saved || saved.id!==row.id || saved.world!==row.world || saved.room!==room || saved.result!=='active') return
      const world=await readWorld(saved.world)
      const characters:StoredCharacter[]=[]
      for(const member of saved.members) characters.push(await load(member.character))
      if(world.world.depth!==saved.depth || characters.some((value,i)=>value.character.profileId!==saved.members[i].profile)) return
      const roster=await db.all('SELECT character FROM expedition_players WHERE expedition=?', saved.id)
      if(roster.length!==saved.members.length || roster.some(row=>!saved.members.some(member=>member.character===row.character))) return
      await db.run('UPDATE expeditions SET owner=?,until=?,revision=revision+1 WHERE id=?', owner,Date.now()+LEASE,saved.id)
      return {revision:Number(row.revision)+1,saved,world,characters}
    },
    inventory,
    economy:async (id,depth,request,operation)=>{
      if(await isInExpedition(id)) return
      const fingerprint=JSON.stringify(operation)
      const done=await db.get('SELECT actor,fingerprint FROM economy_events WHERE id=?', request)
      if(done) return done.actor===id && done.fingerprint===fingerprint ? inventory(id,depth) : undefined
      const state=await load(id), profile=state.character.profileId, stash=await stashFor(profile)
      if(!apply(state.character,stash,depth,operation)) return
      await db.run('INSERT INTO economy_events VALUES(?,?,?)', request,id,fingerprint)
      const stashChange=operation.kind==='deposit'||operation.kind==='withdraw'
      await storeCharacters([state],stashChange ? {profile,items:stash}:undefined)
      return inventory(id,depth)
    },
    exchange:async (id,a,b,one,two)=>{
      if(a===b || !money(one.gold) || !money(two.gold) || await isInExpedition(a) || await isInExpedition(b)) return false
      const fingerprint=JSON.stringify({b,one,two})
      const done=await db.get('SELECT actor,fingerprint FROM economy_events WHERE id=?', id)
      if(done) return done.actor===a && done.fingerprint===fingerprint
      const first=await load(a),second=await load(b)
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
      await db.run('INSERT INTO economy_events VALUES(?,?,?)', id,a,fingerprint)
      await storeCharacters([first,second])
      return true
    }
  }
}
