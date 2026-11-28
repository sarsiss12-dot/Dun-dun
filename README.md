# DUN & DUN: ABYSS

**0.1.0-alpha.4** · Türkçe 3D Soulslike prototipi. Ana menüde Karakterler’e gir ve üç yuvadan birini seç. Altı ırktan bir karakter yarat ve bağımsız bir dünya kaydet. Seçili karakter olmadan Oyuna Gir solo Kül Mahzeni’ni açar. Grafik Laboratuvarı Painted Fantasy Grimdark B, deneysel A/C ve üç kök görünümü sunar. Prosedürel Keşif ile bir seed seçip yeni mahzene in. Multiplayer menüsünden 1–4 kişilik otoriter savaş odası aç veya kodla katıl. TPS varsayılandır ve oyun sırasında FPS’ye geçilebilir.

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
npm run test:soak
npm run test:dungeon
```

Test sunucusu bağımsız bir geçici port kullanır. Tarayıcı testi varsayılan olarak Chromium SwiftShader ile tekrarlanabilir yazılım render’ı kullanır. Görselleri ve ölçümleri `reports/` altına yazar. Eş koşullu sürüm karşılaştırması için alpha.3 çalışma ağacında production build al ve `ABYSS_BASELINE_DIR=/mutlak/alpha3/yolu npm run test:performance` çalıştır. `npm run record:gameplay` iki tarayıcılı oda kontrolünü çalıştırır ve oynanış WebM’i alır. Oyun istemcisi normal tarayıcının WebGL sürücüsünü kullanır.

## RPG ve kayıtlar

Dünyalar ekranından Kısa, Normal veya Uzun rota, biyom, zorluk ve iki yükseklik seviyesi seçilebilir. Normal ve Uzun rotada Mezar Muhafızı çıkışı korur. Seçili karakterle kayıtlı dünya açıldığında XP, yeni altın ve taşınan ganimet sefer sonunda tek işlemde kaydedilir. Sefer başarıyla biterse yeni altının tamamı, ölümle biterse yarısı aktarılır. Ardından gezgin Abyss’e döner. Portal, ortak depo, tüccar, ekipman tezgâhı ve SP eğitim noktası E ile açılır.

Kayıtlar yerel IndexedDB’de tutulur. Çevrimdışı JSON arşivi dışa ve içe aktarılabilir. İçe aktarma mevcut yerel arşivin yerini alır ve önceki sürüm geri dönüş için saklanır. Co-op misafir XP’si ve oda ilerlemesi geçicidir. Bir karakterin kök mesleği online avatarı seçebilir, yerel XP, altın ve eşyalar sunucu ekonomisine taşınmaz.

## Kontroller

| PC | İşlev |
| --- | --- |
| WASD, C, Shift | Hareket, yürüyüş, sprint |
| Fare, isteğe bağlı Fareyi yakala | Kamera |
| Sol tık, F veya Shift + sol tık | Hafif, ağır saldırı |
| Sağ tık basılı, R | Blok, parry |
| Space | Dodge |
| Q | İlk hedef, sıradaki hedef, kilidi aç |
| E | Altın al, kapı/sandık/açık çıkışla etkileş |
| V | TPS/FPS değiştir. Ayarlardan yeniden eşle |
| U | Tam ekranı değiştir |

Android birincil platformdur ve mobil oynanış yatay ekrandadır. Sol joystick hareketi, sağ sahneyi sürüklemek kamerayı kontrol eder. Saldırıya dokunarak hafif, basılı tutarak ağır vur. Savunmayı basılı tutarak blok yap, kısa dokunuşla parry dene. Hedef kilidi ve dodge için ayrı tuşlar bulunur. Ganimet yakındayken etkileşim tuşu belirir. **Ayarlar → Mobil HUD düzeni** ekranında kontrolleri sürükleyebilir, boyut, opaklık, HUD ölçeği ve görünürlüğü ayarlayabilirsin. Parlaklık, kamera hassasiyeti, sarsıntı ve titreşim tercihleri Ayarlar’da bulunur. Joystick deadzone, her düğmenin boyutu/opaklığı ve ayrı FPS/TPS düzeni Ayarlar’da seçilebilir. Ana menüden veya oyun ayarlarından Tam ekran kullan. Android Chrome destekliyorsa yatay kilit denenir. Uygulamayı yükle cihazın kurulum akışını açar veya tarayıcı menüsünü gösterir.

Co-op için bir oyuncu oda kurar, diğerleri kod ile katılır. Herkes hazır olduğunda ev sahibi başlatır. Sunucu düşman, hasar, nesne ve ganimet durumunu yönetir. Kopan bağlantı yaklaşık 30 saniye içerisinde yeniden bağlanmayı dener. Oyun sürerken kamera ve grafik tercihlerini yerel olarak değiştirebilirsin.

## Render

1. Render Dashboard’da mevcut **dun-and-dun-abyss** Web Service ayarlarında `sarsiss12-dot/Dun-dun` deposuna bağlı dalı `codex/abyss-rpg-foundation0` olarak seç. Root Directory boş kalsın.
2. Service Name `dun-and-dun-abyss`, Runtime **Node**, Region **Frankfurt**, Instance **Free**. Environment'a `NODE_VERSION=22.22.0` ve `NPM_CONFIG_INCLUDE=dev` ekle. Bu ayar build sırasında TypeScript ve Vite’ı kurar.
3. Build Command `npm ci && npm run build`, Start Command `npm start`, Health Check Path `/health`. İstersen aynı değerler için repodaki `render.yaml` dosyasını belirterek Blueprint kullan.
4. Deploy sonrası HTTPS sayfasını ve `/health` yanıtını aç. `version=0.1.0-alpha.4` ve `protocol=3` beklenir. İki sekmede aynı odayı aç, hazır olup ortak bir kırılabilir nesne ve ganimeti doğrula. Sunucu Render’ın `PORT` değerini kullanır ve `0.0.0.0` üzerinde dinler. Tarayıcı HTTPS üzerinden `wss://<servis>/ws` kullanır.
5. Sunucu oda durumu bellektedir. Tarayıcı tercihleri ve solo RPG arşivi ayrı IndexedDB veritabanlarında tutulur. Render diski üzerinde kalıcı karakter veya dünya kaydı tutulmaz.

