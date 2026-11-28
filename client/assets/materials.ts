import * as T from 'three'
import { seededRandom } from '../../shared/world/random.js'

export type Style = 'A' | 'B' | 'C'
export const ART = {
  A: { stone: 0xa28b70, floor: 0x827a6c, trim: 0x9b9b8c, cloth: 0x79382a, gold: 0x91734c, flame: 0xffa558, magic: 0xd89958, ambient: 0xbcc3cc, fill: 0xcad6de, fog: 0x28262a },
  B: { stone: 0x929eaf, floor: 0x7a8793, trim: 0x829096, cloth: 0x65413c, gold: 0xa68454, flame: 0xff993e, magic: 0x86a7a3, ambient: 0xa9bcda, fill: 0x9aafc6, fog: 0x171c27 },
  C: { stone: 0x64648d, floor: 0x555570, trim: 0x9f94bf, cloth: 0x544482, gold: 0xe5b675, flame: 0xf9a45f, magic: 0x90a4ff, ambient: 0xaaa3ee, fill: 0xbdccff, fog: 0x242039 }
} as const

export function paintedTexture(kind: 'stone' | 'floor' | 'cloth' | 'wood' | 'metal', seed: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 192
  const ctx = canvas.getContext('2d')!
  const rng = seededRandom(seed)
  const base = ctx.createLinearGradient(10, 8, 174, 190)
  base.addColorStop(0, '#ddd7c9')
  base.addColorStop(.48, kind === 'wood' ? '#9b8570' : '#b4b3ad')
  base.addColorStop(1, '#737981')
  ctx.fillStyle = base
  ctx.fillRect(0, 0, 192, 192)
  for (let i = 0; i < 1600; i++) {
    const x = rng() * 192, y = rng() * 192
    ctx.fillStyle = rng() > .5 ? 'rgba(246,236,218,.13)' : 'rgba(32,36,49,.12)'
    const stretch = kind === 'wood' ? 48 : kind === 'metal' ? 13 : 8
    ctx.fillRect(x, y, 1 + rng() * (kind === 'cloth' ? 3 : stretch), .4 + rng() * 2.5)
  }
  if (kind === 'stone' || kind === 'floor') {
    for (let i = 0; i < 34; i++) {
      const x = rng() * 192, y = rng() * 192, radius = 6 + rng() * 34
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, radius)
      gradient.addColorStop(0, i % 2 ? 'rgba(68,93,110,.25)' : 'rgba(241,205,152,.2)')
      gradient.addColorStop(1, 'transparent')
      ctx.fillStyle = gradient
      ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2)
    }
    for (let i = 0; i < 21; i++) {
      const x = rng() * 192, y = rng() * 192, r = 11 + rng() * 31
      const damp = ctx.createRadialGradient(x, y, 0, x, y, r)
      damp.addColorStop(0, i % 3 ? 'rgba(34,44,38,.31)' : 'rgba(78,51,39,.34)')
      damp.addColorStop(1, 'transparent')
      ctx.fillStyle = damp
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    for (let i = 0; i < 8; i++) {
      let x = rng() * 192, y = rng() * 192
      ctx.beginPath()
      ctx.moveTo(x, y)
      for (let j = 0; j < 4; j++) { x += rng() * 13; y += rng() * 18 - 9; ctx.lineTo(x, y) }
      ctx.strokeStyle = 'rgba(48,49,54,.31)'
      ctx.lineWidth = .85
      ctx.stroke()
    }
    ctx.strokeStyle = 'rgba(246,232,212,.37)'
    ctx.lineWidth = 3
    ctx.strokeRect(2, 2, 188, 188)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.anisotropy = 4
  return tex
}

export function materials() {
  const stoneMap = paintedTexture('stone', 78)
  const floorMap = paintedTexture('floor', 91)
  const clothMap = paintedTexture('cloth', 14)
  const woodMap = paintedTexture('wood', 52)
  const metalMap = paintedTexture('metal', 11)
  const stone = new T.MeshStandardMaterial({ map: stoneMap, roughness: .91, vertexColors: true })
  const floor = new T.MeshStandardMaterial({ map: floorMap, roughness: .8, vertexColors: true })
  const trim = new T.MeshStandardMaterial({ map: stoneMap, roughness: .88, vertexColors: true })
  const cloth = new T.MeshStandardMaterial({ map: clothMap, roughness: .96, side: T.DoubleSide })
  const gold = new T.MeshStandardMaterial({ map: metalMap, roughness: .53, metalness: .38 })
  const iron = new T.MeshStandardMaterial({ color: 0x596477, map: metalMap, roughness: .47, metalness: .38 })
  const wood = new T.MeshStandardMaterial({ color: 0x76533d, map: woodMap, roughness: .9 })
  const magic = new T.MeshStandardMaterial({ roughness: .24, metalness: .21, emissiveIntensity: .48, flatShading: true })
  const flame = new T.MeshBasicMaterial({ color: 0xffb661, vertexColors: true })
  const soot = new T.MeshStandardMaterial({ color: 0x27242b, roughness: 1 })
  const bone = new T.MeshStandardMaterial({ color: 0xb9aa86, roughness: .94 })
  const moss = new T.MeshStandardMaterial({ color: 0x4e5a3e, roughness: 1, flatShading: true })
  const style = (name: Style) => {
    const palette = ART[name]
    stone.color.setHex(palette.stone)
    trim.color.setHex(palette.trim)
    floor.color.setHex(palette.floor)
    cloth.color.setHex(palette.cloth)
    gold.color.setHex(palette.gold)
    magic.color.setHex(palette.magic)
    magic.emissive.setHex(palette.magic)
    flame.color.setHex(palette.flame)
    floor.roughness = name === 'C' ? .65 : .86
  }
  style('B')
  return { stone, floor, trim, cloth, gold, iron, wood, magic, flame, soot, moss, bone, style }
}
export type SurfaceLibrary = ReturnType<typeof materials>
