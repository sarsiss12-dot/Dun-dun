# DUN & DUN: ABYSS · Alpha.7

- Depo `sarsiss12-dot/Dun-dun`. Taban `codex/abyss-combat-economy0` ve `1c44084816ab4eb526efdc17cc9edba0a70d9125`.
- Geliştirme dalı `codex/abyss-class-art-mastery0`. [Taslak PR #7](https://github.com/sarsiss12-dot/Dun-dun/pull/7)
- Sürüm `0.1.0-alpha.7`, protokol 6, dungeon 5, yerel arşiv 2, SQLite şema 3.
- Görev dosyası `tasks/alpha7:prompts/ALPHA7.md`. 1–74 başlıklarının sırası ve son satırdaki `ALPHA7-END-74` doğrulandı. Git blob `3c38204865fd4fbc0cd2f287d5acfcfbc6d8c094`.

## Oynanabilir teslimat

Fullscreen altında ayarlar ve HUD editörü görünür. Üç panelli karakter oluşturucu, altı ırkın anatomisi, canlı önizleme, yerel nefes ve ortak kemik hiyerarşisi güncellendi. 18 uzmanlık ve altı ileri dalın aktif/pasif çiftleri, rütbeler ve Z/X yuvaları oynanabilir. Eski 66 sınıf düğümü korunuyor.

25/20 mühimmat yığını, sarf birimi sınırı, miktarlı alışveriş/depo/takas, deterministik nadirlik ve affix, yeni silahlar ve analog yay var. Otoriter uyarlanmış mermi, çift el grip, görsel kopan uzuv, rejenerasyon ve takım diriltme eklendi. Dungeon iki fiziksel katta üç üst oda, üç yeni biyom, beş düşman tipi ve iki yeni boss içerir. SQLite sert kapanışta doğrulanmış seferi kurtarır.

## Açık kapsam

Kalan 30 ileri dal, yaşayan müttefik çağırması, bütün gövde ve giysi yüzeylerinin kesintisiz skinning’i, ayrıntılı ekipman/ırk clipping matrisi, her yeni silah için benzersiz kombo seti, boss minion/konum değişimi, izleme ve ayrıntılı gizlilik geri bildirimi, 5–10 derinlik ekonomi simülasyonu ve yeni bağımsız müzik temaları açık. Yetkili production depolama ve PostgreSQL adaptörü kurulmadı. Fiziksel Android, standalone izin davranışı ve dört fiziksel cihazlı WAN ölçülmedi.

## 74 bölümlük kapsam kaydı

| Bölüm | Durum | Kanıt veya eksik |
| --- | --- | --- |
| 1–3 | Doğrulandı | Taban, görev dosyası, Alpha.6 build ve 87 unit. Eski oyun ve diğer servisler ayrı kaldı. |
| 4 | Saha bekliyor | Native top layer, RGB, input ve 20 döngü. Standalone ve tüm paneller açık. |
| 5 | Kısmi | Altı ırk önce/sonra. Yeni Creator kamera ve ışığı farklı. |
| 6 | Saha bekliyor | Altı ırkın ayrı oranları ve geometrisi. Clipping saha testi açık. |
| 7 | Kısmi | Ortak Skeleton ve ağırlıklı gövde/yaka/eklemler. Bazı yüzeyler sert. |
| 8–10 | Kısmi | Yüz hacmi, saç/sakal, miğfer ve eski kıyafetler. Tam varyant matrisi açık. |
| 11–14 | Kısmi | Altı profil, durum harmanı, mikro hareket, NPC ve LOD. 40 aktör idle saha ölçümü açık. |
| 15 | Saha bekliyor | Ayrı FPS nefes seçeneği. Fiziksel Android açık. |
| 16 | Kısmi | Adım mesafesi korunur. Irksal poz farkı var, tam retarget açık. |
| 17–21 | Kısmi | Yatay Creator, kadraj, altı ırk ve video. Çevrimiçi Creator V2 ve aynı ışık/kamera A/B açık. |
| 22 | Doğrulandı | Üç lobi denemesi başarılı. Kesin CPU/GPU darboğazı ayrıştırması açık. |
| 23 | Doğrulandı | SIGKILL ve SIGTERM gerçek süreçler. Her işlem kombinasyonu ayrıca ölçülmedi. |
| 24 | Bloke / planlandı | Yetkili production PostgreSQL doğrulanmadı. Adaptör geliştirmesi açık. |
| 25–26 | Doğrulandı | 66 sınıf ve 18 uzmanlık. 18 yeni aktifin etkisi otomasyonla sınandı. |
| 27 | Kısmi | Altı ileri dal oynanabilir. Kalan 30 dal açık. |
| 28–29 | Kısmi | Aktif rütbe 1–3 ve serbest yuva. Kök aktifi takılabilir. Kök rütbeleri ve ayrı mobil palet açık. |
| 30 | Kısmi | Altı aktife ek Ork kapısı. Tüm pasiflerin ayrı test kapsamı açık. |
| 31 | Doğrulandı | 25/20 stack, miktarlı SQL ve birim sınırı. Yerel UI miktar seçenekleri daha dar. |
| 32–33 | Kısmi | Yeni fiziksel aileler ve aksesuarlar. Tüm savaş animasyonları ve nadirlik görselleri açık. |
| 34–35 | Doğrulandı | Beş nadirlik, en çok üç kalıcı affix. Saha dengelemesi açık. |
| 36 | Kısmi | Çanta fiyatı ve sonuç politikası korunur. Uzun ekonomi simülasyonu açık. |
| 37–39 | Kısmi | Analog yay ve kiriş, iki el IK, otoriter arbalet yükleme. Ayrıntılı ırk ve yükleme pozları açık. |
| 40 | Kısmi | Yeni ustalık anahtarları, önceki kombo ve Kılıç Ustası modülü. Ailelere özel tam zincirler açık. |
| 41 | Kısmi | Alan, grup koruması, şifa, tuzak ve üçlü ateş. Yaşayan çağırma açık. |
| 42–45 | Kısmi | Kopan uzuv görseli, topallama, regen ve diriltme. Fiziksel co-op matrisi açık. |
| 46 | Saha bekliyor | Üç üst oda, merdiven ve harita işareti. |
| 47–49 | Kısmi | Oda, kapı, engel yönü ve ses/taktik kuralları. Uzun navigasyon ve UI geri bildirimi açık. |
| 50 | Kısmi | Beş yeni rol, ayrı geometri, saldırı ve ganimet. Ayrıntılı direnç ve animasyon matrisi açık. |
| 51–53 | Kısmi | İki yeni boss ve eski boss korunuyor. Minion, güvenli konum değişimi, uzun boss dengesi açık. |
| 54 | Kısmi | Üç yeni biyom, tuzak, dekor ve ambiyans. Her biyoma ayrı oda grafiği ve çevre şablonu açık. |
| 55–56 | Kısmi | Mesleki idle, ayrı öğretmen, yeni ambiyans/efektler. Yeni bağımsız müzik ve geniş NPC diyalogları açık. |
| 57–60 | Kısmi | Sunucu ve SwiftShader kıyasları. Fiziksel cihaz ve tam gölge/CPU/heap ayrımı açık. |
| 61–65 | Kısmi | Kamera, ırk, ekonomi ve 4.000 seed matrisleri; uygulanmamış senaryolar açık. |
| 66–67 | Kısmi | Protokol dayanıklılığı ve sahne aç/kapat. Fiziksel WAN, bütün yeni mekaniklerle uzun oturum, saatlik heap açık. |
| 68–71 | Kısmi | Görev defteri, belgeler, Render dalı ve gerçek ekran/video. Tüm istenen kanıtlar ayrı ayrı üretilmedi. |
| 72–74 | Doğrulandı | Sıralı checkpoint’ler, test ve raporlar, push ve Alpha.6 tabanlı taslak PR. |

## Raporlar ve kanıt

- [Fullscreen](ALPHA7-FULLSCREEN-FIX.md) · [Karakter sanatı](ALPHA7-CHARACTER-ART.md) · [Idle](ALPHA7-IDLE-ANIMATION.md) · [Creator](ALPHA7-CHARACTER-CREATION.md)
- [Sınıflar](ALPHA7-CLASS-MASTERY.md) · [Ekonomi](ALPHA7-ITEM-ECONOMY.md) · [Savaş](ALPHA7-COMBAT.md) · [Kalıcılık](ALPHA7-PERSISTENCE.md)
- [Multiplayer](ALPHA7-MULTIPLAYER.md) · [Dungeon/AI](ALPHA7-DUNGEON-AI.md) · [Boss](ALPHA7-BOSSES.md) · [Biyom](ALPHA7-BIOMES.md) · [Ses](ALPHA7-AUDIO.md) · [Performans](ALPHA7-PERFORMANCE.md)
- [Üretim ekranları](screenshots-alpha7/) · [Altı ırk ve canlı idle WebM](alpha7-creator-idle.webm) · [Görev defteri](../docs/TASK_LEDGER.md)

## Render

Mevcut Free Web Service için dal `codex/abyss-class-art-mastery0`, Node 22.22.0, Frankfurt. Build `npm ci && npm run build`. Start `npm start`. Health `/health`. `NPM_CONFIG_INCLUDE=dev`. Kalıcı altyapı olmadığında health `persistence=temporary` döndürür. Yerel HTTP ve HTTPS/WSS doğrulandı. Canlı Render dalı ya da servisi değiştirilmedi. Blueprint uzak belge erişimi 403 verdi, yerel Render CLI yoktu.

## Test özeti

Alpha.6 tabanı 87/87. Alpha.7 son kodu 126/126 başarılı, 0 başarısız. Typecheck ve production build geçti. Üretim Chromium testleri fullscreen, Creator, kamera/PWA, sefer/IndexedDB, model/mermi/uzuv ve 10 dungeon kurulum-kaldırma döngüsünde çalıştı. Altı biyom ayrıca kendi checksum ve kaynak örneğiyle üretildi. [Ham testler](alpha7-logs/) · [10 sahne](alpha7-dungeon-tests.json) · [Sefer ve ortak Abyss](alpha7-browser-expedition.json) · [Kamera/PWA](alpha7-camera-tests.json) · [HTTPS/WSS](alpha7-local-tls.json)

Canlı Render health isteği bu ortamdan 403 döndü. Çalışan yerel aday sürümünü, protokol 6 ve iki persistence kipini üretim HTTP ve WSS testleri doğruladı.

Kod checkpoint’leri `472ac77`, `b9cfc9a`, `baafc3b` ve `99374e5`. Tamamı taslak PR’nin geliştirme dalındadır.

Ara derleme dört protokol istemcisiyle 31 dakika 5 saniye çalıştı. Son kodla tekrar 3 dakika 54 saniye sürdü. Yüklü 40 düşmanlık A/B’de ortalama JSON Kül Mahzeni’nde 4,53 → 3,63 KiB, prosedürel sahnede 4,55 → 3,58 KiB. Düşük SwiftShader FPS modunda medyan 3,75 → 3,33 FPS ve p95 516,6 → 800 ms. Fiziksel cihazda ölçüm bekleniyor. [Ara koşu](alpha7-soak-progress.json) · [Son koşu](alpha7-soak-final.json) · [Performans](ALPHA7-PERFORMANCE.md) · [`npm start` health](alpha7-start-health.json)

Doğrulanmış profil, beş Abyss istasyonu ve iki taraflı takas üretim Chromium’unda tam ekranda geçti. [Profil ve istasyonlar](alpha7-profile-browser.json)
