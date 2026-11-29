# DUN & DUN: ABYSS · Alpha.6

| Teslimat | Değer |
| --- | --- |
| Taban | `c1a0fbb542a92241a3aa4f4834c2f91675abba0d` · `codex/abyss-persistent-rpg0` · PR 5 |
| Geliştirme ve Render dalı | `codex/abyss-combat-economy0` |
| Taslak | [PR #6](https://github.com/sarsiss12-dot/Dun-dun/pull/6) |
| Kod checkpoint’i | `5e7709147985165581c8522d3dd5c56aa13c232e` |
| Oyun ve protokol | `0.1.0-alpha.6` · V5 |
| Yerel arşiv · SQLite · jeneratör | 2 · 3 · 4 (3 hâlâ okunur) |
| Kalıcı kayıt yapılandırması | Yetkili kalıcı dizinde tek süreçli SQLite |
| Canlı Render | Dağıtım ve servis değişikliği yapılmadı. Free geçici kipte çalışır. |

## Çalışan özellikler

- SQLite ile aktif doğrulanmış seferi aynı roster, sefer kimliği ve graph ile yeniden açma. Bozuk son revizyon için önceki geçerli checkpoint. Otoriter envanter, ortak depo ve Abyss tezgâhları. İki taraflı atomik takas. [Kayıt](ALPHA6-PERSISTENCE.md) · [Ekonomi](ALPHA6-ONLINE-ECONOMY.md)
- Doğrulanmış çevrimiçi SP, sınıf ve yetenek eğitimi. Altı kök yeteneği ve altı ırk aktifi korunur. Dokuz temel sınıf 27 işlevsel pasif/aktif ekler. [Sınıf ilerlemesi](ALPHA6-CLASS-PROGRESSION.md)
- Yay/arbalet, gerçek mühimmat ve fiziksel büyü. Ustalık, saldırı zincirleri ve süreli etkiler. Altı bölge hacmi, uzuv kaybı, sınırlı alternatif vuruş, yakın şifa ve Abyss rejenerasyonu. [Savaş](ALPHA6-COMBAT.md) · [Bölgesel hasar](ALPHA6-REGIONAL-DAMAGE.md)
- Gövde ve yakada ağırlıklı deformasyon. Yeni gözle görünür ekipman parçaları. Üst üste fiziksel salon, 27 basamak ve kat filtresi. Sınırlı yerel engel rotası, görüş ve işitme. [Rig](ALPHA6-HUMANOID-RIG.md) · [Dungeon ve AI](ALPHA6-DUNGEON-AI.md)
- Beş özgün Abyss sakini ve hizmet diyalogları. Beş Web Audio ses kanalı ve özgün yedi durum teması. Eğitim ustası ve büyü öğretmeni aynı eğitim hizmetini kullanır. [Abyss tüccarı](screenshots-alpha6/expedition/19-abyss-merchant-resident.png) · [Ses](ALPHA6-AUDIO.md)

## Kalan kapsam

Yetkili canlı kalıcılık ve fiziksel dört cihazlı WAN doğrulaması dış bağımlılıktır. Tam tek iskelet humanoid, retarget ve silah animasyonları devam eder. Uzmanlık ve ileri dal yetenekleri, bütün silah aileleri, nadirlik katları ve rastgele eşya özellikleri, diriltme, ayrılan uzuv mesh’i, ayrı büyü öğretmeni servisi ve iki yeni boss başlamadı. Kapsam ve kanıt kalıcı kimliklerle izlenir. [Görev defteri](../docs/TASK_LEDGER.md)

## Doğrulama

Node 22.22.0, production Vite/TypeScript ve Chromium SwiftShader kullanıldı. Alpha.5 tabanı 54 birim testi, SQLite, co-op, RPG ve tarayıcı ile çalıştırıldı. Yeni sürümde 87 birim testi geçti. Eski testlerde fiziksel merminin uçuş süresi ve kamera geçişi sırasındaki tekrar üretilebilir hareket yolu güncellendi. APK, gerçek Android ve dört fiziksel WAN cihazı bu ölçüm ortamında yoktu. Son dört protokol istemcili sunucu koşusu 21 dakika 37 saniye, 16 oda sıfırlaması ve 15 yeniden bağlantıyla geçti. Ayrı iki Chromium lobi denemesinde zaman aşımı kaydedildi.

[Çevrimiçi ve uzun oturum](ALPHA6-MULTIPLAYER.md) · [Performans](ALPHA6-PERFORMANCE.md) · [Ham Alpha.5 başlangıcı](alpha6-baseline-node22.txt)

Menü ve Android kontrolleri [üretim tarayıcı koşusunda](measurements-alpha6.json), tam ekran ve kamera [kamera testinde](alpha6-camera-tests.json), katalog/karakter/merdiven [RPG testinde](alpha6-rpg-browser.json), yerel sefer ve dört istemcili Abyss geçişi [expedition testinde](alpha6-browser-expedition.json) kaydedildi. Canlı Render ortamında servis şema doğrulayıcısına bu çalışma ağından erişim 403 döndürdü. Tek hizmet, hedef dal ve build/start/health alanları [yerel YAML denetiminde](alpha6-raw/render-config.txt) ve `npm start` [HTTP doğrulamasında](alpha6-raw/npm-start.json) sınandı.

## Görsel kanıtlar

- [Ana menü](screenshots-alpha6/regression/01-ana-menu.png) · [Android yatay HUD](screenshots-alpha6/regression/14-android-yatay.png) · [Performans paneli](screenshots-alpha6/regression/16-performans.png)
- [Çevrimiçi takas](screenshots-alpha6/expedition/20-two-sided-offer.png) · [Dört katılımcı](screenshots-alpha6/expedition/11-four-in-online-abyss.png) · [Ağ paneli](screenshots-alpha6/expedition/12-coop-dungeon-network.png)
- [Gerçek merdiven](screenshots-alpha6/rpg/14-stacked-stair.png) · [Üst kat](screenshots-alpha6/rpg/15-upper-floor-map.png) · [Bölgesel kayıp](screenshots-alpha6/combat/05-actual-limb-loss.png) · [Rejenerasyon](screenshots-alpha6/combat/06-cleric-regeneration.png)
- [TPS yayı](screenshots-alpha6/combat/01-tps-bow.png) · [FPS yayı](screenshots-alpha6/combat/02-fps-bow.png) · [5,66 saniyelik oynanış](alpha6-ranged-gameplay.webm)
