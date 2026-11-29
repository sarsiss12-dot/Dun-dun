# DUN & DUN: ABYSS

**0.1.0-alpha.6** · Türkçe 3D Soulslike prototipi. Ana menüde Karakterler’e gir ve üç yuvadan birini seç. Altı ırktan bir karakter yarat ve bağımsız bir dünya kaydet. Seçili karakter olmadan Oyuna Gir solo Kül Mahzeni’ni açar. Grafik Laboratuvarı Painted Fantasy Grimdark B, deneysel A/C ve üç kök görünümü sunar. Prosedürel Keşif ile bir seed seçip yeni mahzene in. Multiplayer menüsünden 1–4 kişilik otoriter savaş odası aç veya kodla katıl. TPS varsayılandır ve oyun sırasında FPS’ye geçilebilir.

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
ABYSS_SOAK_SECONDS=1200 npm run test:soak
npm run test:dungeon
```

Test sunucusu bağımsız bir geçici port kullanır. Tarayıcı testi varsayılan olarak Chromium SwiftShader ile tekrarlanabilir yazılım render’ı kullanır. Görselleri ve ölçümleri `reports/` altına yazar. Eş koşullu sürüm karşılaştırması için alpha.5 çalışma ağacında production build al ve `ABYSS_BASELINE_DIR=/mutlak/alpha5/yolu npm run test:performance` çalıştır. `npm run record:gameplay` iki tarayıcılı oda kontrolünü çalıştırır ve oynanış WebM’i alır. Oyun istemcisi normal tarayıcının WebGL sürücüsünü kullanır.

## RPG ve kayıtlar

Bir gezgin ve en az bir dünya oluştur. **Oyuna Gir** kayıtlı dünyaları listeler. **Sefere devam et** son IndexedDB kontrol noktasını yükler. Karakter ve dünya birbirinden bağımsızdır. Her başarıdan sonra portal üç rota ve tahmini risk/ödül bilgisi gösterir. Başarıda yeni altının tamamı, yenilgide yarısı kalır. XP ve çantaya alınmış ganimet korunur. Sarf harcamaları, düşen eşyalar ve tamamlanmış sonuç aynı sefer kimliğine bağlıdır.

Abyss’te yakındaki istasyonları E ile aç. Tüccar alım, satım, sarf ve çanta yükseltmeleri sunar. Demirci dayanıklılık ve +3’e kadar geliştirmeyi yönetir. Eğitimde SP harca ve temel yetenekleri öğren. Temel sınıf pasifi 1 SP, aktifler 2 SP ve ilgili pasif gerektirir. Seviye 5, 15 ve 30’da mevcut sınıf dalından ilerle. Sarflar için seferin **Çanta** düğmesini veya H tuşunu kullan. Başlangıç taşıma sınırı çoğu ırk için üç, İnsan için dört sarf birimidir. Seferde bulduğun sarflar çanta kapasitesi elverdiği sürece alınır.

Yerel gezginler ve arşiv, IndexedDB’de tutulur. JSON içe aktarma yerel arşivi değiştirir ve önceki kayıt geri dönüş için korunur. Yerel görüntü, kök meslek ve ad çevrimiçi yaratımda yeniden seçilebilir. Çevrimiçi kayıtlar sunucu tarafından oluşturulur.

### Doğrulanmış çevrimiçi profil

Kalıcı sunucu sağlayan kişi mevcut ve gerçekten kalıcı bir diske mutlak yol verebilir. Bu ayar ile Node 22.22.0’ın yerleşik SQLite worker’ı kullanılır.

```bash
ABYSS_DB_PATH=/mutlak/kalici-disk/abyss.sqlite PORT=3000 npm start
curl -fsS http://localhost:3000/health
```

`persistence: "ready"` olduğunda Multiplayer’da **Doğrulanmış gezginler** üzerinden profil oluştur. Kurtarma anahtarını kopyala ve güvenli sakla. Bu profil altında üç gezgin ve bağımsız dünyalar oluşturabilirsin. Gezgini seçerek tek kişilik oda aç veya arkadaşının odasına aynı gezginle gir. Ev sahibi kendi kayıtlı dünyasını seçerse yalnızca o dünyanın derinliği ilerler. Ortak Abyss’te hazırlandıktan sonra ev sahibi portalın yanına giderek seferi açar. Sefer sonucu yayımlandığında ev sahibi takımı Abyss’e döndürebilir.

Ayar kalıcı diski olan tek sunucu süreci içindir. Veritabanı, WAL ve ortak dosyalar aynı kalıcı dizinde bulunur. Production’da HTTPS kullan. Render Free varsayılanında `ABYSS_DB_PATH` boş kalır ve `persistence: "temporary"` döner. Odalar ve aktif çevrimiçi seferler RAM’de yaşar. Canlı sunucu yeniden başlarsa aktif oda/sefer sona erer. Kalıcı adaptörü bulunan kurulumlarda karakter, doğrulanmış dünya ve aktif sefer kontrol noktası diskten geri gelir. Aktif sefere menüde doğrulanmış profilden bağlan. Aynı profil altındaki gezginler depoyu paylaşır. Tüccar, demirci ve eğitim için ilgili tezgâha yaklaş ve E’ye bas. Yakındaki doğrulanmış oyuncuyu **Takas** üzerinden davet et, eşya/altın tekliflerini seç ve iki onayı tamamla. Ayrıntılar [kayıt ve kimlik tasarımında](docs/PERSISTENCE.md).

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
| Z, X | Öğrenilmiş temel sınıf aktifleri I ve II |
| V | TPS/FPS değiştir. Ayarlardan yeniden eşle |
| U | Tam ekranı değiştir |

Android birincil platformdur ve mobil oynanış yatay ekrandadır. Sol joystick hareketi, sağ sahneyi sürüklemek kamerayı kontrol eder. Saldırıya dokunarak hafif, basılı tutarak ağır vur. Savunmayı basılı tutarak blok yap, kısa dokunuşla parry dene. Hedef kilidi ve dodge için ayrı tuşlar bulunur. Ganimet yakındayken etkileşim tuşu belirir. **Ayarlar → Mobil HUD düzeni** ekranında kontrolleri sürükleyebilir, boyut, opaklık, HUD ölçeği ve görünürlüğü ayarlayabilirsin. Parlaklık, kamera hassasiyeti, sarsıntı ve titreşim tercihleri Ayarlar’da bulunur. Joystick deadzone, her düğmenin boyutu/opaklığı ve ayrı FPS/TPS düzeni Ayarlar’da seçilebilir. Ana menüden veya oyun ayarlarından Tam ekran kullan. Android Chrome destekliyorsa yatay kilit denenir. Uygulamayı yükle cihazın kurulum akışını açar veya tarayıcı menüsünü gösterir.

Co-op için bir oyuncu oda kurar, diğerleri kod ile katılır. Herkes hazır olduğunda ev sahibi başlatır. Sunucu düşman, hasar, nesne ve ganimet durumunu yönetir. Kopan bağlantı yaklaşık 30 saniye içerisinde yeniden bağlanmayı dener. Oyun sürerken kamera ve grafik tercihlerini yerel olarak değiştirebilirsin.

## Render

1. Render Dashboard’da mevcut **dun-and-dun-abyss** Web Service ayarlarında `sarsiss12-dot/Dun-dun` deposuna bağlı dalı `codex/abyss-combat-economy0` olarak seç. Root Directory boş kalsın.
2. Service Name `dun-and-dun-abyss`, Runtime **Node**, Region **Frankfurt**, Instance **Free**. Environment'a `NODE_VERSION=22.22.0` ve `NPM_CONFIG_INCLUDE=dev` ekle. Bu ayar build sırasında TypeScript ve Vite’ı kurar.
3. Build Command `npm ci && npm run build`, Start Command `npm start`, Health Check Path `/health`. İstersen aynı değerler için repodaki `render.yaml` dosyasını belirterek Blueprint kullan.
4. Deploy sonrası HTTPS sayfasını ve `/health` yanıtını aç. `version=0.1.0-alpha.6` ve `protocol=5` beklenir. Free yapılandırmasında `persistence=temporary` beklenir. İki sekmede aynı odayı aç, hazır olup ortak bir kırılabilir nesne ve ganimeti doğrula. Sunucu Render’ın `PORT` değerini kullanır ve `0.0.0.0` üzerinde dinler. Tarayıcı HTTPS üzerinden `wss://<servis>/ws` kullanır.
5. Sunucu oda durumu bellektedir. Tarayıcı tercihleri ve solo RPG arşivi ayrı IndexedDB veritabanlarında tutulur. Render diski üzerinde kalıcı karakter veya dünya kaydı tutulmaz.

