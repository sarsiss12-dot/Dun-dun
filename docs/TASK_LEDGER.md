# Görev defteri

Durumlar **Doğrulandı** (uygulandı ve otomasyonla doğrulandı), **Saha bekliyor**, **Kısmi**, **Planlandı**, **Bloke** veya **Regresyon**. Önceki aşama kimlikleri ve saha gözlemleri korunur. Alpha.5 çalışma kanıtı [sürüm raporunda](../reports/ALPHA5-SUMMARY.md). Kod bağlantısındaki **Alpha.5** geliştirme checkpoint’i `14347c1` commit’ini, **Alpha.4** doğrulanmış taban `517a297` commit’ini belirtir.

| Kalıcı ID | İlk faz | Durum | Kod | Kanıt | Açık iş | Cihaz | Sonraki işlem |
| --- | --- | --- | --- | --- | --- | --- | --- |
| COM-001 | P2 | Doğrulandı | Alpha.4 | savaş yönü, kilit, sweep unit | Telefon dokunmatik niyeti | Evet | FPS/TPS saha karşılaştırması |
| ANIM-001 | P2 | Doğrulandı | Alpha.4 | gait ve adım uzunluğu unit | Isınma altında ayak kayması | Evet | Uzun rota üzerinde kayıt al |
| UX-001 | P2 | Doğrulandı | Alpha.4 | Chromium mobil HUD | Çentik ve küçük ekranlar | Evet | 740×360 ve farklı oranlarda test |
| UX-002 | P2 | Doğrulandı | Alpha.4 | Chromium joystick/HUD persistence | Gerçek multitouch | Evet | Üç parmakla hareket/kamera/saldırı |
| CAM-001 | Alpha.3 | Doğrulandı | Alpha.4 | kamera ve ters geçiş testleri | Termal FPS | Evet | Fiziksel telefonda 100 geçiş |
| CAM-003 | Alpha.5 | Doğrulandı | `01055a1` | Üretim sefer HUD kutu testi ve sahne modelinin tekrar kullanımı | Daha dar telefon paneli | Evet | Fiziksel sahada mini harita ve hızlı çantayı birlikte kullan |
| CAM-002 | Alpha.3 | Kısmi | Alpha.5 | kamera hacmi ve yeni basamak çarpışması | Üst üste kattaki tavan | Evet | Gerçek katlarla stress test |
| PWA-001 | Alpha.3 | Doğrulandı | Alpha.4 | fullscreen, manifest, worker, eski protokol | Fiziksel Android izinleri | Evet | Kurulu PWA güncelleme ve geri dönüş |
| ART-001 | Alpha.4 | Doğrulandı | Alpha.4 | anatomik socket, FPS kanıtı | Yeni iki elli silahlar | Evet | Sol kalkan ve sağ silah farklı ekipmanla |
| ART-002 | Alpha.4 | Doğrulandı | Alpha.4 | idle grip unit | Yeni ranged ve sakatlanma pozları | Evet | Rig retarget |
| ART-003 | Alpha.4 | Doğrulandı | Alpha.4 | ışık kotası ve hysteresis | Telefon düşük profilde uzun koridor | Evet | Aynı yoldan art arda geç |
| UX-003 | Alpha.4 | Doğrulandı | Alpha.4 | 844×390 üst panel/screenshot | Yeni kısa eylem sırası | Evet | Çentik ve ölçüm paneli birlikte |
| NET-001 | Alpha.3 | Doğrulandı | Alpha.5 | protokol 4, delta, resync, 4 WS | Dört fiziksel cihaz | Evet | WAN toplama ve jitter |
| NET-002 | Alpha.4 | Doğrulandı | `2fe2cc2` | cookie’ye bağlı reconnect ve tek denetçi | Süreç yeniden başlatma | Evet | Kalıcı sefer defteri |
| DB-001 | Alpha.5 | Doğrulandı | `2fe2cc2` | gerçek SQLite restart, rollback, eşzamanlı ödül | Üretim depolaması | Hayır | Var olan kalıcı sunucuda stage doğrulaması |
| DB-002 | Alpha.5 | Bloke | Alpha.5 | health ve Free YAML | Yetkili kalıcı Render depolaması | Hayır | Onaylı depolama yolu veya gerçek işlemsel adaptör |
| DB-003 | Alpha.5 | Kısmi | Alpha.5 | yerel sefer reload, tutarlı item/gold | Sunucu restart sonrası aktif sefer | Hayır | Run, roster, lock ve sonuç journaling |
| RPG-001 | Alpha.4 | Doğrulandı | Alpha.5 | üç slot, altı ırk, ayrı karakter/dünya | Online görünüm özelleştirme | Evet | Profil UI görsel düzenleme |
| RPG-002 | Alpha.5 | Doğrulandı | Alpha.5 | aynı karakterle solo/co-op ve dünya sahipliği | Fiziksel WAN, kalıcı ekipman | Evet | Karakter/World revision API |
| RPG-003 | Alpha.5 | Doğrulandı | `2fe2cc2` | dal, SP, seviye ve duplicate unit | Çevrimiçi eğitim | Hayır | Güvenli hub eğitim işlemi |
| RPG-004 | P8 | Kısmi | `2fe2cc2` | üç aktif/üç pasif, altı ırk başlangıç aktifi | Tam 12 ırksal pasif ve uzmanlıklar | Evet | Altyapıya kalıcı online öğrenimi bağla |
| COM-002 | Alpha.5 | Kısmi | `2fe2cc2` | mana, hazırlık, duvar testi | Fiziksel mermi, yay/arbalet | Evet | Otoriter mermi ve istemci efekti |
| ECON-001 | P7 | Doğrulandı | `2fe2cc2` | altı kademe, kapasite, tamir/satış ve yeniden alma | Kalıcı çevrimiçi işlemler | Evet | Item ownership tablosu ve işlem günlüğü |
| ECON-002 | P7 | Planlandı | Alpha.5 | model hedefi | İşlevsel iki taraflı takas | Evet | Rezervasyon, ikili onay, rollback |
| ABYSS-001 | P6 | Doğrulandı | Alpha.5 | 4 istemci, güvenli alan, portal, 3 rota | NPC modelleri, online istasyon hizmeti | Evet | Kalıcı envanter |
| WORLD-001 | Alpha.3 | Doğrulandı | Alpha.5 | 2.000 seed, 3 biyom, checksum | Gelişmiş biyom/kilitler | Evet | Graph generation version uyumu |
| WORLD-002 | Alpha.4 | Kısmi | Alpha.5 | fiziksel merdiven çık/iniş unit | Aynı XZ’de farklı kat, harita filtresi | Evet | Hacim tabanlı kat kimliği |
| AI-001 | Alpha.5 | Kısmi | Alpha.5 | son görülen hedef, kapı duyarlı graph | Oda içi engeller, işitme ve taktikler | Hayır | Yerel engel çizelgesi ve daha uzun test |
| WORLD-003 | Alpha.5 | Doğrulandı | Alpha.5 | tuzak kapatma, tanık canı | Irksal sezgi ve arayüz | Evet | Pasif keşif ve uzaktan kırma |
| ART-004 | Alpha.4 | Kısmi | Alpha.5 | ırk ve çanta görselleri, eklem deformasyonu | Tam gövde skinning | Evet | Omurga/omuz/kalça ağırlıkları |
| GORE-001 | P1 | Kısmi | Alpha.5 | semantik bölge, sargı, kan ayarı | Altı bölge isabet çözümü ve uzuv kaybı | Evet | Hit volume ve regenerasyon |
| AUD-001 | P1 | Kısmi | Alpha.5 | Web Audio sahne geçişi | Beste, ses katmanları ve uzun oturum | Evet | Ambiyans miksini telefonda ayarla |
| PERF-001 | P1 | Saha bekliyor | Alpha.5 | SwiftShader ve eş koşullu sunucu | Yeni fiziksel Android saha ölçümü | Evet | Aynı cihaz/seed/ayar ile A/B |
