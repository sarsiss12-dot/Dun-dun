# Mimari

| Katman | Sorumluluk |
| --- | --- |
| `shared/world` | Seed, sahne kimliği, mekânsal koordinatlar, katı hacimler, 60 Hz saat ve 3D segment sorgusu |
| `shared/combat`, `shared/characters` | Komutlar, stamina, eylemler, vuruş taraması, AI, bölge durumu, kırılma ve ganimet olayları |
| `shared/protocol` | Sürüm, giriş doğrulama, mesaj ve anlık görüntü sözleşmesi |
| `client/input`, `client/camera`, `client/animation` | Pointer/klavye örnekleme, FPS/TPS, göz hacmi ve hedef kilidi, eklem pozları |
| `client/rendering`, `client/assets` | Three.js, parametrik mesh, ışıklar, efektler, grafik profilleri, kaynak sahipliği |
| `client/ui`, `client/audio`, `client/persistence` | DOM ve yerelleştirme, özgün ses sentezi, yaşatılabilir IndexedDB tercihleri |
| `server/sessions`, `server/networking`, `server/simulation` | Oda ve bağlantı ömrü, Node/WebSocket aktarımı, paylaşılan simülasyonun zamanlanması |

Savaş ve hareket sonuçları dünya koordinatlarından ve tick’lerden türetilir. Renderer, önceki ve güncel konumları okur. Hit-stop sadece poz geçişini yavaşlatır. Sabit saat gecikmeyi kare başına en çok 200 ms telafi eder. Uzun askıya alma veya yazılım render tıkanıklığında yerel oyun saati duvar saatinin gerisinde kalabilir. Yapay zekâ aynı `Command` biçimini üretir. Otoriter co-op aynı Simulation sınıfında AI, savaş, dünya ve ganimeti işler. İstemci öngörüsü yalnız oyuncu hareketi ve eylem pozunu uygular.

Bu prototip için kinematik daire–AABB ve segment–AABB seçildi. Çarpışma modeli küçük, deterministik ve istemci/sunucu tarafından paylaşılabilir. Parçacıklar yerel yerçekimi, sekme ve uyuma kullanır. Çok katlı ortamlar geldiğinde yatay body çözümü, kapsül/zemin sorguları ve katmanlı collider indeksi ile değişecek. Ortak komut ve savaş olayları bu değişimden bağımsız kalmalı.

Kül Mahzeni’nin kararlı sahne kimliği vardır. Üretimde fizik verilerini `sceneId/chunkId/level` üzerinden bölerek yükle, komşu alan çatışmalarını dünya koordinatlarında çöz. Renderer sahne türüne göre yeni yapıcılar bağlayabilmeli. Kimlikler ve yeniden yüklenen nesne durumları dünya kaydıyla eşleşmeli. Yerel IndexedDB tercihlerinin kayıt migrasyonu karakter ve dünya alanlarına örnek sağlar. Karakter/dünya veritabanı ve chunk streaming planlanıyor.

Prosedürel rota aynı dünya tanımından fizik, oda chunk’ları ve üretim kimlikleri türetir. Dünya seed’i oda sunucusundan gelir. İstemci jeneratör sürümü ve checksum kontrol eder. Kül Mahzeni ve seed rota ayrı görünüm yaşam döngülerine sahiptir. PWA kabuğu, CanvasTexture ve IndexedDB tercihleri platform ve görüntüleme katmanında kalır.


## Alpha.4
Uygulandı. `shared/rpg` sınıf, ırk, eşya, istatistik ve ödül modelini sağlar. `RpgStore` IndexedDB transaction’ında karakter, dünya ve Run ID sonuçlarını birlikte yazıp önceki arşivi saklar. `shared/protocol/delta.ts` aynı Snapshot biçimini başlangıç ve yeniden eşitleme sonrasında alan bazlı yamalarla üretir. Dikey hareket sunucuda hesaplanır.
Kısmen uygulandı. Zemin sorgusu eğimli koridorları ve ayrı yükseklikleri destekler. Üst üste kat ve tam fiziksel merdiven planlandı. Online karakter deposu için arabirim ve RAM uygulaması var. Production kalıcı hesap deposu bekliyor.

## Alpha.5 çalışma yolları

