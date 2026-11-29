import type { Hazard } from './dungeon.js'
export const HAZARDS = {
  spikes: { period: 150, warn: 75, strike: 108, duration: 16, damage: 23, color: 0xff6635, x: 1.05, z: 1.05 },
  darts: { period: 187, warn: 108, strike: 143, duration: 8, damage: 17, color: 0xe8ac54, x: 3.0, z: .65 },
  curse: { period: 216, warn: 132, strike: 172, duration: 24, damage: 25, color: 0xb083eb, x: 1.55, z: 1.55 },
  frost: { period:190,warn:92,strike:134,duration:19,damage:16,color:0x84b5d4,x:1.88,z:1.88 },
  falling: { period:227,warn:91,strike:162,duration:12,damage:31,color:0xe1b973,x:1.72,z:1.22 },
  scorch: { period:154,warn:66,strike:104,duration:22,damage:22,color:0xf37645,x:1.94,z:1.54 }
} satisfies Record<Hazard, Record<string, number>>
