# DUN & DUN: ABYSS

[Alpha.11 teslimat raporu](reports/ALPHA11-SUMMARY.md) · [Alpha.10](reports/ALPHA10-SUMMARY.md) · [Alpha.9](reports/ALPHA9-SUMMARY.md) · [Görev defteri](docs/TASK_LEDGER.md)

İkonlu RPG günlüğü ekipman, çanta, statlar ve rota kartlarını gösterir. Çiftçi, Serseri ve Öğrenci sekmelerinden 66 sınıf düğümünü gez. Mobilde HUD Düzenle ekranında Sabit, Dinamik ve Hibrit joystick seçenekleri bulunur. Karakter oluşturucu yatay üç panelde görünüm, canlı 3D model ve ırk özelliklerini gösterir. Abyss’te Eğitim veya Büyü Öğretmeni üzerinden uzmanlık öğren, aktiflerin rütbesini yükselt ve Z/X yuvalarını değiştir. Tüccar, depo ve takasta mühimmat ile sarf miktarları ayarlanabilir. Bir ok destesi 25, arbalet oku destesi 20 birim taşır. Çevrimiçi kalıcı işlemler doğrulanmış SQLite veya PostgreSQL oturumu gerektirir.

**0.1.0-alpha.13** · Türkçe 3D Soulslike prototipi. Ana menüde Karakterler’e gir ve üç yuvadan birini seç. Altı ırktan bir karakter yarat ve bağımsız bir dünya kaydet. Seçili karakter olmadan Oyuna Gir solo Kül Mahzeni’ni açar. Grafik Laboratuvarı Painted Fantasy Grimdark B, deneysel A/C ve üç kök görünümü sunar. Prosedürel Keşif ile bir seed seçip yeni mahzene in. Multiplayer menüsünden 1–4 kişilik otoriter savaş odası aç veya kodla katıl. TPS varsayılandır ve oyun sırasında FPS’ye geçilebilir.

## Arkadaşlarla oynama

1. Ana menüde **Multiplayer**, yerel Abyss’te **Arkadaşlar** menüsünü aç. **Oda oluştur** veya **Odaya katıl** seç.
2. Bir gezgin seç veya yarat. Geçici oda seçilen ad, görünüş, ırk ve kök meslekle seviye 1’den başlar. Yerel gezginin seviyesi, altını ve eşyaları cihazındaki kayıtta kalır. **Rastgele Görünüş** yalnız görünüşü değiştirir. **Geri Al** son görünüşe döner.
3. Odayı kuran kişi bir dünya şablonu veya yeni seed seçer. Arkadaşın kendi gezginiyle oda kodunu girer. İkiniz **Hazırım** deyince ev sahibi **Abyss’i aç** düğmesine basar.
4. Ortak Abyss’te rota seçip yeniden hazır olun. Ev sahibi portala yürür ve **Portalın mührünü aç** düğmesine basar. Devam eden seferin yeni üyeleri sonraki Abyss’e kadar bekler. Kısa kopmada mevcut üyeler yeniden bağlanabilir.

