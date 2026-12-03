import assert from 'node:assert/strict'
import test from 'node:test'
import { newCharacter } from '../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { xpForLevel } from '../shared/rpg/progression.js'
import { activeSlots, autoBind, bindSkill, learnNotice, learnSkill, skillKind, slotState, SKILLS } from '../shared/rpg/skills.js'
import { ABILITIES } from '../shared/rpg/class-abilities.js'
import { configureCharacter } from '../shared/combat/character.js'
import { Simulation } from '../shared/combat/simulation.js'
import { techniqueBlock } from '../shared/combat/technique-reason.js'

const farmer = (classId = 'farmer-1', level = 15) => {
  const c = newCharacter('c', 'p', 'Deneme', 'human', 'farmer', DEFAULT_LOOK)
  Object.assign(c, { classId, xp: xpForLevel(level), sp: 40 })
  return c
}

test('the first learnable root skill is a passive that needs no button', () => {
  for (const root of ['farmer', 'drifter', 'student'] as const) {
    const first = SKILLS.find(skill => skill.root === root && skill.level === 2 && !skill.prerequisite)!
    assert.equal(skillKind(first.id), 'passive')
    const c = newCharacter('c', 'p', 'Deneme', 'human', root, DEFAULT_LOOK)
    Object.assign(c, { xp: xpForLevel(2), sp: 1 })
    assert.ok(learnSkill(c, first.id, true))
    assert.match(learnNotice(c, first.id), /otomatik çalışır, buton gerekmez/)
    assert.deepEqual(slotState(c, first.id), { kind: 'passive', learned: true, assignable: false })
  }
})

test('the root active goes to G and is not copied into Z/X', () => {
  const c = farmer('farmer', 2)
  assert.ok(learnSkill(c, 'farm-labor', true))
  assert.ok(learnSkill(c, 'farm-sweep', true))
  assert.equal(slotState(c, 'farm-sweep').key, 'G')
  assert.deepEqual(activeSlots(c), [null, null])
  assert.match(learnNotice(c, 'farm-sweep'), /G tuşu/)
})

test('a learned class active fills a free slot, SP is charged once and a full bar is never overwritten', () => {
  const c = farmer('farmer-1', 30)
  for (const id of ['armor', 'shield-bash', 'riposte']) assert.ok(learnSkill(c, id, true))
  assert.equal(c.sp, 40 - 1 - 2 - 2)
  assert.deepEqual(activeSlots(c), ['shield-bash', 'riposte'])
  assert.equal(slotState(c, 'riposte').key, 'X')
  // An explicit choice survives: unbind X, learning nothing new keeps it empty, a new active fills it.
  assert.ok(bindSkill(c, '2:none', true))
  assert.deepEqual(activeSlots(c), ['shield-bash', null])
  c.classId = 'farmer-1-1'
  const spec = ABILITIES.find(ability => ability.branch === 'farmer-1-1')!
  const gift = SKILLS.find(skill => skill.branch === 'farmer-1-1' && skillKind(skill.id) === 'passive')!
  assert.ok(learnSkill(c, gift.id, true))
  assert.ok(learnSkill(c, spec.id, true))
  assert.deepEqual(activeSlots(c), ['shield-bash', spec.id])
  // Both slots full: the next active stays unassigned and says how to choose.
  c.classId = 'farmer-1-1-1'
  const elite = SKILLS.find(skill => skill.branch === 'farmer-1-1-1' && skillKind(skill.id) === 'passive')!
  const other = ABILITIES.find(ability => ability.branch === 'farmer-1-1-1')!
  assert.ok(learnSkill(c, elite.id, true))
  assert.ok(learnSkill(c, other.id, true))
  assert.deepEqual(activeSlots(c), ['shield-bash', spec.id])
  assert.equal(slotState(c, other.id).key, undefined)
  assert.match(learnNotice(c, other.id), /Değiştir/)
  assert.equal(autoBind(c, other.id), undefined)
})

test('a legacy save that never bound shows learned specialisation actives instead of empty slots', () => {
  const c = farmer('farmer-1-1')
  const gift = SKILLS.find(skill => skill.branch === 'farmer-1-1' && skillKind(skill.id) === 'passive')!
  const spec = ABILITIES.find(ability => ability.branch === 'farmer-1-1')!
  c.skills.push('armor', gift.id, spec.id)
  delete c.activeSkills
  const slots = activeSlots(c)
  assert.ok(slots.includes(spec.id), JSON.stringify(slots))
  // Duplicate ids are impossible: binding the same skill to the other slot moves it.
  assert.ok(bindSkill(c, '1:' + spec.id, true))
  assert.ok(bindSkill(c, '2:' + spec.id, true))
  assert.deepEqual(activeSlots(c).filter(id => id === spec.id).length, 1)
})

test('a refused cast reports the real reason from the shared rules', () => {
  const sim = new Simulation(undefined, false)
  const actor = sim.addPlayer('p')
  const c = farmer()
  for (const id of ['armor', 'shield-bash']) learnSkill(c, id, true)
  configureCharacter(actor, c)
  assert.match(techniqueBlock(actor, 'primary', sim.tick) ?? '', /kalkan/i)
  c.gear.left = { id: 's', template: 'buckler', durability: 100 }
  configureCharacter(actor, c)
  assert.equal(techniqueBlock(actor, 'primary', sim.tick), undefined)
  actor.stamina = 2
  assert.match(techniqueBlock(actor, 'primary', sim.tick) ?? '', /stamina/)
  assert.match(techniqueBlock(actor, 'secondary', sim.tick) ?? '', /yuva/)
})
