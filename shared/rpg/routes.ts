import { BIOMES, type DungeonOptions } from '../world/dungeon-options.js'
import type { World } from './save.js'
import { depthScale } from '../combat/tuning.js'

export const BIOME_NAMES = {
  ash: 'Kül Mahzeni', rot: 'Çürümüş Yeraltı Mezarlığı', ritual: 'Lanetli Ritüel Tapınağı', frost:'Donmuş Yeraltı Geçitleri', mine:'Terk Edilmiş Madenler', scarlet:'Kızıl Uçurum'
} as const
export interface Route {
  id: string
  /** 1-based expedition depth this route is played at. */
  depth?: number
  seed: number
  title: string
  risk: string
  reward: string
  options: DungeonOptions
}
export function routesFor(world: World): Route[] {
  const { seed, depth, options } = world
  if (depth === 0) return [{ id: '0:0', depth: 1, seed, options, title: BIOME_NAMES[options.biome],
    risk: 'İlk sefer · İşaretli düzenekler', reward: 'Standart keşif ödülü' }]
  const salt = (seed ^ Math.imul(depth, 0x9e3779b1)) >>> 0
  const available=world.generator>=5?BIOMES:BIOMES.slice(0,3)
  return [
    { name: 'Keşif', risk: 'Daha az tuzak · Kısa yan yollar', reward: 'Orta XP/SP fırsatı', traps: 0, encounters: 1, treasure: 1 },
    { name: 'Define', risk: 'Yoğun düzenekler · Gizli geçit fırsatı', reward: 'Daha çok sandık fırsatı', traps: 2, encounters: 1, treasure: 2 },
    { name: 'Av', risk: 'Yoğun düşman ve elit riski', reward: 'Yüksek XP/SP fırsatı', traps: 1, encounters: 2, treasure: 1 }
  ].map((choice, i): Route => {
    const biome = available[(salt + i) % available.length]
    const difficulty = Math.min(3, options.difficulty + Number(i === 2)) as DungeonOptions['difficulty']
    return { id: depth + ':' + i, depth: depth + 1, seed: (salt ^ Math.imul(i + 1, 0x85ebca6b)) >>> 0,
      title: BIOME_NAMES[biome] + ' · ' + choice.name, risk: choice.risk, reward: choice.reward,
      options: { ...options, biome, difficulty, traps: choice.traps as DungeonOptions['traps'],
        encounters: choice.encounters as DungeonOptions['encounters'], treasure: choice.treasure as DungeonOptions['treasure'] } }
  })
}

export function routePreview(route: Route) {
  const { length, difficulty, floors } = route.options
  const rooms = { short: '5–8', normal: '8–15', long: '15–25' }[length]
  return rooms + ' oda hedefi · Zorluk ' + difficulty + ' · ' + floors + ' seviye · ' + route.risk + ' · ' + route.reward + ' · ' + depthSummary(route.depth ?? 1)
}

/** Honest depth risk/reward line from the active balance profile, rounded down so it never overstates. */
export function depthSummary(depth: number) {
  const scale = depthScale(depth)
  const fmt = (value: number) => (Math.floor(value * 10) / 10).toLocaleString('tr-TR')
  if (scale.hp <= 1) return 'Derinlik ' + scale.depth
  return 'Derinlik ' + scale.depth + ': düşman canı ×' + fmt(scale.hp) + ', hasarı ×' + fmt(scale.damage) + ', ödül ×' + fmt(scale.reward) +
    (scale.eliteExtra ? ', elit odada ek düşman' : '') + (scale.tempo < 1 ? ', daha sık saldırı' : '') + (scale.bossPosture ? ', boss duruşu güçlü' : '')
}