Geçici odada sefer kazancı, eğitim, ekipman ve kişisel depo o sunucu sürecinde yaşar. Doğrulanmış profillerin ortak deposu ve ticareti kalıcı kurulumda kullanılabilir. Kalıcı odayı açan kullanıcı kendi doğrulanmış dünyasını seçer, arkadaşlar kendi doğrulanmış gezginleriyle katılır. [Saha kılavuzu](reports/ALPHA13-FIELD-TEST.md) · [Teslimat](reports/ALPHA13-SUMMARY.md) · [Taslak PR #13](https://github.com/sarsiss12-dot/Dun-dun/pull/13)

## Çalıştırma

```bash
npm ci
npm run dev
```

Vite yerelde 5173 portunu kullanır. WebSocket dâhil production akışı için:

```bash
npm run build
PORT=3000 npm start
curl -fsS http://localhost:3000/health
```

Node.js 22.16 veya üstü ve WebGL 2 gerekir. Yaşam döngüsü ve tarayıcı testlerini production build sonrasında çalıştır.

```bash
npm run typecheck
npm test
npm run test:coop
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser
npm run test:camera
npm run test:lobby
npm run test:rpg
npm run test:expedition
npm run test:storage
npm run test:profile
npm run test:tls
npm run test:economy
npm run test:combat-browser
ABYSS_SOAK_SECONDS=1800 npm run test:soak
npm run test:dungeon
```

Test sunucusu bağımsız bir geçici port kullanır. Tarayıcı testi varsayılan olarak Chromium SwiftShader ile tekrarlanabilir yazılım render’ı kullanır. Görselleri ve ölçümleri `reports/` altına yazar. Eş koşullu sürüm karşılaştırması için Alpha.12 çalışma ağacında production build al ve `ABYSS_BASELINE_DIR=/mutlak/alpha12/yolu ABYSS_PERF_SAMPLE_MS=30000 npm run test:performance` çalıştır. `npm run record:gameplay` iki tarayıcılı oda kontrolünü çalıştırır ve oynanış WebM’i alır. Oyun istemcisi normal tarayıcının WebGL sürücüsünü kullanır.

## RPG ve kayıtlar

Bir gezgin ve en az bir dünya oluştur. **Oyuna Gir** kayıtlı dünyaları listeler. **Sefere devam et** son IndexedDB kontrol noktasını yükler. Karakter ve dünya birbirinden bağımsızdır. Her başarıdan sonra portal üç rota ve tahmini risk/ödül bilgisi gösterir. Başarıda yeni altının tamamı, yenilgide yarısı kalır. XP ve çantaya alınmış ganimet korunur. Sarf harcamaları, düşen eşyalar ve tamamlanmış sonuç aynı sefer kimliğine bağlıdır.

Abyss’te yakındaki istasyonları E ile aç. Tüccar alım, satım, sarf ve çanta yükseltmeleri sunar. Demirci dayanıklılık ve +3’e kadar geliştirmeyi yönetir. Eğitimde SP harca ve temel yetenekleri öğren. Temel sınıf pasifi 1 SP, aktifler 2 SP ve ilgili pasif gerektirir. Seviye 5, 15 ve 30’da mevcut sınıf dalından ilerle. Sarflar için seferin **Çanta** düğmesini veya H tuşunu kullan. Başlangıç taşıma sınırı çoğu ırk için üç, İnsan için dört sarf birimidir. Seferde bulduğun sarflar çanta kapasitesi elverdiği sürece alınır.

Yerel gezginler ve arşiv, IndexedDB’de tutulur. JSON içe aktarma yerel arşivi değiştirir ve önceki kayıt geri dönüş için korunur. Yerel görüntü, kök meslek ve ad çevrimiçi yaratımda yeniden seçilebilir. Çevrimiçi kayıtlar sunucu tarafından oluşturulur.

### Doğrulanmış çevrimiçi profil

Kalıcı sunucu için yetkili PostgreSQL bağlantısını `DATABASE_URL` olarak gizli ortam değişkeninde tanımla. Kalıcı diski olan tek sunucuya alternatif olarak `ABYSS_DB_PATH` verilebilir. Bu seçenek Node 22.22.0’ın yerleşik SQLite worker’ını kullanır.

```bash
ABYSS_DB_PATH=/mutlak/kalici-disk/abyss.sqlite PORT=3000 npm start
curl -fsS http://localhost:3000/health
```

Bir yapılandırmada tek adaptör seç. PostgreSQL için PostgreSQL 17.12 yerel kontratı çalıştı. Production için yetkili kalıcı depo ve doğrulanmış TLS gerekir. Ayrı PostgreSQL şemasının migration, TLS ve yedek ayarları kayıt belgesinde yer alır. [Kalıcılık](docs/PERSISTENCE.md)

`persistence: "ready"` olduğunda Multiplayer’da **Doğrulanmış gezginler** üzerinden profil oluştur. Kurtarma anahtarını kopyala ve güvenli sakla. Bu profil altında üç gezgin ve bağımsız dünyalar oluşturabilirsin. Gezgini seçerek tek kişilik oda aç veya arkadaşının odasına aynı gezginle gir. Ev sahibi kendi kayıtlı dünyasını seçerse yalnızca o dünyanın derinliği ilerler. Ortak Abyss’te hazırlandıktan sonra ev sahibi portalın yanına giderek seferi açar. Sefer sonucu yayımlandığında ev sahibi takımı Abyss’e döndürebilir.

Ayar kalıcı diski olan tek sunucu süreci içindir. Veritabanı, WAL ve ortak dosyalar aynı kalıcı dizinde bulunur. Production’da HTTPS kullan. Render Free varsayılanında `ABYSS_DB_PATH` ve `DATABASE_URL` boş kalır ve `persistence: "temporary"` döner. Odalar ve aktif çevrimiçi seferler RAM’de yaşar. Canlı sunucu yeniden başlarsa aktif oda/sefer sona erer. Kalıcı adaptörü bulunan kurulumlarda karakter, doğrulanmış dünya ve aktif sefer kontrol noktası yapılandırılmış depodan geri gelir. Aktif sefere menüde doğrulanmış profilden bağlan. Aynı profil altındaki gezginler depoyu paylaşır. Tüccar, demirci ve eğitim için ilgili tezgâha yaklaş ve E’ye bas. Yakındaki doğrulanmış oyuncuyu **Takas** üzerinden davet et, eşya/altın tekliflerini seç ve iki onayı tamamla. Ayrıntılar [kayıt ve kimlik tasarımında](docs/PERSISTENCE.md).

## Kontroller

| PC | İşlev |
| --- | --- |
| WASD, C, Shift | Hareket, yürüyüş, sprint |
| Fare, isteğe bağlı Fareyi yakala | Kamera |
| Sol tık, F veya Shift + sol tık | Hafif, ağır saldırı |
| Sağ tık basılı, R | Blok, parry |
| Space | Dodge |
| Q | İlk hedef, sıradaki hedef, kilidi aç |
| E | Ganimet al, kapı/sandık/çıkışla etkileş, güvenli fazdaki tuzağı kapat |
| G, B, H | Öğrenilmiş kök tekniği, ırk yeteneği, sefer çantası |
| Z, X | Öğrenilmiş aktif yuvaları I ve II |
| V | TPS/FPS değiştir. Ayarlardan yeniden eşle |
| U | Tam ekranı değiştir |

Android birincil platformdur ve mobil oynanış yatay ekrandadır. Sol joystick hareketi, sağ sahneyi sürüklemek kamerayı kontrol eder. Saldırıya dokunarak hafif, basılı tutarak ağır vur. Savunmayı basılı tutarak blok yap, kısa dokunuşla parry dene. Hedef kilidi ve dodge için ayrı tuşlar bulunur. Ganimet yakındayken etkileşim tuşu belirir. **Ayarlar → Mobil HUD düzeni** ekranında kontrolleri sürükleyebilir, boyut, opaklık, HUD ölçeği ve görünürlüğü ayarlayabilirsin. Parlaklık, kamera hassasiyeti, sarsıntı ve titreşim tercihleri Ayarlar’da bulunur. Joystick deadzone, her düğmenin boyutu/opaklığı ve ayrı FPS/TPS düzeni Ayarlar’da seçilebilir. Ana menüden veya oyun ayarlarından Tam ekran kullan. Android Chrome destekliyorsa yatay kilit denenir. Uygulamayı yükle cihazın kurulum akışını açar veya tarayıcı menüsünü gösterir.

Co-op için bir oyuncu oda kurar, diğerleri kod ile katılır. Herkes hazır olduğunda ev sahibi başlatır. Sunucu düşman, hasar, nesne ve ganimet durumunu yönetir. Kopan bağlantı yaklaşık 30 saniye içerisinde yeniden bağlanmayı dener. Oyun sürerken kamera ve grafik tercihlerini yerel olarak değiştirebilirsin.

## Render

1. Render Dashboard’da mevcut **dun-and-dun-abyss** Web Service ayarlarında `sarsiss12-dot/Dun-dun` deposuna bağlı dalı `codex/abyss-multiplayer-creator0` olarak seç. Root Directory boş kalsın.
2. Service Name `dun-and-dun-abyss`, Runtime **Node**, Region **Frankfurt**, Instance **Free**. Environment'a `NODE_VERSION=22.22.0` ve `NPM_CONFIG_INCLUDE=dev` ekle. Bu ayar build sırasında TypeScript ve Vite’ı kurar.
3. Build Command `npm ci && npm run build`, Start Command `npm start`, Health Check Path `/health`. İstersen aynı değerler için repodaki `render.yaml` dosyasını belirterek Blueprint kullan.
4. Deploy sonrası HTTPS sayfasını ve `/health` yanıtını aç. `version=0.1.0-alpha.13` ve `protocol=8` beklenir. Free yapılandırmasında `persistence=temporary` beklenir. İki sekmede aynı odayı aç, hazır olup ortak bir kırılabilir nesne ve ganimeti doğrula. Sunucu Render’ın `PORT` değerini kullanır ve `0.0.0.0` üzerinde dinler. Tarayıcı HTTPS üzerinden `wss://<servis>/ws` kullanır.
5. Sunucu oda durumu bellektedir. Tarayıcı tercihleri ve solo RPG arşivi ayrı IndexedDB veritabanlarında tutulur. Render diski üzerinde kalıcı karakter veya dünya kaydı tutulmaz.

Alpha.13 yapılandırması repoda hazır (`render.yaml` dalı `codex/abyss-multiplayer-creator0`, Node 22.22.0). Canlı Render dağıtımı bu teslimatta yapılmadı. Free yeniden başlatması RAM’deki odaları sonlandırır.

## Codex Cloud

Eski statik HTML serve ve setup komutlarını yeni dal için aşağıdaki değerlerle değiştir. Ortam düzenleyicisinde repo dalını seçemiyorsan kurulumdan önce çalışma ağacında `git fetch origin` ve `git switch --track origin/codex/abyss-multiplayer-creator0` çalıştır.

- Node çalışma zamanı 22.16+ (Render ile eşleştirmek için 22.22.0).
- Setup `npm ci`. Test `npm run typecheck && npm test`.
- Production preview `npm run build && PORT=3000 npm start`.
- Tarayıcı QA Chromium erişimi gerektirir. Yürütülebilir dosya farklıysa `CHROMIUM_PATH` ver. Ortam yalnız SSH portalı sağlıyorsa, HTTP Previews üzerinden 3000/TCP ekleyip oturuma uygula.
- [Alpha.5 sonuçları](reports/ALPHA5-SUMMARY.md) · [Görev defteri](docs/TASK_LEDGER.md) · [Alpha.4 sonuçları](reports/ALPHA4-SUMMARY.md) · [Alpha.3 sonuçları](reports/ALPHA3-SUMMARY.md) · [P2 sonuç raporu](reports/P2-RESULT.md) · [P0/P1 arşiv raporu](reports/P0-P1-RESULT.md) · [Tasarım](docs/GAME_DESIGN.md) · [Mimari](docs/ARCHITECTURE.md) · [Yol haritası](docs/ROADMAP.md).

İki seviyeli yeni dünyalarda harita katı otomatik izler. Kat düğmesi diğer katı gösterir ve tekrar otomatiğe döner. Okçu dalında yay için saldırıyı basılı tut ve bırak. Eşiğe ulaşmadan bırakırsan ok harcanmaz. PC’de F ile eski ağır atış komutu da kullanılabilir. Arbalette ilk saldırı doldurur, ikinci tetik ateş eder. Ok ve arbalet oku çantadan harcanır. Cast sırasında yön sabitlenir. Ayarlar menüsündeki beş ses seviyesi cihazda saklanır.

Düşük profille sınırlı SwiftShader A/B için `ABYSS_PERF_LOW_ONLY=1` kullanılabilir. `ABYSS_RECORD_COMBAT=1 npm run test:combat-browser` yalnız test hesabı ve sahnesiyle FPS/TPS yay oynanışını WebM olarak kaydeder.

## Alpha.10–11 denge araçları

Alpha.12 kabul: `node tests/alpha12-skill-two-browser.mjs` (iki Chromium, gerçek SQLite, öğren → bağla → dokun → yeniden bağlan, 740/844/915 tam ekran), `node tests/alpha12-compare-ui.mjs` (item kıyas kartı), ölçüm betikleri `tests/alpha12-ai-profile.mjs`, `tests/alpha12-ai-trace.mjs`, `tests/alpha12-boss-log.mjs` → `reports/alpha12-raw/`. Özet: [reports/ALPHA12-SUMMARY.md](reports/ALPHA12-SUMMARY.md).

Alpha.11 yetenek erişimi: `node tests/alpha11-skill-hud.mjs` (gerçek UI ile öğren → bağla → dungeon'da dokun, `ABYSS_SKILL_VIDEO=1` WebM), `node tests/alpha11-skill-online.mjs` (sunucu yolu). Ödül deneyi özeti `node tests/alpha11-rewards.mjs`.

`npm run build` sonrasında `node tests/alpha10-routes.mjs` gerçek Room, portal, SQLite sonucu ve olay izlemeli botlarla tam rota matrisini çalıştırır. Anahtarlar: `ABYSS_BOT` (`alpha9`, `novice`, `guarded`, `tactical`), `ABYSS_BALANCE` (`alpha9`, `alpha10`, `alpha11`, `alpha12`), `ABYSS_PREP` (`alpha9`, `alpha10`, `alpha12`: ölçülü ekipman alımı, demirci yükseltmesi ve SP eğitimi), `ABYSS_SEEDS`, `ABYSS_GROUPS`, `ABYSS_ROUTE_ATTEMPTS`, `ABYSS_MAX_DEPTH`, deney için `ABYSS_GOLD_RULE` (`contribution` dahil), `ABYSS_XP_RULE` (`last-hit`, `contribution`), `ABYSS_AI_SLOTS`, `ABYSS_AI12=0` (Alpha.12 tehdit/arka hat/arama kapalı), `ABYSS_LOOT`, `ABYSS_AFK`. `node tests/alpha10-matrix.mjs` 14 kolu dört paralel süreçte `reports/alpha10-raw/` altına yazar. `node tests/alpha10-compare.mjs etiket=dosya.json …` Markdown kıyas tablosu üretir. `node tests/alpha10-progression.mjs`, `node tests/alpha10-route-perf.mjs` ve `node tests/alpha10-stat-ui.mjs` ilerleme modeli, otoriter tick maliyeti ve eğitim kartı içindir. Denge profili `shared/combat/tuning.ts` içindedir; üretim her zaman varsayılan `alpha12` profilini kullanır (Alpha.11 derinlik eğrisi, Gölge Adımı, minyon kotası ve saldırı slotları üstüne onaylı D ödülü: katkı altını + katkı XP'si, AI tehdit tablosu, ranged arka hat, son görülen konum araması, derinlik 11/21/31 boss varyantları); `alpha11`, `alpha10` ve `alpha9` eski kuralları birebir verir. Tarayıcı testleri Chromium yolunu `CHROMIUM_PATH` ile alır.

## Ek regresyon testleri

`npm run build && npm test` ardından `node tests/alpha7-fullscreen.mjs`, `node tests/alpha7-creator.mjs` ve `node tests/alpha7-world-browser.mjs` çalıştır. `ABYSS_CREATOR_VIDEO=1` önizleme WebM kaydını açar. `ABYSS_TEST_CRASH=1 npm run test:economy` ayrı bir test SQLite dosyasında sert süreç kapanışını çalıştırır. `ABYSS_TEST_DATABASE_URL` ile ayrılmış yerel PostgreSQL’de aynı kontratı çalıştır. `node tests/alpha8-summon-coop.mjs`, `node tests/alpha8-summon-browser.mjs` ve `node tests/alpha8-economy-balance.mjs` sırasıyla online çağırma, üretim görünümü ve sefer ekonomisi örneklerini üretir. `ABYSS_BASELINE_DIR` ile Alpha.8/9 kıyasını çalıştır. [İki cihazlı saha adımları](reports/ALPHA9-FIELD-TEST.md)

Mobil dokunma, oyun içi ölüm ve iki sürümün RPG ekranları için `node tests/alpha9-touch-browser.mjs`, `node tests/alpha9-death-browser.mjs` ve `node tests/alpha9-rpg-ui.mjs` çalıştır. Dokunma videosu için Chromium ve FFmpeg gerekir. Üretim oyunu bu araçlara ihtiyaç duymaz. Kamera klibi ve 100 tarayıcı geçişi için `node tests/alpha9-camera-video.mjs` kullan. Önizleme kaynakları için `node tests/alpha9-resource-browser.mjs` çalıştır. Tam rota örnekleri `node tests/alpha9-full-routes.mjs` ile ayrı geçici SQLite dosyasında çalışır.

## Alpha.13 doğrulaması

`node tests/alpha13-multiplayer-browser.mjs` iki Chromium bağlamında geçici oyunu çalıştırır. `ABYSS_ALPHA13_VERIFIED=1` yerel, ayrılmış SQLite ile kalıcı modu seçer. `node tests/alpha13-invite-browser.mjs`, `node tests/alpha13-creator-browser.mjs` ve `node tests/alpha13-temporary-network.mjs` davet, görünüş ve geçici oda yaşam döngüsünü sınar. Creator A/B için `ABYSS_ALPHA13_REFERENCE` ve performans A/B için `ABYSS_BASELINE_DIR`, ayrı Alpha.12 üretim derlemesine işaret eder.