Alpha.6 yapılandırması repoda hazır. Mevcut Render servisinde dalı seçip deploy ettikten sonra canlı HTTPS/WSS testini yap. Free yeniden başlatması RAM’deki odaları sonlandırır.

## Codex Cloud

Eski statik HTML serve ve setup komutlarını yeni dal için aşağıdaki değerlerle değiştir. Ortam düzenleyicisinde repo dalını seçemiyorsan kurulumdan önce çalışma ağacında `git fetch origin` ve `git switch --track origin/codex/abyss-combat-economy0` çalıştır.

- Node çalışma zamanı 22.16+ (Render ile eşleştirmek için 22.22.0).
- Setup `npm ci`. Test `npm run typecheck && npm test`.
- Production preview `npm run build && PORT=3000 npm start`.
- Tarayıcı QA Chromium erişimi gerektirir. Yürütülebilir dosya farklıysa `CHROMIUM_PATH` ver. Ortam yalnız SSH portalı sağlıyorsa, HTTP Previews üzerinden 3000/TCP ekleyip oturuma uygula.
- [Alpha.5 sonuçları](reports/ALPHA5-SUMMARY.md) · [Görev defteri](docs/TASK_LEDGER.md) · [Alpha.4 sonuçları](reports/ALPHA4-SUMMARY.md) · [Alpha.3 sonuçları](reports/ALPHA3-SUMMARY.md) · [P2 sonuç raporu](reports/P2-RESULT.md) · [P0/P1 arşiv raporu](reports/P0-P1-RESULT.md) · [Tasarım](docs/GAME_DESIGN.md) · [Mimari](docs/ARCHITECTURE.md) · [Yol haritası](docs/ROADMAP.md).

İki seviyeli yeni dünyalarda harita katı otomatik izler. Kat düğmesi diğer katı gösterir ve tekrar otomatiğe döner. Okçu dalında yay için hafif/kısa ve ağır/uzun atış kullan. Arbalette ilk saldırı doldurur, ikinci tetik ateş eder. Ok ve arbalet oku çantadan harcanır. Cast sırasında yön sabitlenir. Ayarlar menüsündeki beş ses seviyesi cihazda saklanır.

Düşük profille sınırlı SwiftShader A/B için `ABYSS_PERF_LOW_ONLY=1` kullanılabilir. `ABYSS_RECORD_COMBAT=1 npm run test:combat-browser` yalnız test hesabı ve sahnesiyle FPS/TPS yay oynanışını WebM olarak kaydeder.
