import { VERSION } from '../../shared/configuration/version.js'

export const tr = {
  title: 'Dun & Dun', subtitle: 'Abyss', labor: 'Grafik Laboratuvarı', play: 'Oyuna Gir',
  characters: 'Karakterler', worlds: 'Dünyalar', multiplayer: 'Multiplayer', settings: 'Ayarlar', notes: 'Yapımcı Notları',
  stage: 'Geliştirme aşamasında', build: 'TEMEL SÜRÜMÜ · P0 / P1', vault: 'Kül Mahzeni', realm: 'ABYSS ARŞİVİ',
  menuDesc: 'Kül Mahzeni’ne in. Kılıcını sına, karanlıkta yolunu bul.',
  seed: 'SAHNE TOHUMU', version: VERSION, back: 'Ana menü', close: 'Kapat', restart: 'Yeniden başlat',
  health: 'Can', stamina: 'Stamina', gold: 'Altın', styleLabel: 'Sanat yönü', quality: 'Grafik profili',
  defeat: 'Mahzende düştün', victory: 'Mahzen sessizliğe büründü', victoryText: 'Kalan kapları kır ve ganimeti topla.',
  interact: 'E · Altını al', settingsDesc: 'Grafik ve kontrol değişiklikleri anında uygulanır.',
  notesText: 'Kül Mahzeni, üç sanat yönünü aynı geometri ve savaş kurallarıyla karşılaştıran oynanabilir prototiptir.',
  onlineText: 'Bağlantı odasında iki tarayıcıyla hareketi deneyebilirsin. Oda savaş ve kalıcı kayıt içermez.',
  controls: 'WASD Hareket · Fare Kamera · Sol tık Saldırı · F Ağır · Sağ tık Blok · R Parry · Space Dodge · Q Kilit · E Al',
  webgl: '3D sahne başlatılamadı. WebGL 2 destekleyen bir tarayıcıda donanım hızlandırmayı kontrol et.',
  perf: 'Performans', framerate: 'FPS', frame: 'Kare süresi', calls: 'Çizim çağrısı', tris: 'Üçgen', lights: 'Işıklar',
  particles: 'Parçacık', bodies: 'Fizik nesnesi', sim: 'Simülasyon', memory: 'JS heap',
  mouseCapture: 'Fareyi yakala', mouseRelease: 'Fareyi bırak', movement: 'Hareket',
  lock: 'Hedef kilidi', interaction: 'Etkileşim', parry: 'Parry', block: 'Blok', dodge: 'Dodge',
  heavy: 'Ağır saldırı', light: 'Hafif saldırı', roomCode: 'Oda kodu', joinRoom: 'Odaya katıl', defaultRoom: 'MAHZEN',
  connecting: 'Odaya bağlanılıyor…', connectionError: 'Bağlantı kurulamadı',
  connectionLost: 'Bağlantı kesildi. Ana menüden yeniden katıl.',
  room: 'Oda', players: 'oyuncu',
  networkErrors: { protocol: 'Sürüm uyuşmuyor', full: 'Oda dolu', room: 'Oda kodu geçersiz', capacity: 'Sunucu dolu' },
  options: {
    resolution: 'Render çözünürlüğü', fps: 'FPS sınırı', shadow: 'Gölge kalitesi', lights: 'Dinamik ışık',
    detail: 'Model detayı', decor: 'Çevre süsleri', particles: 'Parçacık bütçesi', blood: 'Kan miktarı',
    decals: 'Yüzey izi bütçesi', bloom: 'Bloom', fog: 'Sis', shake: 'Kamera sarsıntısı', sound: 'Ses',
    cameraDistance: 'Kamera mesafesi', sensitivity: 'Kamera hassasiyeti'
  },
  values: {
    off: 'Kapalı', on: 'Açık', base: 'Temel', detailed: 'Ayrıntılı', little: 'Az', dense: 'Yoğun',
    moderate: 'Orta', full: 'Tam', near: 'Yakın', normal: 'Normal', far: 'Uzak', slow: 'Yavaş', fast: 'Hızlı'
  },
  style: { A: 'Stylized Medieval', B: 'Painted Fantasy', C: 'Arcane Fantasy' },
  profile: { low: 'Düşük', medium: 'Orta', high: 'Yüksek', ultra: 'Ultra' }
} as const
