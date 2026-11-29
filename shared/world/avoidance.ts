import { clipSegment } from './collision.js'
import type { Solid, Vec2, Vec3 } from './lab.js'

/** Short, budgeted obstacle steering between doors supplied by the dungeon graph. */
export function detour(from:Vec3,goal:Vec2,solids:readonly Solid[]):Vec2 {
  const deltaX=goal.x-from.x,deltaZ=goal.z-from.z,gap=Math.hypot(deltaX,deltaZ)
  if(gap<.39) return goal
  const y=from.y+.64
  const origin={x:from.x,y,z:from.z}
  const scale=Math.min(1,3.4/gap)
  const probe={x:from.x+deltaX*scale,y,z:from.z+deltaZ*scale}
  let closest:Solid|undefined, t=1
  const minX=Math.min(origin.x,probe.x)-.35, maxX=Math.max(origin.x,probe.x)+.35
  const minZ=Math.min(origin.z,probe.z)-.35, maxZ=Math.max(origin.z,probe.z)+.35
  for(const solid of solids) {
    if(solid.height+.35<y||(solid.bottom??0)-.35>y||
      solid.x+solid.width/2<minX||solid.x-solid.width/2>maxX||solid.z+solid.depth/2<minZ||solid.z-solid.depth/2>maxZ) continue
    const hit=clipSegment(origin,probe,[solid],.35)
    if(hit<t){closest=solid;t=hit}
  }
  if(!closest) return goal
  let best=Infinity, result=goal
  const width=closest.width/2+.49,depth=closest.depth/2+.49
  for(const sideX of [-1,1]) for(const sideZ of [-1,1]){
    const candidate={x:closest.x+sideX*width,y,z:closest.z+sideZ*depth}
    const score=Math.hypot(candidate.x-goal.x,candidate.z-goal.z)+Math.hypot(candidate.x-from.x,candidate.z-from.z)*.55
    if(score>=best||clipSegment(origin,candidate,solids,.33)<1)continue
    best=score;result=candidate
  }
  return result
}
