export const WEAPON_MASTERY = ['sword','pitchfork','dagger','staff','bow','crossbow','unarmed','longsword','greatsword','axe','greataxe','mace','hammer','spear','warstaff','runestaff','longbow'] as const
export type MasteryKey = typeof WEAPON_MASTERY[number]
export type Mastery = Partial<Record<MasteryKey,number>>
export function masteryFrom(value:unknown):Mastery {
  const result:Mastery={}
  if(!value||typeof value!=='object'||Array.isArray(value)) return result
  const input=value as Record<string,unknown>
  for(const weapon of WEAPON_MASTERY) {
    const points=input[weapon]
    if(typeof points==='number'&&Number.isSafeInteger(points)&&points>=0&&points<=750) result[weapon]=points
  }
  return result
}
export const masteryRank=(points:number)=>Math.min(5,Math.floor(Math.sqrt(points/30)))