Alpha.4 yapılandırması repoda hazır. Mevcut Render servisinde dalı seçip deploy ettikten sonra canlı HTTPS/WSS testini yap. Free yeniden başlatması RAM’deki odaları sonlandırır.

## Codex Cloud

Eski statik HTML serve ve setup komutlarını yeni dal için aşağıdaki değerlerle değiştir. Ortam düzenleyicisinde repo dalını seçemiyorsan kurulumdan önce çalışma ağacında `git fetch origin` ve `git switch --track origin/codex/abyss-rpg-foundation0` çalıştır.

- Node çalışma zamanı 22.16+ (Render ile eşleştirmek için 22.22.0).
- Setup `npm ci`. Test `npm run typecheck && npm test`.
- Production preview `npm run build && PORT=3000 npm start`.
- Tarayıcı QA Chromium erişimi gerektirir. Yürütülebilir dosya farklıysa `CHROMIUM_PATH` ver. Ortam yalnız SSH portalı sağlıyorsa, HTTP Previews üzerinden 3000/TCP ekleyip oturuma uygula.
- [Alpha.4 sonuçları](reports/ALPHA4-SUMMARY.md) · [Alpha.3 sonuçları](reports/ALPHA3-SUMMARY.md) · [P2 sonuç raporu](reports/P2-RESULT.md) · [P0/P1 arşiv raporu](reports/P0-P1-RESULT.md) · [Tasarım](docs/GAME_DESIGN.md) · [Mimari](docs/ARCHITECTURE.md) · [Yol haritası](docs/ROADMAP.md).
