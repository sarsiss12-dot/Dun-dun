import { clipSegment } from './collision.js'
import type { Dungeon } from './dungeon.js'
import type { Solid, Vec2 } from './lab.js'
import type { Race } from '../rpg/races.js'

export function explorationHint(
  dungeon: Dungeon | undefined,
  point: Vec2 & { y:number },
  open: ReadonlySet<number>,
  walls: readonly Solid[],
  race: Race | undefined,
  tracker: boolean,
) {
  if(!dungeon || (!tracker && race!=='elf' && race!=='dwarf' && race!=='orc'))return ''
  for (const entity of dungeon.entities) {
    if(open.has(entity.id)||Math.abs((entity.y??0)-point.y)>.74)continue
    const range=Math.hypot(point.x-entity.x,point.z-entity.z)
    const trap=entity.kind==='trap'&&(race==='elf'||tracker)&&range<3.8
    const secret=entity.kind==='secretWall'&&(race==='dwarf'||race==='elf')&&range<(race==='dwarf'?4.5:2.5)
    const locked=entity.kind==='door'&&entity.lock!==undefined&&race==='orc'&&range<2.4
    if(!trap&&!secret&&!locked)continue
    const target={x:entity.x,y:(entity.y??0)+1,z:entity.z}
    if(clipSegment({...point,y:point.y+1},target,walls.filter(solid=>solid!==entity.solid),0)<1)continue
    if(locked)return 'Kaba Kuvvet · Kilitli kapı zorlanabilir.'
    if(secret)return race==='dwarf'?'Taşın Hafızası · Duvar zayıf.':'Keskin Duyular · Gizli bir geçit yakın.'
    return tracker?'Avcı Sezgisi · Gizli düzenek yakın.':'Keskin Duyular · Bir tuzak yakın.'
  }
  return ''
}
