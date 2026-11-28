import type { Dungeon } from '../../shared/world/dungeon.js'
import type { Vec2 } from '../../shared/world/lab.js'

export class DungeonMap {
  private dungeon?: Dungeon
  private ctx: CanvasRenderingContext2D | null
  private lastX = Infinity
  private lastZ = Infinity
  private readonly blueprint: HTMLCanvasElement
  private originX = 0
  private originZ = 0
  private scale = 1

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')
    this.blueprint = document.createElement('canvas')
    this.blueprint.width = canvas.width
    this.blueprint.height = canvas.height
  }
  set(dungeon?: Dungeon) {
    if (dungeon === this.dungeon) return
    this.dungeon = dungeon
    this.canvas.hidden = !dungeon
    if (!dungeon) return
    const ctx = this.blueprint.getContext('2d')
    if (!ctx) return
    const { cells, links, seed } = dungeon
    const x = cells.map(x => x.x), z = cells.map(x => x.z)
    this.originX = Math.min(...x) - 8
    this.originZ = Math.min(...z) - 8
    this.scale = Math.min(176 / (Math.max(...x) - this.originX + 8), 110 / (Math.max(...z) - this.originZ + 8))
    ctx.clearRect(0, 0, 176, 126)
    ctx.lineWidth = 3
    for (const link of links) {
      const a = cells[link.from], b = cells[link.to]
      if (a.kind === 'secret' || b.kind === 'secret') continue
      ctx.strokeStyle = link.lock ? '#a88247' : '#555967'
      ctx.beginPath()
      ctx.moveTo(this.x(a.x), this.z(a.z)); ctx.lineTo(this.x(b.x), this.z(b.z)); ctx.stroke()
    }
    for (const cell of cells) {
      if (cell.kind === 'secret') continue
      ctx.fillStyle = cell.kind === 'exit' ? '#9c79b9' : cell.kind === 'trap' ? '#a05340' : cell.kind === 'treasure' ? '#8b7145' : '#4a525d'
      ctx.fillRect(this.x(cell.x) - 4.5 * this.scale, this.z(cell.z) - 4.5 * this.scale, 9 * this.scale, 9 * this.scale)
    }
    ctx.fillStyle = '#d8c6aa'
    ctx.font = '11px sans-serif'
    ctx.fillText('Seed ' + seed, 8, 119)
    this.lastX = this.lastZ = Infinity
  }
  move(point: Vec2) {
    if (!this.dungeon || !this.ctx) return
    const x = Math.round(this.x(point.x)), z = Math.round(this.z(point.z))
    if (x === this.lastX && z === this.lastZ) return
    this.lastX = x; this.lastZ = z
    this.ctx.clearRect(0, 0, 176, 126)
    this.ctx.drawImage(this.blueprint, 0, 0)
    this.ctx.fillStyle = '#fff1c9'
    this.ctx.beginPath()
    this.ctx.arc(x, z, 2.4, 0, Math.PI * 2)
    this.ctx.fill()
  }
  private x(x: number) { return (x - this.originX) * this.scale }
  private z(z: number) { return (z - this.originZ) * this.scale }
}
