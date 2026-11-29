export const STATUS=['burn','poison','slow','weak','guard','rage','veil','mark','bleed'] as const
export type Status=typeof STATUS[number]
export interface Effect { until:number; source:string; power:number }
export type Effects=Partial<Record<Status,Effect>>
export interface EffectOwner { effects?:Effects }
export function applyStatus(actor:EffectOwner,key:Status,source:string,tick:number,duration:number,power:number){
  const effects=actor.effects??={}
  const prior=(effects[key]?.until??0)>tick ? effects[key] : undefined
  effects[key]={until:Math.max(tick+duration,prior?.until??0),source:prior&&prior.power>power?prior.source:source,power:Math.max(power,prior?.power??0)}
}
export const strength=(actor:EffectOwner,key:Status,tick:number) =>
  (actor.effects?.[key]?.until??0)>tick ? actor.effects![key]!.power : 0
