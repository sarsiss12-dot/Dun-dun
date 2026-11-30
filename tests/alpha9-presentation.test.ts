import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera } from 'three'
import { ShoulderCamera } from '../client/camera/shoulder.js'
import { eyeLevel } from '../client/animation/body-proportions.js'
import { corpseLife, deathPose } from '../client/animation/death.js'
import { analogStick, stickOrigin } from '../client/input/joystick.js'
import { normalizeHud } from '../client/ui/hud-layout.js'
import { glyphSvg, iconGlyph } from '../client/ui/icons.js'
import { statDifferences } from '../client/ui/rpg-visuals.js'
import { treeLayout } from '../client/ui/class-tree.js'
import { ROOTS } from '../shared/rpg/classes.js'
import { ITEMS } from '../shared/rpg/items.js'
import { SKILLS } from '../shared/rpg/skills.js'
import { RACE_IDS, RACES, DEFAULT_LOOK } from '../shared/rpg/races.js'
import { BIOMES } from '../shared/world/dungeon-options.js'
import { STATS, statsFor } from '../shared/rpg/progression.js'
import { newCharacter } from '../shared/rpg/save.js'
import type { RootKit } from '../shared/characters/kit.js'

const frame={left:0,top:0,width:844,height:390}
const stick={left:39,top:270,width:74,height:74}
test('hybrid activates outside the rendered stick at twenty offsets and zeroes the first sample',()=>{
  for(let i=0;i<20;i++){
    const angle=i*Math.PI/10, x=76+Math.cos(angle)*56, y=307+Math.sin(angle)*56
    assert.equal(stickOrigin('fixed',x,y,stick,frame,1.85),undefined)
    const grip=stickOrigin('hybrid',x,y,stick,frame,1.85)!
    assert.ok(grip,i.toString())
    assert.deepEqual(analogStick(x-grip.x,y-grip.y,grip.travel,.12),{ x:0,y:0 })
    const pushed=analogStick(x+90-grip.x,y-grip.y,grip.travel,.12)
    assert.ok(pushed.x>.99)
  }
  assert.equal(stickOrigin('hybrid',370,300,stick,frame,1.85),undefined)
})
test('dynamic stick uses the lower left, clamps the drawn center and keeps analog deadzone',()=>{
  assert.equal(stickOrigin('dynamic',600,320,stick,frame,2),undefined)
  assert.equal(stickOrigin('dynamic',120,151,stick,frame,2),undefined)
  const edge=stickOrigin('dynamic',2,388,stick,frame,2)!
  assert.equal(edge.drawX,42)
  assert.equal(edge.drawY,348)
  assert.deepEqual(analogStick(2,3,edge.travel,.15),{x:0,y:0})
  assert.ok(Math.hypot(...Object.values(analogStick(41,50,edge.travel,.1)))<=1+Number.EPSILON)
  assert.equal(normalizeHud().joystickMode,'hybrid')
  assert.equal(normalizeHud({joystickMode:'fixed',catchRadius:8}).catchRadius,2.5)
})
test('original vectors cover every existing item, skill, race, stat and biome with bounded inline markup',()=>{
  const known=[...Object.keys(ITEMS),...SKILLS.map(skill=>skill.id),...RACE_IDS,...RACE_IDS.map(race=>RACES[race].active[0]),...STATS,...BIOMES]
  for(const id of known) {
    assert.notEqual(iconGlyph(id),'empty',id)
    assert.equal(glyphSvg(id),glyphSvg(id))
    assert.match(glyphSvg(id),/^<svg class="abyss-icon"/)
  }
  assert.ok(new Set(Object.keys(ITEMS).map(iconGlyph)).size>=16)
  assert.ok(!glyphSvg('"><script>fixture</script>').includes('script'))
})
test('all tree nodes have distinct positions and a reachable graph edge within each root tab',()=>{
  const all=new Set<string>()
  for(const root of Object.keys(ROOTS) as RootKit[]){
    const nodes=treeLayout(root)
    assert.equal(nodes.length,22)
    assert.equal(new Set(nodes.map(node=>node.x+':'+node.y)).size,nodes.length)
    for(const node of nodes){
      assert.ok(!all.has(node.id),node.id)
      if(node.parent)assert.ok(nodes.some(parent=>parent.id===node.parent&&parent.x<node.x))
      all.add(node.id)
    }
  }
  assert.equal(all.size,66)
})
test('training before and after values match shared stats without charging SP',()=>{
  for(const race of RACE_IDS){
    const character=newCharacter(race,'p','Alp',race,'student',DEFAULT_LOOK,0)
    const before=statsFor(character.stats,race,character.gear,character.skills)
    for(const stat of STATS) {
      const after=statsFor({...character.stats,[stat]:character.stats[stat]+1},race,character.gear,character.skills)
      const rows=statDifferences(character,stat)
      assert.deepEqual(rows.map(row=>row.key),Object.keys(before).filter(key=>before[key as keyof typeof before]!==after[key as keyof typeof after]))
      for(const row of rows)assert.deepEqual([row.before,row.after],[before[row.key],after[row.key]])
    }
    assert.equal(character.sp,0)
  }
})
test('reversible shoulder motion settles at different render rates without altering view input',()=>{
  const outputs:number[][]=[]
  for(const hz of [30,60,90,120]){
    const camera=new PerspectiveCamera(57,844/390,.065,62)
    const rig=new ShoulderCamera(camera)
    rig.settings.motion=0
    rig.look(39,22)
    const yaw=rig.yaw,pitch=rig.pitch
    rig.toggle()
    const expected=eyeLevel('dwarf',true,0)
    for(let n=0;n<hz;n++)rig.update(.1,.55,1/hz,[],0,0,0,1,expected)
    assert.equal(rig.blend,1)
    assert.equal(camera.position.y,1+expected)
    assert.equal(rig.yaw,yaw);assert.equal(rig.pitch,pitch)
    rig.toggle()
    for(let n=0;n<hz;n++)rig.update(.1,.55,1/hz,[],0,0,0,1,expected)
    outputs.push(camera.position.toArray())
  }
  for(const point of outputs)assert.ok(point.every((axis,i)=>Math.abs(axis-outputs[0][i])<.0001))
  assert.ok(eyeLevel('orc',false,0)>eyeLevel('dwarf',false,0))
  assert.ok(eyeLevel('orc',false,12)<eyeLevel('orc',false,0))
})
test('corpse settles deterministically, sinks after fifteen seconds and never retires revivable players',()=>{
  const actor={id:'bone-1',kind:'skeleton',role:undefined,action:'dead',elapsed:0} as const
  const final=deathPose({...actor,elapsed:132})
  assert.deepEqual(final,deathPose({...actor,elapsed:600}))
  assert.ok(final.hipY<.16 && final.swordZ>1 && final.hipX < -1.4)
  assert.equal(corpseLife({...actor,elapsed:900}).sink,0)
  assert.ok(corpseLife({...actor,elapsed:990}).sink>0)
  assert.equal(corpseLife({...actor,elapsed:1050}).retired,true)
  assert.equal(corpseLife({...actor,kind:'human',elapsed:4000}).retired,false)
})
