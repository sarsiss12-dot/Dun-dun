import type { Shot } from '../rpg/class-abilities.js'
import type { Status } from './status.js'
import type { Vec3 } from '../world/lab.js'

export interface Projectile extends Vec3 {
  id:number; owner:string; human:boolean; shot:Shot; vx:number; vy:number; vz:number; ttl:number; damage:number; posture:number
  effect?:Status; duration?:number; power?:number
  extraEffect?:Status; extraDuration?:number; extraPower?:number
}
export const PROJECTILE_LIMIT=48
export const PROJECTILE_DATA:Record<Shot,{speed:number; gravity:number; radius:number}> = {
  spark:{speed:21,gravity:0,radius:.10},
  fire:{speed:16,gravity:0,radius:.12},
  ice:{speed:24,gravity:0,radius:.086},
  soul:{speed:17,gravity:0,radius:.12},
  arrow:{speed:29,gravity:5,radius:.06},
  bolt:{speed:39,gravity:3,radius:.055},
  snare:{speed:1,gravity:0,radius:.55}
}
export const lightProjectile=(p:Projectile)=>({id:p.id,x:p.x,y:p.y,z:p.z,vx:p.vx,vy:p.vy,vz:p.vz,shot:p.shot})
export type ProjectileView=ReturnType<typeof lightProjectile>
