import { heightOn, stairTreads, type Ground } from '../../shared/world/ground.js'
import { HAZARDS } from '../../shared/world/hazards.js'
import { TorchPool, torchSpill } from './torch-light.js'
import * as T from 'three'
import { seededRandom } from '../../shared/world/random.js'
import type { Dungeon, DungeonEntity } from '../../shared/world/dungeon.js'
import type { Simulation } from '../../shared/combat/simulation.js'
import type { Solid, Vec2 } from '../../shared/world/lab.js'
import { barrel, urn } from '../assets/decor.js'
import { Batch, mesh, paint, slab } from '../assets/geometry.js'
import { materials } from '../assets/materials.js'
import type { Quality } from './quality.js'

interface Chunk extends Vec2 { y:number; group: T.Group; batch: Batch; dress?: T.Group }
interface Mechanism { entity: DungeonEntity; mesh: T.Object3D; lamp?: T.MeshBasicMaterial; spikes?: T.Group }

export class DungeonView {
  readonly group = new T.Group()
  private readonly surface = materials()
  private readonly chunks: Chunk[] = []
  private readonly props = new Map<number, T.Object3D>()
  private readonly mechanisms: Mechanism[] = []
  private readonly sources: T.Vector3[] = []
  private readonly flames:T.Mesh[]=[]
  private readonly lights = new TorchPool(this.group, 4)
  private readonly stain = new T.MeshStandardMaterial({ color: 0x391d1c, roughness: .95 })
  private readonly ember = new T.MeshBasicMaterial({ color: 0xffa34d })
  private readonly flameGeometry=new T.LatheGeometry([
    new T.Vector2(.004,-.11),new T.Vector2(.077,-.075),new T.Vector2(.095,-.015),new T.Vector2(.051,.095),
    new T.Vector2(.031,.161),new T.Vector2(.002,.25)
  ],7)
  private readonly random: () => number

