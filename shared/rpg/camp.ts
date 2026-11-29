export const CAMP_POINTS = [
  { id:'portal', label:'Mahzen portalı', x:0, z:-9.9 },
  { id:'stash', label:'Ortak depo', x:-2.65, z:4.2 },
  { id:'training', label:'Eğitim ve SP', x:2.65, z:4.2 },
  { id:'merchant', label:'Tüccar tezgâhı', x:-5.1, z:-.7 },
  { id:'teacher', label:'Büyü öğretmeni', x:5.2, z:5.5 },
  { id:'smith', label:'Demirci tezgâhı', x:5.1, z:-.7 }
] as const
export type CampPoint = typeof CAMP_POINTS[number]