**Uygulandı.** Simülasyon ve RNG, tercihlerden ayrı kontrol noktasına dönüştürülebilir. `shared/rpg` yerel kuralları içerir. `server/persistence` asenkron çağrılar, SQL worker ve HTTP oturum servisidir. Çevrimiçi oda yetkili simülasyonu, ortak güvenli Abyss ve 20 Hz delta ağı ayrı katmanlardır.

**Kısmen uygulandı veya planlandı.** Aktif çevrimiçi odalar RAM’dedir. Kalıcı dünya derinliği ve karakter ödülleri worker’a yazılır. Otoriter sefer kurtarma, depolama sağlanmış kurulumlarda dahi açık. Ayrıntı [kalıcı kayıt tasarımında](PERSISTENCE.md).

## Alpha.6 sınırları

`server/persistence` SQL worker ve expedition işlemlerini ayırır. Oda seferi ve eşyayı yönetir. Journal işlemleri 60 Hz adımların dışında kuyruğa alır. Hazır SQLite kipi tek süreçli gerçek kalıcı disk içindir. Yetkisiz veya geçici kipte istasyon ekonomisi açılmaz.

`shared/combat` fiziksel mermi, durum etkisi, hasar hacmi ve beceri uygulamasını kapsar. Bu katman FPS/TPS kamerasına veya Three.js’e bağlanmaz. V4 jeneratör varlıkları üç boyutlu odaya yerleştirir. Eski v3 kayıtlar checksum korunarak çalışır. İstemci 3D rig, kat haritası, Web Audio ve input sunumunu yönetir.

## Alpha.7 veri akışı

Fullscreen hedefi uygulama köküdür. Açık native dialog aynı DOM düğümüyle üst katmana yeniden alınır. Modal açıldığında tek input kapısı kontrolleri bırakır. Multiplayer simülasyonu arka planda sunucuda sürer. Menü 10 Hz, modal sırasında arka plan 4 Hz render edilir. Bu limitler 60 Hz kurallara uygulanmaz.

İstemci humanoid iskeleti pelvis → gövde → göğüs → boyun/baş ve köprücüklerden kollara bağlar. Bacaklar pelvisten gider. Gövde ve eklem köprüleri ortak Skeleton kullanır. Ekipman socket’leri kemiklere bağlı sert öğelerdir. Sunucu kemik açısı göndermez. Yalnızca otoriter saldırı işi, germe sayacı, pozisyon ve uzuv maskesi taşınır.

Sefer ekonomisi gözlemlenebilir hale gelmeden worker checkpoint cevabını bekleyen yayın bariyeri kullanır. Rutin simülasyon 60 Hz ve IO’dan bağımsız. Oyun bağlantısı protokol 6, dungeon 5. Yerel arşiv 2 ve SQLite şema 3 mevcut JSON kayıtlarına opsiyonel alanlarla genişler.

## Alpha.8 veri akışı

SQL kayıt, ekonomi ve journal işlemleri ortak transaction sözleşmesinden çağrılır. PostgreSQL veya SQLite worker aynı oyun kurallarını uygular. Bir süreçte tek oda otoritesi vardır. Summon bağlantısı aktör sahibini, görünümü ve ömrü taşır. Roster ve ödül kimliği sunucunun oyuncu kaydında kalır. Karmaşık oda içi rota araması mevcut kapı grafiği üzerine en çok iki sorgu/tick bütçesiyle eklenir. Jeneratör 6 eski 3/4/5 kontrol noktalarını okumaya devam eder. [Kayıt ve hata sınırları](PERSISTENCE.md)

## Alpha.9

UI ikonları, RPG kartları ve sınıf grafiği `client/ui` altında ortak veriyle çizilir. Envanter işlemleri eski store ve oda komutlarını kullanır. Viewport teması ve ceset ömrü istemcidedir. Protokol 7, jeneratör 6 ve depolama şemaları korunur. Eski joystick tercihi IndexedDB tercih şeması 5'e taşınır.

## Alpha.13

Multiplayer V2, `MultiplayerPanel` ile tarayıcı seçimini `Room` otoritesinden ayırır. `GuestTemplate` yalnız ad, ırk, kök ve görünüş alır. Yeni geçici gezgin ve kişisel depo oda ömrüyle sınırlı. `Room.character` doğrulanmış otoriteyi döndürür, görsel avatar sorgusu iki oda türünü destekler. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
