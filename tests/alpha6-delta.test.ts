import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyDelta, encodeDelta } from '../shared/protocol/delta.js'
import { Room } from '../server/sessions/room.js'

test('delayed delta preserves limb masks and a physical projectile, and clears it correctly',()=>{
  const room=new Room()
  room.add('p1')
  const base=room.snapshot('TEST')
  const player=room.position('p1')!
  player.limbs=9
  room.simulation.projectiles.push({id:1,owner:player.id,x:0,y:1,z:-1,human:true,shot:'bolt',ttl:20,
    vx:0,vy:0,vz:-39,damage:12,posture:12})
  const inFlight=room.snapshot('TEST')
  const patch=JSON.parse(JSON.stringify(encodeDelta(base,inFlight)))
  assert.deepEqual(applyDelta(base,patch)?.projectiles,inFlight.projectiles)
  assert.equal(applyDelta(base,patch)?.peers.find(peer=>peer.id==='p1')?.limbs,9)
  assert.equal(applyDelta(undefined,patch),undefined)
  room.simulation.projectiles.length=0
  player.limbs=0
  const empty=room.snapshot('TEST')
  const delta=JSON.parse(JSON.stringify(encodeDelta(inFlight,empty)))
  assert.deepEqual(applyDelta(inFlight,delta)?.projectiles,[])
  assert.equal(applyDelta(inFlight,delta)?.peers.find(peer=>peer.id==='p1')?.limbs,0)
  room.dispose()
})
