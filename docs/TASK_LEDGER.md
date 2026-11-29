# Görev defteri

Durumlar **Doğrulandı** (uygulandı ve otomasyonla doğrulandı), **Saha bekliyor**, **Kısmi**, **Planlandı**, **Bloke** veya **Regresyon**. Önceki aşama kimlikleri ve saha gözlemleri korunur. Alpha.6 çalışma kanıtı [sürüm raporunda](../reports/ALPHA6-SUMMARY.md). Alpha.5 geçmişi [önceki raporda](../reports/ALPHA5-SUMMARY.md). Kod bağlantısındaki **Alpha.5** geliştirme checkpoint’i `14347c1` commit’ini, **Alpha.4** doğrulanmış taban `517a297` commit’ini belirtir.

| Kalıcı ID | İlk faz | Durum | Kod | Kanıt | Açık iş | Cihaz | Sonraki işlem |
| --- | --- | --- | --- | --- | --- | --- | --- |
| COM-001 | P2 | Doğrulandı | Alpha.4 | savaş yönü, kilit, sweep unit | Telefon dokunmatik niyeti | Evet | FPS/TPS saha karşılaştırması |
| ANIM-001 | P2 | Doğrulandı | Alpha.4 | gait ve adım uzunluğu unit | Isınma altında ayak kayması | Evet | Uzun rota üzerinde kayıt al |
| UX-001 | P2 | Doğrulandı | Alpha.4 | Chromium mobil HUD | Çentik ve küçük ekranlar | Evet | 740×360 ve farklı oranlarda test |
| UX-002 | P2 | Doğrulandı | Alpha.4 | Chromium joystick/HUD persistence | Gerçek multitouch | Evet | Üç parmakla hareket/kamera/saldırı |
| CAM-001 | Alpha.3 | Doğrulandı | Alpha.4 | kamera ve ters geçiş testleri | Termal FPS | Evet | Fiziksel telefonda 100 geçiş |
| CAM-003 | Alpha.5 | Doğrulandı | `01055a1` | Üretim sefer HUD kutu testi ve sahne modelinin tekrar kullanımı | Daha dar telefon paneli | Evet | Fiziksel sahada mini harita ve hızlı çantayı birlikte kullan |
| CAM-002 | Alpha.3 | Saha bekliyor | `4c4b201` | hacim, fiziksel tavan ve kamera testi | Telefonda uzun merdiven ve kat geçişi | Evet | FPS/TPS ile aynı merdiveni ölç |
| PWA-001 | Alpha.3 | Doğrulandı | Alpha.4 | fullscreen, manifest, worker, eski protokol | Fiziksel Android izinleri | Evet | Kurulu PWA güncelleme ve geri dönüş |
| ART-001 | Alpha.4 | Doğrulandı | Alpha.4 | anatomik socket, FPS kanıtı | Yeni iki elli silahlar | Evet | Sol kalkan ve sağ silah farklı ekipmanla |
| ART-002 | Alpha.4 | Doğrulandı | Alpha.4 | idle grip unit | Yeni ranged ve sakatlanma pozları | Evet | Rig retarget |
| ART-003 | Alpha.4 | Doğrulandı | Alpha.4 | ışık kotası ve hysteresis | Telefon düşük profilde uzun koridor | Evet | Aynı yoldan art arda geç |
| UX-003 | Alpha.4 | Doğrulandı | Alpha.4 | 844×390 üst panel/screenshot | Yeni kısa eylem sırası | Evet | Çentik ve ölçüm paneli birlikte |
| NET-001 | Alpha.3 | Doğrulandı | `4c4b201` | protokol 5 ve delta, 4 WS | Gerçek dört WAN istemcisi | Evet | WAN ve mobil jitter matrisi |
| NET-002 | Alpha.4 | Doğrulandı | `11bbaa5` | gerçek Node restart, aynı gezgin ve roster | Üretim persistent reconnect | Evet | Depolama bulunan ortamda tekrar et |
| DB-001 | Alpha.5 | Doğrulandı | `11bbaa5` | SQL rollback ve kontrol noktası | Üretim depolaması | Hayır | Yetkili disk üzerinde yedekle/geri yükle |
| DB-002 | Alpha.5 | Bloke | `11bbaa5` | Free ve SQLite health kipi | Kalıcı üretim deposu erişimi ile PostgreSQL adaptörü | Hayır | Yetkili kalıcı depolamada hazırlık |
| DB-003 | Alpha.5 | Doğrulandı | `11bbaa5` | yerel reload ve gerçek SQLite restart | Sert kapanış sonrası son işlem penceresi | Hayır | Uzun süreli ekonomi ve restart test döngüsü |
| RPG-001 | Alpha.4 | Doğrulandı | Alpha.5 | üç slot, altı ırk, ayrı karakter/dünya | Online görünüm özelleştirme | Evet | Profil UI görsel düzenleme |
| RPG-002 | Alpha.5 | Doğrulandı | `11bbaa5` | aynı doğrulanmış gezgin, solo, ortak Abyss ve kayıtlı dünya | Fiziksel WAN ve production kalıcılığı | Evet | İki cihazdan kimlik ve gerçek koşu |
| RPG-003 | Alpha.5 | Doğrulandı | `11bbaa5` | istasyon, geçiş, SP ve tekrar öğrenme | Yetkili üretim deposu | Hayır | Sınıf 15/30 saha seferi |
| RPG-004 | P8 | Kısmi | `4c4b201` ve `5e77091` | 6 kök, 27 temel, 6 ırk aktifi | Uzmanlık, ileri dal, özel Ork engel etkisi ve esnek slot | Evet | İşlevsel uzmanlık paketleri |
| COM-002 | Alpha.5 | Saha bekliyor | `4c4b201` | fiziksel mermi, kesilme, yay/arbalet ve combo | Analog germe ve iki el IK | Evet | Mobil art arda atış ve FPS görüş |
| ECON-001 | P7 | Doğrulandı | `11bbaa5` | 6 kademe, benzersiz eşya, online stok ve depo | Miktar stack, affix, dengeleme | Evet | Ara derinlik denge ölçümü |
| ECON-002 | P7 | Doğrulandı | `11bbaa5` | iki onay, teklif sürümü, rezervasyon ve SQL rollback | Production depo ve gerçek WAN | Evet | Fiziksel cihazlarla onay/kesinti |
| ABYSS-001 | P6 | Doğrulandı | `11bbaa5` | 4 istemci, güvenli bölge, istasyon ve portal | NPC modelleri ve büyü öğretmenini ayırma | Evet | Kalıcı dağıtımda ortak merkez |
| WORLD-001 | Alpha.3 | Doğrulandı | Alpha.5 | 2.000 seed, 3 biyom, checksum | Gelişmiş biyom/kilitler | Evet | Graph generation version uyumu |
| WORLD-002 | Alpha.4 | Saha bekliyor | `4c4b201` | v4 kat, 27 basamak, alt salon tavanı, harita ve v3 uyum | Farklı kat tasarımları ve takım işaretleri | Evet | Katlar arası uzak co-op |
| AI-001 | Alpha.5 | Kısmi | `4c4b201` | kapı/oda graph, köşe seçme, gürültü ve takibi hatırlama | Tam navmesh, ortak taktikler ve AI saha süresi | Hayır | Geçitli engel ve savaş matrisi |
| WORLD-003 | Alpha.5 | Doğrulandı | Alpha.5 | tuzak kapatma, tanık canı | Irksal sezgi ve arayüz | Evet | Pasif keşif ve uzaktan kırma |
| ART-004 | Alpha.4 | Kısmi | `4c4b201` ve `5e77091` | deforme gövde/yaka, eklem testleri, ekipman görseli | Tam gövde tek skeleton ve retarget | Evet | Altı anatomide bağımsız rig pilotu |
| GORE-001 | P1 | Kısmi | `4c4b201` ve `5e77091` | 6 hacim, uzuv maskesi, checkpoint ve şifa | Ayrılan uzuv mesh’i ve alternatif animasyon | Evet | Gore seviyeleri ve çok oyunculu limb testi |
| AUD-001 | P1 | Saha bekliyor | `5e77091` | 5 miks seviyesi, 7 özgün cue ve IndexedDB | Uzun ses ve fiziksel Android testi | Evet | Web Audio kaynak sayacı ve ses dengeleme |
| PERF-001 | P1 | Saha bekliyor | `5e77091` | Node A/B ve Chromium SwiftShader | Aynı cihazlı Android FPS ve termal ölçüm | Evet | Fiziksel A/B matrisini tamamla |
| COM-003 | Alpha.6 | Saha bekliyor | `4c4b201` | geçerli isabette ustalık ve tamponlanmamış zincir | Tam silah kataloğu | Evet | Yeni silah türleri ile test |
| DB-004 | Alpha.6 | Planlandı | `5e77091` | SQLite korunur | PostgreSQL, paylaşılan lease ve operasyonel failover | Hayır | Yetkili test veritabanı ile adaptör |
| WORLD-004 | Alpha.6 | Planlandı | `5e77091` | Mezar Muhafızı korunur | Çürümenin Efendisi ve Lanetli Başrahip | Evet | Boss başına özgün model ve iki faz |
