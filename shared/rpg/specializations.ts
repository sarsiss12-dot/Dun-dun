import type { Ability } from './class-abilities.js'

export type MasteryGift = 'bulwark'|'technique'|'fury'|'finish'|'meditate'|'impact'|'ambush'|'parry'|'precision'|
  'mobile-shot'|'mechanisms'|'slayer'|'elements'|'runes'|'sanctuary'|'mercy'|'spirits'|'hexes'
type Specialization = {
  branch: string
  gift: MasteryGift
  title: string
  text: string
  active: Omit<Ability,'branch'|'slot'>
}

export const SPECIALIZATIONS: readonly Specialization[] = [
  {branch:'farmer-1-1',gift:'bulwark',title:'Siper Yemini',text:'Kalkanla duruş hasarının daha büyük bir kısmını karşıla.',
    active:{id:'hold-the-line',title:'Safı Koru',description:'Yakındaki müttefikleri kalkanıyla korumaya alır.',kind:'protect',windup:17,cooldown:520,stamina:25,reach:4,shield:true,duration:220,power:.31}},
  {branch:'farmer-1-2',gift:'technique',title:'Çelik Disiplini',text:'Silah ustalığı gerçek isabetlerle daha hızlı gelişir.',
    active:{id:'hilt-break',title:'Kabza Kırışı',description:'Karşı saldırı penceresinde rakibin savunmasını ve dengesini kırar.',kind:'strike',windup:7,cooldown:205,stamina:21,reach:1.6,damage:26,posture:53,counter:true,effect:'weak',duration:155,power:.20}},
  {branch:'farmer-2-1',gift:'fury',title:'Acının Öfkesi',text:'Can yarının altındayken alınan yaralar saldırı öfkesini artırır.',
    active:{id:'blood-roar',title:'Yara Narası',description:'Süreli öfke kazanır. Daha uzun bir toparlanması vardır.',kind:'self',windup:23,cooldown:470,stamina:25,reach:0,effect:'rage',duration:285,power:.34}},
  {branch:'farmer-2-2',gift:'finish',title:'Açığı Oku',text:'Duruşu kırılmış rakibe vuruşlar daha etkilidir.',
    active:{id:'arena-feint',title:'Arena Aldatmacası',description:'Yakındaki rakipleri keskin bir savuruşla sendeletir.',kind:'strike',windup:14,cooldown:290,stamina:27,reach:1.94,damage:21,posture:53,area:true}},
  {branch:'farmer-3-1',gift:'meditate',title:'Derin Soluk',text:'Hareketsiz beklerken dayanıklılık daha hızlı yenilenir.',
    active:{id:'centering-breath',title:'Merkezlenme',description:'Hareketsiz kısa bir hazırlıktan sonra dayanıklılık toplar.',kind:'self',windup:32,cooldown:390,reach:0,restoreStamina:42}},
  {branch:'farmer-3-2',gift:'impact',title:'Sert Temas',text:'Yakın mesafe vuruşlarının duruş basıncı artar.',
    active:{id:'pinning-kick',title:'Sabitleyen Tekme',description:'Kısa menzilde yüksek duruş hasarı ve kuvvetli yavaşlatma.',kind:'strike',windup:16,cooldown:248,stamina:18,reach:1.22,damage:14,posture:52,effect:'slow',duration:145,power:.53}},
  {branch:'drifter-1-1',gift:'ambush',title:'Sessiz Bekleyiş',text:'Hareketsizken fark edilmek zorlaşır.',
    active:{id:'sever-artery',title:'Damar Kes',description:'Yakın rakibe kanama bırakan kısa saldırı.',kind:'strike',windup:9,cooldown:220,stamina:17,reach:1.4,damage:16,posture:8,effect:'bleed',duration:260,power:5}},
  {branch:'drifter-1-2',gift:'parry',title:'İnce Zamanlama',text:'Başarılı parry sonrasında karşı saldırı hazırlamak için daha uzun süre vardır.',
    active:{id:'duel-measure',title:'Düello Mesafesi',description:'Parry veya blok penceresinde rakibe kısa saplama.',kind:'strike',windup:6,cooldown:130,stamina:16,reach:1.72,damage:33,posture:19,counter:true}},
  {branch:'drifter-2-1',gift:'precision',title:'Sabit Nişan',text:'Hareketsizken ok ve arbalet oku daha etkili isabet eder.',
    active:{id:'needle-shot',title:'İğne Atışı',description:'Uzun hazırlıklı tek ok, zayıf noktaya yüksek duruş hasarı verir.',kind:'shot',windup:46,cooldown:265,stamina:31,reach:24,damage:43,posture:37,shot:'arrow'}},
  {branch:'drifter-2-2',gift:'mobile-shot',title:'Seyyar Atış',text:'Yay germe ve arbalet doldurma süresi kısalır.',
    active:{id:'running-shot',title:'Atılgan Atış',description:'Kısa hazırlıklı fiziksel ok. Rakibin hareketini bozar.',kind:'shot',windup:11,cooldown:145,stamina:18,reach:14,damage:20,posture:13,shot:'arrow',effect:'slow',duration:110,power:.29}},
  {branch:'drifter-3-1',gift:'mechanisms',title:'Mekanizma İzleri',text:'Tuzaklar daha uzaktan elle etkisizleştirilebilir.',
    active:{id:'hunting-line',title:'Av Hattı',description:'Uzun süre bekleyen kapan. Yaklaşan rakibin hareketini yavaşlatır.',kind:'snare',windup:32,cooldown:440,stamina:24,reach:2,damage:17,shot:'snare',effect:'slow',duration:260,power:.57}},
  {branch:'drifter-3-2',gift:'slayer',title:'Yarayı Bul',text:'Yaralı yaratıklara ek fiziksel hasar verir.',
    active:{id:'expose-guard',title:'Açık Nokta',description:'Görüşteki hedefi takımın vuruşlarına karşı işaretler.',kind:'mark',windup:20,cooldown:390,stamina:20,reach:11,effect:'mark',duration:415,power:.29}},
  {branch:'student-1-1',gift:'elements',title:'Element Bilgisi',text:'Yanma ve yavaşlatma daha uzun sürer.',
    active:{id:'ember-spear',title:'Kor Mızrağı',description:'Daha uzun süren yanma bırakan ağır ateş mermisi.',kind:'shot',windup:33,cooldown:340,mana:26,reach:18,damage:33,posture:22,shot:'fire',effect:'burn',duration:260,power:6}},
  {branch:'student-1-2',gift:'runes',title:'Rün Belleği',text:'Öğrenilmiş aktiflerin mana maliyeti düşer.',
    active:{id:'rime-rune',title:'Kırağı Rünü',description:'Yerde duran rün, yaklaşan rakibi buzla yavaşlatır.',kind:'snare',windup:27,cooldown:450,mana:20,reach:2,damage:19,shot:'snare',effect:'slow',duration:270,power:.61}},
  {branch:'student-2-1',gift:'sanctuary',title:'Kutsal Siper',text:'Takım için uygulanan korumanın süresi uzar.',
    active:{id:'blessed-edge',title:'Takdisli Kenar',description:'Yakın savuruş hedefin fiziksel vuruşlarını zayıflatır.',kind:'strike',windup:19,cooldown:270,mana:12,stamina:16,reach:1.98,damage:26,posture:31,effect:'weak',duration:190,power:.26}},
  {branch:'student-2-2',gift:'mercy',title:'Son Merhamet',text:'Canı çok düşük takım arkadaşları daha fazla şifa alır.',
    active:{id:'choir-mend',title:'Şifa İlahisi',description:'Görüşteki yakın takımın tamamını iyileştirir.',kind:'heal',windup:37,cooldown:550,mana:32,reach:5.5,power:23,area:true}},
  {branch:'student-3-1',gift:'spirits',title:'Ruh Biriktir',text:'Yenilen iskeletlerden ek ruh kazanır.',
    active:{id:'bone-sigil',title:'Kemik Mührü',description:'Bir ruh karşılığında yerde oyalayıcı, geçici bir mühür bırakır.',kind:'snare',windup:30,cooldown:390,mana:19,reach:2,souls:1,shot:'snare',damage:25,effect:'weak',duration:250,power:.35}},
  {branch:'student-3-2',gift:'hexes',title:'Kalıcı Lanet',text:'Uyguladığın zayıflatma etkileri daha uzun sürer.',
    active:{id:'blood-hex',title:'Kan Mührü',description:'Canından vererek görüşteki düşmanların saldırı gücünü azaltır.',kind:'mark',windup:27,cooldown:510,mana:15,health:12,reach:9,effect:'weak',duration:410,power:.35,area:true}},
]
export const GIFT_BY_ID = new Map(SPECIALIZATIONS.map(entry=>[entry.gift,entry]))
