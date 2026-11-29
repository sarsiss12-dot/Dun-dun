# DUN & DUN: ABYSS · Alpha.6

| Teslimat | Değer |
| --- | --- |
| Taban | `c1a0fbb542a92241a3aa4f4834c2f91675abba0d` · `codex/abyss-persistent-rpg0` · PR 5 |
| Geliştirme ve Render dalı | `codex/abyss-combat-economy0` |
| Oyun ve protokol | `0.1.0-alpha.6` · V5 |
| Yerel arşiv · SQLite · jeneratör | 2 · 3 · 4 (3 hâlâ okunur) |
| Kalıcı kayıt yapılandırması | Yetkili kalıcı dizinde tek süreçli SQLite |
| Canlı Render | Dağıtım ve servis değişikliği yapılmadı. Free geçici kipte çalışır. |

## Çalışan özellikler

- SQLite ile aktif doğrulanmış seferi aynı roster, sefer kimliği ve graph ile yeniden açma. Bozuk son revizyon için önceki geçerli checkpoint. Otoriter envanter, ortak depo ve Abyss tezgâhları. İki taraflı atomik takas. [Kayıt](ALPHA6-PERSISTENCE.md) · [Ekonomi](ALPHA6-ONLINE-ECONOMY.md)
- Doğrulanmış çevrimiçi SP, sınıf ve yetenek eğitimi. Altı kök yeteneği ve altı ırk aktifi korunur. Dokuz temel sınıf 27 işlevsel pasif/aktif ekler. [Sınıf ilerlemesi](ALPHA6-CLASS-PROGRESSION.md)
- Yay/arbalet, gerçek mühimmat ve fiziksel büyü. Ustalık, saldırı zincirleri ve süreli etkiler. Altı bölge hacmi, uzuv kaybı, sınırlı alternatif vuruş, yakın şifa ve Abyss rejenerasyonu. [Savaş](ALPHA6-COMBAT.md) · [Bölgesel hasar](ALPHA6-REGIONAL-DAMAGE.md)
- Gövde ve yakada ağırlıklı deformasyon. Yeni gözle görünür ekipman parçaları. Üst üste fiziksel salon, 27 basamak ve kat filtresi. Sınırlı yerel engel rotası, görüş ve işitme. [Rig](ALPHA6-HUMANOID-RIG.md) · [Dungeon ve AI](ALPHA6-DUNGEON-AI.md)
- Beş özgün Abyss sakini ve hizmet diyalogları. Beş Web Audio ses kanalı ve özgün yedi durum teması. Eğitim ustası ve büyü öğretmeni aynı eğitim hizmetini kullanır. [Ses](ALPHA6-AUDIO.md)

## Kalan kapsam

Yetkili canlı kalıcılık ve fiziksel dört cihazlı WAN doğrulaması dış bağımlılıktır. Tam tek iskelet humanoid, retarget ve silah animasyonları devam eder. Uzmanlık ve ileri dal yetenekleri, bütün silah aileleri, nadirlik katları ve rastgele eşya özellikleri, diriltme, ayrılan uzuv mesh’i, ayrı büyü öğretmeni servisi ve iki yeni boss başlamadı. Kapsam ve kanıt kalıcı kimliklerle izlenir. [Görev defteri](../docs/TASK_LEDGER.md)

## Doğrulama

Node 22.22.0, production Vite/TypeScript ve Chromium SwiftShader kullanıldı. Alpha.5 tabanı 54 birim testi, SQLite, co-op, RPG ve tarayıcı ile çalıştırıldı. Yeni sürümde 83 birim testi geçti. Eski testlerde fiziksel merminin uçuş süresi ve kamera geçişi sırasındaki tekrar üretilebilir hareket yolu güncellendi. APK, gerçek Android ve dört fiziksel WAN cihazı bu ölçüm ortamında yoktu.

[Çevrimiçi ve uzun oturum](ALPHA6-MULTIPLAYER.md) · [Performans](ALPHA6-PERFORMANCE.md) · [Ham Alpha.5 başlangıcı](alpha6-baseline-node22.txt)
