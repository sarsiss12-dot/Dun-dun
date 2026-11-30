# DUN & DUN: ABYSS · Alpha.8

- Depo `sarsiss12-dot/Dun-dun`. Taban `codex/abyss-class-art-mastery0` ve `78d92c9d0d9cb28ce9d7675e4b046c92298d049f`.
- Geliştirme dalı `codex/abyss-rpg-balance0`. Son işlevsel checkpoint `0b6aeada7433821f88155092c9b8f05608fa6a2d`. [Taslak PR #8](https://github.com/sarsiss12-dot/Dun-dun/pull/8)
- `0.1.0-alpha.8`, ağ 7, dungeon 6, yerel arşiv 2, SQLite şema 3 ve PostgreSQL şema 1.
- `tasks/alpha8:prompts/ALPHA8.md` baştan sona okundu. 1–33 sıralı başlıklar ve son satır `ALPHA8-END-33` doğrulandı. Blob `523665d6433b597a9bbcc7031d43c3170839e62a`. [Görev kaynağı](https://github.com/sarsiss12-dot/Dun-dun/blob/tasks/alpha8/prompts/ALPHA8.md)

## Oynanabilir değişiklikler

30 yeni ileri dal çiftiyle toplam 141 sınıf yeteneği ve altı ırk aktifi. Gerçek yoldaşlar, sınırlı düşman çağrısı, kök rütbeleri, katlanabilir palet, yeni silah aile takipleri ve alternatif yara duruşları. Çevrimiçi Creator aynı temel görünüm ve canlı kadrajı kullanıyor. Altı biyomun oda motifleri, Kızıl Uçurum geçidi ve fizik engelleri jeneratör 6’ya bağlı. Eski jeneratörler 3, 4 ve 5 aynı tanımları yeniden üretir.

SQLite ve gerçek yerel PostgreSQL 17.12’de ortak kalıcı ekonomi, rollback, işlem kimliği, aktif sefer kurtarma ve eşzamanlı alım çalışıyor. Yetkili production depolama, dağıtık web süreçleri ve fiziksel saha doğrulaması açık. [Kalıcılık](ALPHA8-PERSISTENCE.md) · [Ağ](ALPHA8-MULTIPLAYER.md) · [Denge](ALPHA8-ECONOMY-BALANCE.md)

## 33 bölümün durumu

| Bölüm | Durum | Sonuç veya kalan iş |
| ---: | --- | --- |
| 1 | Doğrulandı | Doğru depo, git tabanı, bağımsız geliştirme dalı ve blob. |
| 2 | Doğrulandı | Alpha.7’de 126/126, Node 22.22.0 derlemesi ve temel entegrasyon. 74 bölüm karşılaştırması aşağıda. |
| 3 | Korundu | Android yatay, PC ve çift kamera, Grimdark B, güven alanı ve dağıtım sınırları. |
| 4 | Doğrulandı | Alpha.7 raporu, kapsam ve önceki test kanıtları kontrol edildi. |
| 5 | Kısmi | 20 fullscreen döngüsü, üç boyut, yön, ayarlar, HUD ve online istasyonlar. Kurulu PWA ve kalan modal matrisi açık. |
| 6 | Kısmi | Karışık lobi, güvenli tanılama, faz süreleri. Render benzeri donanım ve GPU/CPU ayrımı açık. |
| 7 | Doğrulandı / bloke | PostgreSQL adaptörü gerçek 17.12 ile çalıştı. Yetkili production depo ve dağıtık süreçler açık. |
| 8 | Kısmi | SQL trigger rollback, iki worker, SIGKILL/SIGTERM, önceki checkpoint ve dört doğrulanmış oyunculu SQLite restore. Tüm ödeme sınıfları için birleşik crash matrisi açık. |
| 9 | Doğrulandı | 66 düğüm, 36 ileri dal, eski altı çift korundu. |
| 10 | Doğrulandı | 30 yeni aktif ve 30 tetik koşullu pasif. Denge saha testi açık. |
| 11 | Kısmi | Otoriter çağırma, sınır, sahiplik, dört WS ve restore. Bekletme komutu ve hatada üretim DB birleşimi açık. |
| 12 | Kısmi | Üç kök rütbesi, katlanan palet ve online bekleme. Tüm ırksal matrisi ve HUD yerleşim ayarı açık. |
| 13 | Kısmi | Esnek kol/bacak/kalça/bilek/ayak/kuyruk ortak Skeleton’a bağlı. Bütün kıyafet, IK ve ırk retarget matrisi açık. |
| 14 | Kısmi | Doğrulanmış Creator görünümü sunucuya kaydediyor. Mevcut karakteri düzenleme ve fiziksel cihaz matrisi açık. |
| 15 | Kısmi | 14 yakın dövüş ailesi için takip profili ve poz vurguları. Tüm menzilli animasyon ve her ırkta clipping açık. |
| 16 | Kısmi | Tek/çift bacak ve tekme pozu, uzuv restore ve diriltme korundu. Tam animasyon ve dört cihaz diriltme açık. |
| 17 | Kısmi | Yerel miktar, uyumlu dolu yığın ve tek alım. Nadirliği tüm ekipman geometrilerine ayırma açık. |
| 18 | Kısmi | 270 gerçek simülasyon karşılaşması. Baştan sona 1–10 sefer ekonomisi ve üst sınıf eğrisi açık. |
| 19 | Kısmi | Bütçeli bileşik engel rotası, yükseklik ve kapı denetimi. Uzun 3D rota ve dinamik tıkanma matrisi açık. |
| 20 | Kısmi | Kat/görüş ve var olan ses, yaralı ve tehdit takibi korunur. Yeni ayrıntılı şüphe/uyarı arayüzü ve grup taktikleri açık. |
| 21 | Kısmi | Çürüme minion’ı, Başrahip geri adımı ve tam canla başlayan 1/4 kişilik altı boss simülasyonu. Oyuncu dengesi ve tüm dirençler açık. |
| 22 | Kısmi | 8.000 v6 graph, altı motif ve açık köprü. Ek kat geçitleri ve çevre görevleri açık. |
| 23 | Kısmi | Altı özgün müzik motifi ve iki yeni efekt. NPC yeni diyalog ağı ve ses heap testi açık. |
| 24 | Kısmi | Alpha.7/8 eş koşullu 1.200 tick, 20 Hz, 1/2/4 oyuncu ve 10–80 düşman. Çoklu oda/harici DB ve en ağır tick kuyrukları açık. |
| 25 | Kısmi | 844×390 Chromium SwiftShader A/B. Android ve termal saha açık. |
| 26 | Doğrulandı / kısmi | Son işlevsel commit ile dört protokol istemcisi, 30:38, 24 sıfırlama ve 23 yeniden bağlantı. Dört doğrulanmış SQLite oyuncusuyla ayrı 6 dakikalık koşu ve sert süreç kurtarma. Fiziksel WAN ve uzun browser grubu açık. [Dayanıklılık raporu](ALPHA8-MULTIPLAYER.md) |
| 27 | Doğrulandı / kısmi | 222 birim testi, 60 yeni yetenek ve oyun kuralları. Tam ırk/silah saha matrisi açık. |
| 28 | Kısmi | Altı ırk, ekran, 10 sahne döngüsü, 8.000 seed ve rig testleri. Saatlik heap ve ses kaynakları açık. |
| 29 | Doğrulandı | Eski görev kimliklerinin tamamı korunup yeni durumlar yazıldı. [Görev defteri](../docs/TASK_LEDGER.md) |
| 30 | Doğrulandı | P0 SQL ve güvenlik checkpoint’i, P1 RPG ve dünya, ardından savaş ve test kanıtı. |
| 31 | Doğrulandı / bloke | Yerel HTTP/HTTPS/WSS, Free şablonu. Canlı Render ve kalıcı production ortamı bu teslimatın dışında. |
| 32 | Kısmi | Bölüm raporları, ham ölçümler, saha adımları ve gerçek ekran/video. Tam görsel saha matrisi açık. |
| 33 | Doğrulandı | Geliştirme dalına push, Alpha.7 tabanlı taslak PR ve sürüm doğrulaması. |

## Alpha.7’nin açık kapsamıyla eşleme

Alpha.7 görev dosyasındaki 1–74 başlıkları ve son `ALPHA7-END-74` işareti doğrulandı. Blob `3c38204865fd4fbc0cd2f287d5acfcfbc6d8c094`. [Alpha.7 görev kaynağı](https://github.com/sarsiss12-dot/Dun-dun/blob/tasks/alpha7/prompts/ALPHA7.md) · [Alpha.7 kapsam tablosu](ALPHA7-SUMMARY.md#74-bölümlük-kapsam-kaydı)

| Alpha.7 aralığı | Alpha.8 devamı |
| --- | --- |
| 4; 15; 17–21 | 5 ve 14 fullscreen, Creator V2, fiziksel standalone ve cihaz açıkları |
| 5–14; 16 | 13 ve 28 ortak rig, esnek yüzey, yüz/kıyafet matrisi, idle ve termal ölçüm |
| 22–24 | 6–8 lobi, PostgreSQL ve crash kapsamı |
| 25–30 | 9–12 ileri dal, kök rank, palet ve ırklar |
| 31–36 | 17–18 yığın, görünüm/nadirlik ve ekonomik denge |
| 37–45 | 11 ve 15–16 çağırma, silah teknikleri, uzuv ve diriltme |
| 46–54 | 19–22 kat, AI, boss ve biyomlar |
| 55–56 | 23 NPC, biyom motifleri ve kaynak testleri |
| 57–60 | 24–25 sunucu ve render ölçümleri |
| 61–67 | 26–28 test, uzun multiplayer ve kaynak kapsamı |
| 68–74 | 29–33 defter, dağıtım, kanıt, push ve taslak PR |

## Kanıtlar ve teslimat

Alpha.7 tabanında 126/126 birim testi. Alpha.8’de Node 22.22.0 ile temiz `npm ci`, TypeScript, production build ve 222/222 birim testi geçti. Yerel HTTP/HTTPS/WSS, temel co-op, depolama, PostgreSQL kurtarma, çift kamera, fullscreen, Creator, altı biyom, iki boss fazı davranışı ve kayıtlı çağırma ilgili raporlarda yer alır. Ara fixture hataları ve saha kapsamı ilgili bölüm raporlarında kayıtlıdır.

[Üretim görselleri](screenshots-alpha8/) · [Çağırma WebM](alpha8-summon-hound.webm) · [Çürümenin Efendisi WebM](alpha8-rot-king.webm) · [Ağ tanılama](ALPHA8-MULTIPLAYER.md) · [Testler](alpha8-logs/) · [Performans](ALPHA8-PERFORMANCE.md) · [Saha adımları](ALPHA8-FIELD-TEST.md)

[PostgreSQL](ALPHA8-PERSISTENCE.md) · [Sınıflar](ALPHA8-CLASS-MASTERY.md) · [Yoldaşlar](ALPHA8-SUMMONS.md) · [Karakter](ALPHA8-CHARACTER-ART.md) · [Savaş](ALPHA8-COMBAT.md) · [Dungeon/AI](ALPHA8-DUNGEON-AI.md) · [Boss](ALPHA8-BOSSES.md) · [Biyomlar](ALPHA8-BIOMES.md) · [Ses](ALPHA8-AUDIO.md)

Render ayarında hedef dal `codex/abyss-rpg-balance0`. Node 22.22.0, Frankfurt, Free, `npm ci && npm run build`, `npm start`, `/health`. Production PostgreSQL yetkili depo gerektirir. Mevcut canlı hizmet için dal değişikliği veya deploy yapılmadı. Yerel test koşusunda sağlık `0.1.0-alpha.8`, protokol 7 ve beklenen kalıcılık kipini verdi. [Kurulum](../README.md#render)

## Açık doğrulamalar

- Yetkili üretim PostgreSQL’i ve iki fiziksel Android cihazla PWA, reconnect ve WAN. Yerel PostgreSQL doğrulaması tek Node oyun sürecini kapsıyor.
- Ekonomi için tam sefer zinciri ve üst sınıf ilerlemesi. 270 karşılaşmada çanta yükseltmesine erişilmedi. Üç boss simülasyonunun solo ve grup sonuçları denge için ayrı kaydedildi.
- Irk ve ekipman retarget kombinasyonları, ayrı CPU/GPU zamanları, uzun ses ve bellek soak. Gelişmiş düşman grup taktikleri, ek kat geçitleri ve NPC diyalogları açık. [Görev defteri](../docs/TASK_LEDGER.md)
