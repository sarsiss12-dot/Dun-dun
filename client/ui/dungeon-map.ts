import { roomAt, type Dungeon } from '../../shared/world/dungeon.js'
import type { Vec2 } from '../../shared/world/lab.js'

export class DungeonMap {
  private dungeon?: Dungeon
  private discovered = new Set<number>()
  private ctx: CanvasRenderingContext2D | null
  private lastX = Infinity
  private lastZ = Infinity
  private readonly blueprint: HTMLCanvasElement
  private originX = 0
  private originZ = 0
  private scale = 1
  private floor=0
  private manual?:number

  constructor(private canvas:HTMLCanvasElement,private toggle:HTMLButtonElement) {
    this.ctx = canvas.getContext('2d')
    this.blueprint = document.createElement('canvas')
    this.blueprint.width = canvas.width
    this.blueprint.height = canvas.height
  }
  set(dungeon?: Dungeon) {
    if (dungeon === this.dungeon) return
    this.dungeon = dungeon
    this.discovered.clear()
    this.floor=0
    this.manual=undefined
    this.draw(dungeon)
  }
  reveal(open: ReadonlySet<number>) {
    const dungeon = this.dungeon
    if (!dungeon) return
    const discovered = new Set(dungeon.entities.filter(entity => entity.kind === 'secretWall' && open.has(entity.id)).map(entity => {
      const link = dungeon.links[entity.id - 100]
      return link.to
    }))
    if ([...discovered].every(id => this.discovered.has(id)) && this.discovered.size === discovered.size) return
    this.discovered = discovered
    this.draw(dungeon)
  }
  switchFloor() {
    if(!this.dungeon||this.dungeon.options.floors<2) return
    this.manual=this.manual===undefined?1-this.floor:undefined
    if(this.manual!==undefined)this.floor=this.manual
    this.draw(this.dungeon)
  }
  private draw(dungeon?: Dungeon) {
    this.canvas.hidden = !dungeon
    this.toggle.hidden=!dungeon||dungeon.options.floors<2
    this.toggle.textContent=this.manual===undefined?'Kat · Otomatik':'Kat · '+(this.floor+1)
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
      if ((a.kind === 'secret' && !this.discovered.has(a.id)) || (b.kind === 'secret' && !this.discovered.has(b.id))) continue
      if((a.floor??0)!==this.floor&&(b.floor??0)!==this.floor) continue
      if((a.floor??0)!==(b.floor??0)){
        const landing=(a.floor??0)===this.floor?a:b
        const other=landing===a?b:a
        const xx=this.x(landing.x+(other.x-landing.x)*.21), zz=this.z(landing.z+(other.z-landing.z)*.21)
        ctx.fillStyle='#c1a779'
        for(let i=0;i<3;i++) ctx.fillRect(xx-3+i,zz-2+i*2,6-i*2,1)
        continue
      }
      ctx.strokeStyle = link.lock ? '#a88247' : '#555967'
      ctx.beginPath()
      ctx.moveTo(this.x(a.x), this.z(a.z)); ctx.lineTo(this.x(b.x), this.z(b.z)); ctx.stroke()
    }
    for (const cell of cells) {
      if((cell.floor??0)!==this.floor) continue
      if (cell.kind === 'secret' && !this.discovered.has(cell.id)) continue
      ctx.fillStyle = cell.kind === 'exit' ? '#9c79b9' : cell.kind === 'trap' ? '#a05340' : cell.kind === 'treasure' ? '#8b7145' : '#4a525d'
      if (cell.floor) ctx.strokeRect(this.x(cell.x) - 4.5 * this.scale, this.z(cell.z) - 4.5 * this.scale, 9 * this.scale, 9 * this.scale)
      ctx.fillRect(this.x(cell.x) - 4.5 * this.scale, this.z(cell.z) - 4.5 * this.scale, 9 * this.scale, 9 * this.scale)
    }
    ctx.fillStyle = '#d8c6aa'
    ctx.font = '11px sans-serif'
    ctx.fillText('Seed ' + seed + (dungeon.options.floors>1?' · Kat '+(this.floor+1):''), 8, 119)
    this.lastX = this.lastZ = Infinity
  }
  move(point: Vec2&{y?:number}, party:readonly (Vec2&{y?:number})[] = []) {
    if (!this.dungeon || !this.ctx) return
    const standing=roomAt(this.dungeon,point)?.floor
    if(this.manual===undefined&&standing!==undefined&&standing!==this.floor){
      this.floor=standing
      this.draw(this.dungeon)
    }
    const x = Math.round(this.x(point.x)), z = Math.round(this.z(point.z))
    if (!party.length && x === this.lastX && z === this.lastZ) return
    this.lastX = x; this.lastZ = z
    this.ctx.clearRect(0, 0, 176, 126)
    this.ctx.drawImage(this.blueprint, 0, 0)
    const earlier=this.ctx.fillStyle
    let otherFloor=0
    this.ctx.fillStyle='#b78fb5'
    for(const ally of party){
      const floor=roomAt(this.dungeon,ally)?.floor
      if(floor!==undefined&&floor!==this.floor){otherFloor++;continue}
      this.ctx.fillRect(this.x(ally.x)-1.5,this.z(ally.z)-1.5,3,3)
    }
    if(otherFloor) this.ctx.fillText(otherFloor+' ↑↓',140,119)
    this.ctx.fillStyle=earlier
    if(standing!==undefined&&standing!==this.floor) return
    this.ctx.fillStyle = '#fff1c9'
    this.ctx.beginPath()
    this.ctx.arc(x, z, 2.4, 0, Math.PI * 2)
    this.ctx.fill()
  }
  private x(x: number) { return (x - this.originX) * this.scale }
  private z(z: number) { return (z - this.originZ) * this.scale }
}