  constructor(readonly dungeon: Dungeon) {
    const biome = dungeon.options.biome
    if (biome === 'rot') {
      this.surface.stone.color.setHex(0x71795e)
      this.surface.floor.color.setHex(0x576049)
      this.surface.moss.color.setHex(0x657346)
    } else if (biome === 'ritual') {
      this.surface.stone.color.setHex(0x5b4b64)
      this.surface.floor.color.setHex(0x494751)
      this.surface.magic.emissive.setHex(0x9e54bc)
    }
    const palette = {
      frost:{stone:0x66788a,floor:0x526878,trim:0x7893a2},
      mine:{stone:0x5d5448,floor:0x4c453d,trim:0x594d3e},
      scarlet:{stone:0x735350,floor:0x4f4048,trim:0x79504b},
    }
    const colors=biome==='frost'||biome==='mine'||biome==='scarlet'?palette[biome]:undefined
    if(colors){
      this.surface.stone.color.setHex(colors.stone)
      this.surface.floor.color.setHex(colors.floor)
      this.surface.trim.color.setHex(colors.trim)
    }
    this.random = seededRandom(dungeon.seed ^ 41671)
    for (const cell of dungeon.cells) {
      const floor = dungeon.ground[cell.id]
      const chunk = this.chunk(floor)
      const y = floor.y
      this.floor(chunk, floor, y + 4.51, 5)
      const dress = chunk.dress = new T.Group()
      dress.position.y = y
      chunk.group.add(dress)
      this.dress(dress, cell.x, cell.z, cell.kind === 'secret' || cell.kind === 'exit')
      const fire = mesh(chunk.group, this.flameGeometry, this.ember, cell.x + 2.35, 2.11 + y, cell.z - 2.2)
      this.flames.push(fire)
      mesh(chunk.group, new T.CylinderGeometry(.24, .08, .20, 8), this.surface.iron, fire.position.x, y + 1.9, fire.position.z)
      mesh(chunk.group, new T.CylinderGeometry(.06, .15, 1.91, 8), this.surface.iron, fire.position.x, y + .92, fire.position.z)
      this.sources.push(fire.position)
    }
    for (const [i, hall] of dungeon.corridors.entries()) {
      const floor = dungeon.ground[dungeon.cells.length + i]
      const chunk = this.chunk(floor)
      const link = dungeon.links[i], origin = dungeon.cells[link.from]
      const east = origin.x !== dungeon.cells[link.to].x
      if(link.bridge){this.riftBridge(chunk,floor,east);continue}
      this.floor(chunk, floor, dungeon.ceilings[dungeon.cells.length + i].bottom!, 2)
      for (const sign of [-1, 1]) {
        const pier = slab(.23, 2.74, .28, .026, this.random)
        chunk.batch.solid(pier, this.surface.trim, hall.x + (east ? 0 : sign * 1.47), 1.37 + floor.y, hall.z + (east ? sign * 1.47 : 0))
      }
      if(link.stair) for(const fraction of [-.32,.32]){
        const x=hall.x+(east?hall.width*fraction:1.03)
        const z=hall.z+(east?1.03:hall.depth*fraction)
        const y=heightOn(floor,x,z)
        const fire=mesh(chunk.group,this.flameGeometry,this.ember,x,y+2.11,z)
        this.flames.push(fire)
        mesh(chunk.group,new T.CylinderGeometry(.14,.056,.20,7),this.surface.iron,x,y+1.92,z)
        mesh(chunk.group,new T.CylinderGeometry(.051,.106,1.94,7),this.surface.iron,x,y+.91,z)
        this.sources.push(fire.position)
      }
      if (dungeon.options.biome === 'mine') this.timberFrame(chunk, hall, floor.y, east)
      else {
        const arch = new T.TorusGeometry(1.48, .13, 6, 16, Math.PI)
        chunk.batch.solid(paint(arch, .7), this.surface.trim, hall.x, 1.57 + floor.y, hall.z, 0, east ? Math.PI / 2 : 0)
      }
      this.corridorMotif(chunk, hall, floor.y, east, i)
    }
    this.group.add(torchSpill(this.sources,2.65,2.11))
    for (const wall of dungeon.walls) this.masonry(this.nearest(wall), wall)
    for (const chunk of this.chunks) chunk.batch.build(chunk.group)
    for (const prop of dungeon.props) {
      const object = (prop.kind === 'urn' ? urn : barrel)(this.nearest(prop).group, this.surface, prop.x, prop.z)
      object.position.y = prop.y ?? 0
      this.props.set(prop.id, object)
    }
    for (const item of dungeon.entities) this.place(item)
  }
  private chunk(point: Ground): Chunk {
    const chunk = { x: point.x, z: point.z, y:point.y, group: new T.Group(), batch: new Batch() }
    this.group.add(chunk.group)
    this.chunks.push(chunk)
    return chunk
  }
  private nearest(point:Vec2&{y?:number;bottom?:number}) {
    const height=point.y??point.bottom??0
    const score=(chunk:Chunk)=>(chunk.x-point.x)**2+(chunk.z-point.z)**2+(chunk.y-height)**2
    return this.chunks.reduce((a,b)=>score(a)<=score(b)?a:b)
  }
  private floor(chunk: Chunk, floor: Ground, ceiling: number, n: number) {
    const { width, depth, y, sx = 0, sz = 0 } = floor
    if (floor.steps) {
      chunk.batch.solid(paint(new T.BoxGeometry(width,.18,depth),.55),this.surface.stone,chunk.x,ceiling+.042,chunk.z)
      for (const tread of stairTreads(floor)) {
        const stone = slab(tread.width-.009,tread.depth-.009,.24,.013,this.random,{axis:2,direction:1})
        stone.rotateX(-Math.PI/2)
        chunk.batch.solid(stone,this.surface.floor,tread.x,tread.height-.12,tread.z)
      }
      return
    }
    const w = width / n, d = depth / n
    const pitch = -Math.atan(sz), roll = Math.atan(sx)
    const wr = Math.hypot(1, sx), dr = Math.hypot(1, sz)
    chunk.batch.solid(paint(new T.BoxGeometry(width * wr, .21, depth * dr), .47), this.surface.floor, chunk.x, y - .121, chunk.z, pitch, 0, roll)
    chunk.batch.solid(paint(new T.BoxGeometry(width, .18, depth), .55), this.surface.stone, chunk.x, ceiling + .042, chunk.z)
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const xx = chunk.x + (x - (n-1)/2) * w, zz = chunk.z + (z - (n-1)/2) * d
      const tile = slab(w * wr - .019, d * dr - .023, .12, .019, this.random, { axis: 2, direction: 1 })
      tile.rotateX(-Math.PI / 2)
      chunk.batch.solid(tile, this.surface.floor, xx, heightOn(floor,xx,zz) - .064, zz, pitch, 0, roll)
    }
  }
  /** Mine corridors are timbered: two raked posts and a lintel replace the stone arch (render only, no collision). */
  private timberFrame(chunk: Chunk, hall: Vec2, y: number, east: boolean) {
    const at = (lateral: number) => east ? { x: hall.x, z: hall.z + lateral } : { x: hall.x + lateral, z: hall.z }
    for (const side of [-1, 1]) {
      const p = at(side * 1.32)
      chunk.batch.solid(slab(.24, 2.95, .26, .03, this.random), this.surface.wood, p.x, y + 1.47, p.z, 0, east ? Math.PI / 2 : 0, side * .05)
      const brace = at(side * 1.02)
      chunk.batch.solid(slab(.13, .82, .14, .02, this.random), this.surface.wood, brace.x, y + 2.62, brace.z, east ? side * .75 : 0, 0, east ? 0 : -side * .75)
    }
    chunk.batch.solid(slab(3.05, .27, .3, .02, this.random), this.surface.wood, hall.x, y + 3.02, hall.z, 0, east ? Math.PI / 2 : 0)
    for (const side of [-1, 1]) { const b = at(side * .7); chunk.batch.solid(new T.IcosahedronGeometry(.05, 0), this.surface.iron, b.x, y + 3.02, b.z) }
  }
  /**
   * Alpha.12 WORLD-007: every biome dresses its corridors with its own silhouette, kept against the walls or
   * above head height so movement, camera and line of sight are unchanged. Purely cosmetic: the dungeon graph,
   * generator version and checksums do not change. The per-corridor index varies the combination.
   */
  private corridorMotif(chunk: Chunk, hall: Vec2 & { width: number; depth: number }, y: number, east: boolean, index: number) {
    const biome = this.dungeon.options.biome, m = this.surface, b = chunk.batch
    const length = (east ? hall.width : hall.depth) / 2 - .35
    const at = (along: number, lateral: number) => east ? { x: hall.x + along, z: hall.z + lateral } : { x: hall.x + lateral, z: hall.z + along }
    const yaw = east ? Math.PI / 2 : 0
    const variant = index % 3
    if (biome === 'ash') {
      // Lahit nişi: a low sarcophagus lid against one wall and a cracked keystone over the arch.
      const side = index % 2 ? 1 : -1, p = at((variant - 1) * length * .45, side * 1.18)
      b.solid(slab(1.32, .38, .52, .05, this.random), m.stone, p.x, y + .19, p.z, 0, yaw)
      b.solid(slab(1.4, .09, .58, .03, this.random), m.trim, p.x, y + .42, p.z, 0, yaw + .04)
      b.solid(new T.SphereGeometry(.11, 7, 5).scale(1, .8, .9), m.bone, p.x, y + .52, p.z)
      b.solid(slab(.36, .44, .3, .03, this.random), m.trim, hall.x, y + 3.02, hall.z, 0, yaw)
    } else if (biome === 'rot') {
      // Roots: arcs hang from the ceiling edge on both walls and pool into a stained floor patch.
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const p = at((i - 1) * length * .55 + side * .2, side * 1.24)
        b.solid(new T.TorusGeometry(.42 + i * .08, .045, 5, 10, Math.PI * .9), m.wood, p.x, y + 2.55 - i * .12, p.z, 0, yaw + (east ? 0 : Math.PI / 2), side * .4)
      }
      const s = at(0, (index % 2 ? 1 : -1) * .95)
      b.solid(new T.CylinderGeometry(.48, .48, .012, 9), this.stain, s.x, y + .008, s.z)
    } else if (biome === 'ritual') {
      // Seal: a flat engraved ring on the floor (no height) and rune plates on both piers.
      const c = at((variant - 1) * length * .4, 0)
      b.solid(new T.TorusGeometry(.62, .016, 4, 22), m.gold, c.x, y + .012, c.z, -Math.PI / 2)
      for (let i = 0; i < 3; i++) { const t = i * Math.PI * 2 / 3 + index; b.solid(new T.BoxGeometry(.04, .01, .38), m.iron, c.x + Math.sin(t) * .42, y + .016, c.z + Math.cos(t) * .42, 0, t) }
      for (const side of [-1, 1]) { const p = at(0, side * 1.33); b.solid(new T.OctahedronGeometry(.11).scale(.5, 1.6, .5), m.magic, p.x, y + 1.95, p.z) }
    } else if (biome === 'frost') {
      // Icicles under the arch and a frozen sheet along one wall.
      for (let i = 0; i < 7; i++) {
        // Hung from the arch's underside so they follow its curve and stay above head height.
        const lateral = (i / 6 - .5) * 2.3, h = .22 + ((i * 37 + index * 11) % 7) / 14
        const p = at(0, lateral), top = 1.57 + Math.sqrt(Math.max(0, 1.35 ** 2 - lateral ** 2))
        b.solid(new T.ConeGeometry(.07, h, 5), m.trim, p.x, y + top - h / 2, p.z, Math.PI)
      }
      const p = at((variant - 1) * length * .5, (index % 2 ? 1 : -1) * 1.15)
      b.solid(slab(1.3, .03, .5, .02, this.random), m.trim, p.x, y + .016, p.z, 0, yaw)
    } else if (biome === 'mine') {
      // Ore cart remains and a support jack against the wall; rails stay in the rooms.
      const side = index % 2 ? 1 : -1, p = at((variant - 1) * length * .5, side * 1.1)
      b.solid(slab(.72, .42, .5, .03, this.random), m.wood, p.x, y + .3, p.z, 0, yaw)
      for (const dx of [-.24, .24]) { const w = at((variant - 1) * length * .5 + dx, side * 1.1); b.solid(new T.TorusGeometry(.1, .03, 5, 9), m.iron, w.x, y + .1, w.z, 0, yaw + Math.PI / 2) }
      for (let i = 0; i < 3; i++) b.solid(new T.IcosahedronGeometry(.09, 0), m.gold, p.x + (i - 1) * .1, y + .55, p.z)
    } else if (biome === 'scarlet') {
      // Red crystal clusters at the pier feet, leaning off the wall.
      for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
        const p = at((i - 1) * .32 + (variant - 1) * .5, side * (1.22 - i * .05))
        b.solid(new T.OctahedronGeometry(.13 + i * .04).scale(.6, 2.1, .6), this.stain, p.x, y + .26 + i * .05, p.z, 0, i, side * .32)
      }
    }
  }
  private riftBridge(chunk:Chunk,floor:Ground,east:boolean) {
    const span=east?floor.width:floor.depth, rail=east?floor.depth:floor.width
    for(let i=0;i<7;i++){
      const offset=(i/6-.5)*span
      const x=chunk.x+(east?offset:0), z=chunk.z+(east?0:offset)
      chunk.batch.solid(paint(new T.BoxGeometry(east?span/7+.16:rail,.22,east?rail:span/7+.16),.55),
        this.surface.wood,x,floor.y-.115,z)
    }
    for(const side of [-1,1])for(let i=0;i<5;i++){
      const longitudinal=(i/4-.5)*span, lateral=(rail/2+.47+i*.21)*side
      const x=chunk.x+(east?longitudinal:lateral), z=chunk.z+(east?lateral:longitudinal)
      chunk.batch.solid(slab(.48,.95,1.43,.10,this.random),this.surface.stone,x,floor.y-1.48-i*.62,z,.17,-.4,side*.25)
    }
  }
  private masonry(chunk: Chunk, wall: Solid) {
    const alongX = wall.width > wall.depth, long = alongX ? wall.width : wall.depth, deep = alongX ? wall.depth : wall.width
    const yaw = alongX ? 0 : Math.PI / 2
    const bottom = wall.bottom ?? 0, height = wall.height - bottom
    chunk.batch.solid(paint(new T.BoxGeometry(long, height, deep - .07), .49), this.surface.stone, wall.x, bottom + height / 2, wall.z, 0, yaw)
    const rows = Math.ceil(height / .71), h = height / rows
    for (let row = 0; row < rows; row++) {
      let offset = -long / 2
      while (long / 2 - offset > .08) {
        const remaining = long / 2 - offset
        const size = Math.min(remaining,(row%2?.59:1.11)+this.random()*.72)
        const middle = offset + size / 2
        offset += size
        if (size < .08) continue
        chunk.batch.solid(slab(size - .020, h - .021, deep, .029, this.random), this.surface.stone,
          wall.x + (alongX ? middle : 0), bottom + h * (row + .5), wall.z + (alongX ? 0 : middle), 0, yaw)
      }
    }
  }
  private dress(group: T.Group, x: number, z: number, ritual: boolean) {
    const batch = new Batch()
    for (let i = 0; i < 8; i++) {
      const px = x + 2.2 + this.random() * 1.8, pz = z + 2.1 + this.random() * 1.6
      batch.solid(new T.IcosahedronGeometry(.11 + this.random() * .17, 0), i % 3 ? this.surface.moss : this.surface.soot, px, .06, pz)
      batch.solid(new T.CylinderGeometry(.10 + this.random() * .18, .18, .01, 7), this.stain, px - .56, .009, pz + .21)
    }
    for (let i = 0; i < 5; i++) {
      batch.solid(new T.CylinderGeometry(.042, .053, .34, 7), this.surface.bone, x + 3.24 + i * .12, .065, z + 2.87, 0, i * .14, 1.54)
      batch.solid(new T.TorusGeometry(.09, .025, 6, 10), this.surface.iron, x - 3.38, 2.87 - i * .14, z - 3.37, 0, i % 2 ? Math.PI / 2 : 0)
    }
    batch.solid(new T.SphereGeometry(.17, 10, 7).scale(1,.87,.86), this.surface.bone, x + 3.48, .145, z + 3.25)
    for (const sign of [-1, 1]) batch.solid(new T.SphereGeometry(.048, 6, 5), this.surface.soot, x + 3.48 + sign * .064, .17, z + 3.38)
    const cloth = new T.PlaneGeometry(.92, 1.52, 6, 7)
    const v = cloth.getAttribute('position')
    for (let i = 0; i < v.count; i++) v.setXYZ(i, v.getX(i), v.getY(i) + (v.getY(i) < -.7 ? Math.abs(Math.sin(i * 1.23)) * .26 : 0), Math.sin(i * .92) * .056)
    cloth.computeVertexNormals()
    batch.solid(cloth, this.surface.cloth, x + 3.77, 2.75, z - 3.47)
    if (this.dungeon.options.biome === 'rot') {
      for (const dx of [-3.7, 3.7]) {
        batch.solid(slab(.68, .97, .26, .09, this.random), this.surface.trim, x + dx, .5, z - 2.7, 0, .2, -.12)
        batch.solid(new T.TorusGeometry(.56, .039, 5, 12, Math.PI * 1.3), this.surface.wood, x + dx, .19, z - 2.55, -1.4, .4, .7)
      }
    } else if (this.dungeon.options.biome === 'ritual') {
      for (const dx of [-3.45, 3.45]) {
        batch.solid(slab(.74, .53, .74, .07, this.random), this.surface.trim, x + dx, .25, z - 2.9)
        batch.solid(new T.OctahedronGeometry(.32).scale(.76,2.3,.9), this.surface.magic, x + dx, .96, z - 2.9)
      }
    }
    const biome=this.dungeon.options.biome
    if(biome==='frost') {
      const ice = this.surface.trim
      for(const side of [-1,1])for(let i=0;i<5;i++){
        const h=.46+this.random()*.83
        batch.solid(new T.ConeGeometry(.16,h,5),ice,x+side*(3.39+i*.19),4.26-h*.5,z-3.28,Math.PI)
      }
      batch.solid(slab(1.7,.04,1.1,.03,this.random),ice,x+2.45,.03,z-.95,0,.19)
    }else if(biome==='mine'){
      for(const px of [-3.3,-2.58])batch.solid(new T.BoxGeometry(.045,.046,8.2),this.surface.iron,x+px,.064,z)
      for(let zt=-3.8;zt<=3.8;zt+=.6)batch.solid(new T.BoxGeometry(1.07,.05,.18),this.surface.wood,x-2.94,.048,z+zt)
      for(const pz of [-3.9,3.9]){
        for(const side of [-1,1])batch.solid(slab(.28,3.45,.29,.03,this.random),this.surface.wood,x+side*3.92,1.72,z+pz,0,0,side*.09)
        batch.solid(slab(8.7,.31,.26,.02,this.random),this.surface.wood,x,3.38,z+pz)
      }
      for(let i=0;i<8;i++)batch.solid(new T.IcosahedronGeometry(.13,.0),this.surface.gold,x-4.4,.32+i*.32,z-2.1+Math.sin(i)*.4)
    }else if(biome==='scarlet'){
      for(const side of [-1,1]){
        batch.solid(slab(.81,.09,3.65,.05,this.random),this.stain,x+side*3.38,.08,z-.65)
        for(let i=0;i<5;i++)batch.solid(new T.OctahedronGeometry(.2+this.random()*.16).scale(.8,1.94,.83),this.surface.soot,x+side*(3.64+i*.07),.32+i*.035,z-i*.51,0,i*.64,side*.25)
        batch.solid(slab(.33,1.12,.44,.045,this.random),this.surface.trim,x+side*2.84,.55,z+1.25)
      }
    }
    if(biome==='ash'){
      const crack=new T.BoxGeometry(.035,.01,1.52)
      for(let i=0;i<4;i++){
        batch.solid(crack.clone(),this.surface.soot,x-2.8+i*.23,.012,z+2.4+i*.13,0,-.8+i*.45)
      }
      crack.dispose()
      batch.solid(slab(.95,.24,1.5,.1,this.random),this.surface.trim,x-3.84,.1,z+2.25,0,.26)
      batch.solid(slab(.65,.17,.78,.09,this.random),this.surface.stone,x-4.05,.22,z+2.55,0,-.21,.14)
    }
    if(biome==='rot'){
      for(const side of [-1,1])for(let i=0;i<4;i++){
        const slope=side*(.23+i*.27)
        batch.solid(new T.CylinderGeometry(.055,.1,.93+i*.12,5),this.surface.wood,
          x+side*3.7+Math.sin(i)*.2,.33+i*.13,z-4.06+i*.21,.2,0,slope)
      }
    }
    if(biome==='ritual'){
      batch.solid(new T.TorusGeometry(1.15,.019,4,26),this.surface.trim,x,.013,z+1.73,-Math.PI/2)
      for(let i=0;i<5;i++){
        const t=i*Math.PI*2/5
        batch.solid(new T.BoxGeometry(.055,.014,.52),this.surface.iron,x+Math.sin(t)*.86,.018,z+1.73+Math.cos(t)*.86,0,t)
      }
    }
    if (ritual) {
      batch.solid(new T.TorusGeometry(.8, .042, 7, 24), this.surface.gold, x, .023, z - 2.5, -Math.PI / 2)
      batch.solid(new T.ConeGeometry(.16, .41, 5), this.surface.magic, x - .64, .27, z - 3.22)
    }
    batch.build(group)
  }
  private place(entity: DungeonEntity) {
    const root = new T.Group()
    root.position.set(entity.x, entity.y ?? 0, entity.z)
    this.nearest(entity).group.add(root)
    const m = this.surface
    const entry: Mechanism = { entity, mesh: root }
    if (entity.solid) {
      const solid = entity.solid
      root.rotation.y = solid.width < solid.depth ? Math.PI / 2 : 0
      const batch = new Batch()
      if (entity.kind === 'secretWall') {
        for (let row = 0; row < 5; row++) for (const dx of [-.93, 0, .93]) {
          batch.solid(slab(.913, .595, .33, .04, this.random), m.stone, dx, .305 + row * .61, 0)
        }
        batch.solid(new T.BoxGeometry(.028, 1.06, .03), m.soot, .18, 1.54, .18, 0, 0, -.28)
        batch.solid(new T.BoxGeometry(.024, 1.05, .03), m.soot, -.12, 1.07, -.18, 0, 0, .34)
        batch.build(root)
        this.mechanisms.push(entry)
        return
      }
      for (let i = 0; i < 11; i++) {
        const x = (i - 5) * .25
        batch.solid(new T.BoxGeometry(.242, 3.05, .15), m.wood, x, 1.525, 0)
        for (const y of [.49, 2.16]) batch.solid(new T.IcosahedronGeometry(.049, 0), m.iron, x, y, .11)
      }
      for (const y of [.49, 2.16]) batch.solid(new T.BoxGeometry(2.78, .14, .195), m.iron, 0, y, 0)
      batch.build(root)
      mesh(root, new T.TorusGeometry(.12, .027, 7, 16), entity.lock ? m.gold : m.iron, .82, 1.27, .121)
    } else if (entity.kind === 'trap') {
      mesh(root, slab(1.71, .12, 1.71, .04, this.random), m.trim, 0, -.025, 0)
      entry.lamp = new T.MeshBasicMaterial({ color: 0x934130 })
      const hazard = HAZARDS[entity.hazard ?? 'spikes']
      const mark = entity.hazard === 'darts' ? new T.PlaneGeometry(5.9, .9) : new T.RingGeometry(hazard.x * .69, hazard.x * .82, 24)
      mesh(root, mark.rotateX(-Math.PI / 2), entry.lamp, 0, .048, 0)
      const batch = new Batch()
      entry.spikes = new T.Group()
      root.add(entry.spikes)
      if (entity.hazard==='frost'||entity.hazard==='falling'||entity.hazard==='scorch'){
        for(let i=0;i<8;i++){
          const theta=i*Math.PI/4
          const geometry=entity.hazard==='falling'?new T.DodecahedronGeometry(.24,0):new T.ConeGeometry(.16,.59,5)
          const material=entity.hazard==='scorch'?this.ember:entity.hazard==='frost'?m.trim:m.stone
          batch.solid(geometry,material,Math.cos(theta)*1.1,.43+this.random()*.2,Math.sin(theta)*1.1,0,i)
        }
      } else if (entity.hazard === 'curse') {
        for (let i = 0; i < 8; i++) {
          const theta = i * Math.PI / 4
          batch.solid(new T.OctahedronGeometry(.17), m.magic, Math.cos(theta) * 1.25, .27, Math.sin(theta) * 1.25)
        }
      } else if (entity.hazard === 'darts') {
        for (const y of [.66, .96, 1.26]) batch.solid(new T.ConeGeometry(.029, 4.9, 5), m.iron, 0, y, 0, 0, 0, -Math.PI / 2)
      } else for (const x of [-.43, 0, .43]) for (const z of [-.44, 0, .44]) batch.solid(new T.ConeGeometry(.079, .74, 5), m.iron, x, .37, z)
      batch.build(entry.spikes)
    } else if (entity.kind === 'key') {
      mesh(root, new T.TorusGeometry(.14, .027, 8, 18), m.gold, 0, .21, 0)
      mesh(root, new T.BoxGeometry(.05, .27, .05), m.gold, 0, .23, 0).rotation.z = -.96
    } else if (entity.kind === 'chest') {
      mesh(root, new T.BoxGeometry(.93, .49, .64), m.wood, 0, .27, 0)
      const lid = mesh(root, new T.BoxGeometry(1, .16, .71), m.wood, 0, .582, 0)
      lid.name = 'lid'
      for (const sign of [-1, 1]) mesh(root, new T.BoxGeometry(.09, .53, .675), m.iron, sign * .36, .31, 0)
      mesh(root, new T.BoxGeometry(.15, .18, .075), m.gold, 0, .43, .37)
    } else {
      mesh(root, new T.TorusGeometry(.72, .072, 8, 26), m.magic, 0, 1.1, 0)
      mesh(root, new T.TorusGeometry(.49, .028, 6, 22), m.gold, 0, 1.1, .035)
      mesh(root, slab(1.6, .19, .88, .065, this.random), m.trim, 0, .063, 0)
    }
    this.mechanisms.push(entry)
  }
  update(sim: Simulation, camera: T.Vector3, time: number, dt: number, quality: Quality) {
    this.stain.visible = quality.blood > 0
    for (const chunk of this.chunks) {
      chunk.group.visible = (chunk.x - camera.x) ** 2 + (chunk.z - camera.z) ** 2 + (chunk.y+1.5-camera.y)**2 <= 21 ** 2
      if (chunk.dress) chunk.dress.visible = quality.decor
    }
    for(const [index,fire] of this.flames.entries()){
      if(!fire.parent?.visible)continue
      const flicker=Math.sin(time*8+index*2.31)*.12+Math.sin(time*14+index)*.055
      fire.scale.set(1-flicker*.5,1+flicker,1-flicker*.5)
      fire.rotation.z=Math.sin(time*4.4+index*1.37)*.18
    }
    for (const [id, object] of this.props) object.visible = !sim.broken.has(id)
    for (const { entity, mesh, lamp, spikes } of this.mechanisms) {
      if(!mesh.parent?.visible)continue
      const open = sim.open.has(entity.id)
      if (entity.kind === 'door' || entity.kind === 'key' || entity.kind === 'secretWall') mesh.visible = !open
      if (entity.kind === 'chest') mesh.getObjectByName('lid')!.rotation.x = open ? -.72 : 0
      if (lamp && spikes) {
        const hazard = HAZARDS[entity.hazard ?? 'spikes']
        const phase = sim.tick % hazard.period
        lamp.color.setHex(open ? 0x3e5748 : phase >= hazard.warn ? hazard.color : 0x69413b)
        spikes.visible = !open && phase >= hazard.strike && phase < hazard.strike + hazard.duration
      }
    }
    return this.lights.update(this.sources, camera, quality.lights, time, dt, 91)
  }
}
