# Görev defteri

Durumlar **Doğrulandı** (uygulandı ve otomasyonla doğrulandı), **Saha bekliyor**, **Kısmi**, **Planlandı**, **Bloke** veya **Regresyon**. Önceki aşama kimlikleri ve saha gözlemleri korunur. Alpha.7 ayrıntıları [sürüm raporunda](../reports/ALPHA7-SUMMARY.md). Alpha.6 çalışma kanıtı [sürüm raporunda](../reports/ALPHA6-SUMMARY.md). Alpha.5 geçmişi [önceki raporda](../reports/ALPHA5-SUMMARY.md). Kod bağlantısındaki **Alpha.5** geliştirme checkpoint’i `14347c1` commit’ini, **Alpha.4** doğrulanmış taban `517a297` commit’ini belirtir.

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
| NET-001 | Alpha.3 | Doğrulandı | 472ac77 | protokol 6, 32+ bit delta, dört WS | Gerçek dört WAN istemcisi | Evet | WAN ve mobil jitter matrisi |
| NET-002 | Alpha.4 | Doğrulandı | 472ac77 | SIGKILL/SIGTERM ve aynı roster | Üretim persistent reconnect | Evet | Kalıcı ortamda uzun ekonomi seferi |
| DB-001 | Alpha.5 | Doğrulandı | `11bbaa5` | SQL rollback ve kontrol noktası | Üretim depolaması | Hayır | Yetkili disk üzerinde yedekle/geri yükle |
| DB-002 | Alpha.5 | Bloke | 472ac77 | Free ve SQLite health kipleri | Yetkili kalıcı production depolama | Hayır | Uygun yetkili depoda doğrula |
| DB-003 | Alpha.5 | Doğrulandı | 472ac77 | Kabul edilmiş eşya ve mühimmat sonrası gerçek SIGKILL | Bütün ödeme türlerinde crash matrisi | Hayır | İşlem türü başına hata enjeksiyonu |
| RPG-001 | Alpha.4 | Doğrulandı | Alpha.5 | üç slot, altı ırk, ayrı karakter/dünya | Online görünüm özelleştirme | Evet | Profil UI görsel düzenleme |
| RPG-002 | Alpha.5 | Doğrulandı | `11bbaa5` | aynı doğrulanmış gezgin, solo, ortak Abyss ve kayıtlı dünya | Fiziksel WAN ve production kalıcılığı | Evet | İki cihazdan kimlik ve gerçek koşu |
| RPG-003 | Alpha.5 | Doğrulandı | 472ac77 | Abyss öğrenim, rütbe, serbest aktif yuva | Üretim deposu üzerindeki seviye 30 seferi | Hayır | Kalıcı dağıtım testi |
| RPG-004 | P8 | Kısmi | b9cfc9a | 18 uzmanlık, altı ileri dal, Ork kapısı ve ırksal ipucu | 30 ileri dal, çağırma, altı ırk tam matris | Evet | Uzmanlık ve ileri dal savaş seferi |
| COM-002 | Alpha.5 | Saha bekliyor | 472ac77 | Analog germe, fiziksel mermi, iki el hedefi | Silah konumu ve ırk bazlı clipping | Evet | Yay/arbaleti FPS/TPS ve uzun WAN’da ölç |
| ECON-001 | P7 | Doğrulandı | b9cfc9a | Miktar, 25/20 mühimmat, affix ve birim sınır | İlk 5–10 derinlik dengelemesi ve kalan yerel miktar UI | Evet | Ekonomi ve affix denge koşusu |
| ECON-002 | P7 | Doğrulandı | b9cfc9a | İki onay, rollback, kısmi miktar takası | Production depo ve fiziksel WAN | Evet | Miktarlı takası kesinti altında her yönde ölç |
| ABYSS-001 | P6 | Doğrulandı | 472ac77 | Dört istemci, güvenli bölge, portal ve öğretmen | Tam öğretmen çevrimiçi UI saha matrisi | Evet | Ortak merkezde yetenek ve depo |
| WORLD-001 | Alpha.3 | Doğrulandı | Alpha.5 | 2.000 seed, 3 biyom, checksum | Gelişmiş biyom/kilitler | Evet | Graph generation version uyumu |
| WORLD-002 | Alpha.4 | Saha bekliyor | b9cfc9a | Üç üst oda ve iki kat harita göstergesi | Farklı kat şablonları ve 4 fiziksel cihaz | Evet | Merdiven ve boss dönüşü doğrula |
| AI-001 | Alpha.5 | Kısmi | b9cfc9a | Graph, engel, ağırlık/ses algısı, yaklaşma sırası | Geniş navmesh, ekip rolleri, ayrıntılı 3D yol testi | Hayır | Kat ve dar kapıdan uzun süreli takip |
| WORLD-003 | Alpha.5 | Doğrulandı | Alpha.5 | tuzak kapatma, tanık canı | Irksal sezgi ve arayüz | Evet | Pasif keşif ve uzaktan kırma |
| ART-004 | Alpha.4 | Kısmi | 472ac77 | Ortak Skeleton ve ağırlıklı gövde/eklem | Bütün yüzeylerin deformasyonu, ırk retarget sahası | Evet | Silah, omuz ve merdiven teması |
| GORE-001 | P1 | Kısmi | 472ac77 | Altı hacim, havuzlu parça, uzuv maskesi, parşömen | Alternatif kayıp uzuv gait ve cihaz testi | Evet | Her gore seviyesinde uzak eşle |
| AUD-001 | P1 | Saha bekliyor | 472ac77 | Üç özgün yeni ambiyans ve sentezli efekt | Müzik temaları ve mobil uzun ses ölçümü | Evet | Aktif node ve heap trendi |
| PERF-001 | P1 | Saha bekliyor | b9cfc9a | Çevrimiçi 1.200 tick ve düşük SwiftShader A/B | Aynı fiziksel Android ve termal ölçüm | Evet | Dört grafik profili ve uzun saha matrisi |
| COM-003 | Alpha.6 | Kısmi | b9cfc9a | Yeni silah profili ve ustalık anahtarları | Genişletilmiş benzersiz kombo setleri ve tam animasyon | Evet | Silah ailesi başına fiziksel oynanış |
| DB-004 | Alpha.6 | Planlandı | 472ac77 | SQLite korunur | PostgreSQL adaptörü ve dağıtık kiralar geliştirilmedi | Hayır | Yerel PostgreSQL kontrat testi |
| WORLD-004 | Alpha.6 | Kısmi | 472ac77 | İki özgün boss, model, saldırılar ve çıkış | Minion, hareketli faz ve ayrı boss dövüş kayıtları | Evet | Solo ve 4 kişilik faz dengesi |
| UX-004 | Alpha.7 | Saha bekliyor | b9cfc9a | 20 fullscreen döngüsü, native dialog ve RGB karşılaştırması | Android/PWA standalone ve tüm paneller | Evet | Fiziksel ayar/takas/envanter |
| UX-005 | Alpha.7 | Doğrulandı | b9cfc9a | 740/844/915, portre, kayıt ve altı ırk önizlemesi | Online oluşturucu V2 tasarımı | Evet | Çevrimiçi profilde palet |
| ART-005 | Alpha.7 | Saha bekliyor | b9cfc9a | Altı ırk ve cüce/elf önce-sonra | Irk anatomileri ve bütün ekipman clipping | Evet | Görüntü ve FPS/TPS saha karşılaştırması |
| ART-006 | Alpha.7 | Saha bekliyor | b9cfc9a | Yüz, saç, sakal ve başlık görselleri | Her saç ve sakal kadrajı, FPS clipping | Evet | Miğfer ve cüce örgü matrisi |
| ANIM-002 | Alpha.7 | Doğrulandı | b9cfc9a | Faz, biyolojik/iskelet idle unit ve Creator WebM | 40 aktör idle profili, gerçek NPC hareketi | Evet | Oyun içi canlı/iskelet video |
| ANIM-003 | Alpha.7 | Kısmi | b9cfc9a | Irk eğim ve stride görseli, tempo simülasyon testleri | Tam retarget ve eğimde her ırk | Evet | Merdiven/ayak ilerleme matrisi |
| NET-003 | Alpha.7 | Doğrulandı | b9cfc9a | 3 ayrı Chromium×2/WS×2 testinde katılım ve reconnect | Timeout kök nedenini CPU/GPU A/B ayırma | Hayır | Fiziksel profilde ağır yüke bak |
| COM-004 | Alpha.7 | Doğrulandı | b9cfc9a | Diriltme rezervasyonu, checkpoint ve koruma | Canlı dört oyuncuda kesinti/diriltme | Evet | Eşzamanlı şifa ve kopma |
| WORLD-005 | Alpha.7 | Doğrulandı | b9cfc9a | Altı biyom production ve v5 altı tuzak | Yeni biyom başına özgün graph ve ambiyans uzun testi | Evet | Katlı biyom ve çevre tehdidi |
