import type { Region } from '../characters/body.js'
import { clipSegment } from '../world/collision.js'
import type { Solid, Vec3 } from '../world/lab.js'

const volumes:readonly (Solid & {region:Region})[] = [
  {region:'head',x:0,z:.015,width:.28,depth:.28,bottom:1.51,height:1.86},
  {region:'torso',x:0,z:0,width:.46,depth:.35,bottom:.82,height:1.53},
  {region:'rightArm',x:-.31,z:.015,width:.18,depth:.27,bottom:.83,height:1.47},
  {region:'leftArm',x:.31,z:.015,width:.18,depth:.27,bottom:.83,height:1.47},
  {region:'rightLeg',x:-.125,z:0,width:.23,depth:.28,bottom:0,height:.83},
  {region:'leftLeg',x:.125,z:0,width:.23,depth:.28,bottom:0,height:.83}
]
export function traceRegions(from:Vec3,to:Vec3,actor:Vec3&{yaw:number},radius:number){
  const sin=Math.sin(actor.yaw),cos=Math.cos(actor.yaw)
  const local=(point:Vec3)=>{
    const x=point.x-actor.x,z=point.z-actor.z
    return {x:x*cos-z*sin,y:point.y-actor.y,z:x*sin+z*cos}
  }
  const a=local(from),b=local(to)
  let time=1,region:Region|undefined
  for(const volume of volumes){
    const hit=clipSegment(a,b,[volume],radius)
    if(hit<time){time=hit;region=volume.region}
  }
  return {time,region}
}
