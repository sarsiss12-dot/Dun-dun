import { cellHeight, type Cell, type Dungeon } from './dungeon.js'
import type { Vec2 } from './lab.js'

interface Edge { to: Cell; passage: Vec2; gate?: number }

export class DungeonNavigation {
  private readonly neighbours = new Map<number, Edge[]>()
  constructor(private dungeon: Dungeon) {
    for (const [i, link] of dungeon.links.entries()) {
      const a = dungeon.cells[link.from], b = dungeon.cells[link.to]
      const passage = dungeon.corridors[i]
      const gate = dungeon.entities.find(entity => entity.id === 100+i && entity.solid)?.id
      for (const [from,to] of [[a,b],[b,a]]) {
        const edges = this.neighbours.get(from.id) ?? []
        edges.push({to,passage,gate})
        this.neighbours.set(from.id,edges)
      }
    }
  }
  private nearest(point: Vec2&{y?:number}) {
    let room = this.dungeon.cells[0], distance = Infinity
    for (const candidate of this.dungeon.cells) {
      const gap = (candidate.x-point.x)**2 + (candidate.z-point.z)**2 + (point.y===undefined?0:2*(cellHeight(candidate)-point.y)**2)
      if (gap < distance) { room = candidate; distance = gap }
    }
    return room
  }
  waypoint(from: Vec2&{y?:number}, target: Vec2&{y?:number}, open: ReadonlySet<number>) {
    const start = this.nearest(from), end = this.nearest(target)
    if (start === end) return target
    const seen = new Set([start.id])
    const queue: { edge: Edge; first: Edge }[] = []
    const add = (id: number, previous?: Edge) => {
      for (const edge of this.neighbours.get(id) ?? []) {
        if (seen.has(edge.to.id) || (edge.gate !== undefined && !open.has(edge.gate))) continue
        seen.add(edge.to.id)
        queue.push({edge,first:previous ?? edge})
      }
    }
    add(start.id)
    for (const { edge, first } of queue) {
      if (edge.to.id === end.id) {
        // Enter the doorway first so diagonal movement does not cut across its wall.
        const gap = Math.hypot(from.x-first.passage.x,from.z-first.passage.z)
        return gap > .92 ? first.passage : first.to
      }
      add(edge.to.id,first)
    }
  }
}
