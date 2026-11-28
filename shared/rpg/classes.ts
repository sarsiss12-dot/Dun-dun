import type { RootKit } from '../characters/kit.js'

export const ROOTS = { farmer: 'Çiftçi', drifter: 'Serseri', student: 'Öğrenci' } satisfies Record<RootKit, string>
const branches = {
  farmer: [
    ['Savaşçı', ['Şövalye', 'Muhafız', 'Savaş Lordu'], ['Silah Ustası', 'Kılıç Ustası', 'Mızrak Ustası']],
    ['Barbar', ['Berserker', 'Kana Susamış', 'Yıkıcı'], ['Gladyatör', 'Arena Şampiyonu', 'Cellat']],
    ['Dövüşçü', ['Keşiş', 'Demir Yumruk', 'Ruh Yumruğu'], ['Kavgacı', 'Kemik Kıran', 'Savaş Keşişi']]
  ],
  drifter: [
    ['Haydut', ['Suikastçı', 'Gölge Bıçağı', 'Zehir Ustası'], ['Düellocu', 'Kılıç Dansçısı', 'Silahşör']],
    ['Okçu', ['Keskin Nişancı', 'Şahin Gözü', 'Ölüm Oku'], ['Savaş Okçusu', 'Arbalet Ustası', 'Ok Yağmuru']],
    ['Korucu', ['İz Sürücü', 'Tuzak Ustası', 'Gölge Avcısı'], ['Canavar Avcısı', 'Canavar Terbiyecisi', 'Yaban Muhafızı']]
  ],
  student: [
    ['Büyücü', ['Elementalist', 'Alev Ustası', 'Buz Efendisi'], ['Arkanist', 'Savaş Büyücüsü', 'Rün Ustası']],
    ['Ruhban', ['Paladin', 'Tapınak Şövalyesi', 'Engizisyoncu'], ['Rahip', 'Ruh Şifacısı', 'Işık Habercisi']],
    ['Okültist', ['Nekromant', 'Ölüm Lordu', 'Kemik Çağıran'], ['Lanetçi', 'Kan Büyücüsü', 'Uçurum Habercisi']]
  ]
} as const
export interface ClassNode { id: string; name: string; root: RootKit; parent?: string; level: 1 | 5 | 15 | 30 }
export const CLASSES: ClassNode[] = []
for (const root of Object.keys(ROOTS) as RootKit[]) {
  CLASSES.push({ id: root, name: ROOTS[root], root, level: 1 })
  branches[root].forEach(([name, ...specializations], i) => {
    const base = root + '-' + (i + 1)
    CLASSES.push({ id: base, name, root, level: 5, parent: root })
    specializations.forEach(([name, ...advances], j) => {
      const id = base + '-' + (j + 1)
      CLASSES.push({ id, name, root, level: 15, parent: base })
      advances.forEach((name, k) => CLASSES.push({ id: id + '-' + (k + 1), name, root, level: 30, parent: id }))
    })
  })
}
export function classNode(id: string) { return CLASSES.find(node => node.id === id) }
export function canAdvance(current: string, next: string, level: number) {
  const node = classNode(next)
  return Boolean(node && node.parent === current && level >= node.level)
}
