export const RACES = {
  human: { name: 'İnsan', passives: [['cross-study','Doğuştan Öğrenci'], ['prepared','Hazırlıklı Gezgin']], active: ['second-wind','İkinci Nefes'], weakness: 'Düşük lanet direnci', hp: 0, dodge: 1, consumables: 4 },
  elf: { name: 'Elf', passives: [['keen-senses','Keskin Duyular'], ['dancing-blade','Dans Eden Bıçak']], active: ['wind-step','Rüzgâr Adımı'], weakness: 'Düşük azami can', hp: -12, dodge: 1, consumables: 3 },
  dwarf: { name: 'Cüce', passives: [['stone-memory','Taşın Hafızası'], ['field-repair','Usta Demirci']], active: ['quake','Deprem Darbesi'], weakness: 'Kısa dodge mesafesi', hp: 0, dodge: .83, consumables: 3 },
  orc: { name: 'Ork', passives: [['blood-scent','Kan Kokusu'], ['brute-force','Kaba Kuvvet']], active: ['war-cry','Savaş Narası'], weakness: 'Yavaş mana yenilenmesi', hp: 0, dodge: 1, consumables: 3 },
  ashborn: { name: 'Külsoylu', passives: [['curse-feed','Lanetle Beslenme'], ['soul-harvest','Ruh Hasadı']], active: ['soul-burst','Ruh Patlaması'], weakness: 'Düşük iyileştirme verimi', hp: 0, dodge: 1, consumables: 3 },
  reptile: { name: 'Sürüngen Halkı', passives: [['cold-hunter','Soğukkanlı Avcı'], ['regenerate','Doğal Rejenerasyon']], active: ['shed-skin','Deri Değişimi'], weakness: 'Düşük soğuk direnci', hp: 0, dodge: 1, consumables: 3 }
} as const
export type Race = keyof typeof RACES
export const RACE_IDS = Object.keys(RACES) as Race[]
export const SKIN = [0xb78472, 0x80543f, 0xd1a995, 0x694439] as const
export const HAIR = [0x342532, 0x62402d, 0x9e967b, 0x281e25] as const
export const EYES = [0x606f5d, 0x588192, 0x8d684e, 0xcb9e54] as const
export interface Appearance { build: number; skin: number; face: number; hair: number; hairColor: number; beard: number; eyes: number }
export const DEFAULT_LOOK: Appearance = { build: 0, skin: 0, face: 0, hair: 1, hairColor: 0, beard: 1, eyes: 0 }
export const APPEARANCE_LIMITS = { build:2, skin:3, face:2, hair:4, hairColor:3, beard:3, eyes:3 } as const
export function appearance(value: unknown): Appearance {
  const input = value && typeof value === 'object' ? value as Record<string, unknown> : {}
  return Object.fromEntries(Object.entries(DEFAULT_LOOK).map(([key, fallback]) => {
    const n = input[key]
    const max = APPEARANCE_LIMITS[key as keyof Appearance]
    return [key, typeof n === 'number' && Number.isInteger(n) && n >= 0 && n <= max ? n : fallback]
  })) as unknown as Appearance
}

export function raceAppearance(race: Race, value: unknown): Appearance {
  const look = appearance(value)
  if (race === 'elf' || race === 'reptile') look.beard = 0
  if (race === 'reptile') look.hair = look.hairColor = 0
  return look
}

/** The caller supplies cosmetic entropy. Gameplay seed streams never enter this path. */
export function randomAppearance(race: Race, previous: Appearance, random: () => number): Appearance {
  const picked = Object.fromEntries(Object.entries(APPEARANCE_LIMITS).map(([key,limit])=>[key,Math.floor(random()*(limit+1))]))
  const look = raceAppearance(race,picked)
  const before = raceAppearance(race,previous)
  if (Object.keys(look).every(key=>look[key as keyof Appearance]===before[key as keyof Appearance]))
    look.face=(look.face+1)%(APPEARANCE_LIMITS.face+1)
  return look
}
