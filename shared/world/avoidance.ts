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

/** Bounded visibility graph for two or more obstacles. The first waypoint can use the existing door path. */
export function compoundDetour(from:Vec3,goal:Vec2,solids:readonly Solid[],supported:(point:Vec2)=>boolean):Vec2|undefined {
  const gap=Math.hypot(goal.x-from.x,goal.z-from.z)
  if(gap<.4)return
  const y=from.y+.64, scale=Math.min(1,6.2/gap)
  const origin={x:from.x,y,z:from.z}, end={x:origin.x+(goal.x-origin.x)*scale,y,z:origin.z+(goal.z-origin.z)*scale}
  const near=solids.filter(solid=>solid.height+.35>=y&&(solid.bottom??0)-.35<=y&&
    Math.abs(solid.x-origin.x)<7+solid.width/2&&Math.abs(solid.z-origin.z)<7+solid.depth/2)
  const blockers=near.filter(solid=>clipSegment(origin,end,[solid],.36)<1||
    Math.abs(solid.x-end.x)<2+solid.width/2&&Math.abs(solid.z-end.z)<2+solid.depth/2).slice(0,8)
  const candidates=[origin,end]
  for(const solid of blockers)for(const x of [-1,1])for(const z of [-1,1]){
    const p={x:solid.x+x*(solid.width/2+.48),y,z:solid.z+z*(solid.depth/2+.48)}
    if(supported(p)&&clipSegment(p,p,near,.33)===1)candidates.push(p)
  }
  const distance=Array(candidates.length).fill(Infinity) as number[]
  const first=Array(candidates.length).fill(-1) as number[]
  const visited=new Uint8Array(candidates.length)
  distance[0]=0
  for(let iteration=0;iteration<candidates.length;iteration++){
    let index=-1, score=Infinity
    for(let i=0;i<candidates.length;i++)if(!visited[i]&&distance[i]<score){score=distance[i];index=i}
    if(index<0)break
    if(index===1)return candidates[first[index]]
    visited[index]=1
    for(let i=1;i<candidates.length;i++){
      if(visited[i])continue
      const a=candidates[index], b=candidates[i]
      const cost=score+Math.hypot(a.x-b.x,a.z-b.z)
      if(cost>=distance[i]||clipSegment(a,b,near,.34)!==1||
        !supported({x:(a.x+b.x)*.5,z:(a.z+b.z)*.5}))continue
      distance[i]=cost
      first[i]=index===0?i:first[index]
    }
  }
}
