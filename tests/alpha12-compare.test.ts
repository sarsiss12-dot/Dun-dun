// Alpha.12 item comparison: selected vs equipped, computed with the game's own rules only.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { compareItem } from '../shared/rpg/compare.js'
import { newCharacter } from '../shared/rpg/save.js'
import { DEFAULT_LOOK } from '../shared/rpg/races.js'
import { FAMILIES } from '../shared/combat/weapon-families.js'
import { configureCharacter } from '../shared/combat/character.js'
import { createActor } from '../shared/combat/simulation.js'
import { statsFor } from '../shared/rpg/progression.js'

const hero = () => newCharacter('c', 'p', 'Deneme', 'human', 'farmer', DEFAULT_LOOK)

test('weapon: damage, reach and swing time come from the weapon family and the real damage scale', () => {
  const character = hero()
  const sword = { id: 'w1', template: 'longsword' as const, durability: 100 }
  const result = compareItem(character, sword)!
  assert.equal(result.slot, 'right')
  const actor = createActor('x', 'human', { x: 0, z: 0 })
  configureCharacter(actor, { ...character, gear: { ...character.gear, right: sword } })
  const light = result.rows.find(row => row.key === 'light')!
  assert.equal(light.next, Math.round(FAMILIES.longsword.light.damage * (actor.damageScale ?? 1)))
  const reach = result.rows.find(row => row.key === 'reach')!
  assert.equal(reach.next, FAMILIES.longsword.light.reach)
  assert.equal(reach.better, reach.next > reach.now)
  const weight = result.rows.find(row => row.key === 'weight')
  if (weight) assert.equal(weight.next, Math.round(statsFor(character.stats, character.race, { ...character.gear, right: sword }, character.skills).equipmentWeight * 100) / 100)
})

test('armour: defense and mobility rows reflect real stat changes; unchanged values are omitted', () => {
  const character = hero()
  const plate = { id: 'a1', template: 'plate' as const, durability: 100 }
  const result = compareItem(character, plate)!
  const defense = result.rows.find(row => row.key === 'defense')
  assert.ok(defense && defense.next > defense.now && defense.better)
  assert.ok(!result.rows.some(row => row.now === row.next))
  assert.ok(!result.rows.some(row => row.key === 'light' || row.key === 'reach'), 'a torso piece does not change the swing')
})

test('the equipped item compares to nothing; non-equippable items have no comparison', () => {
  const character = hero()
  const equipped = character.gear.right!
  assert.deepEqual(compareItem(character, equipped)?.rows, [])
  assert.equal(compareItem(character, { id: 'b', template: 'bandage', durability: 100 }), undefined)
  const before = JSON.stringify(character)
  compareItem(character, { id: 'w', template: 'hammer', durability: 100 })
  assert.equal(JSON.stringify(character), before, 'comparison never changes the character')
})
