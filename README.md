# DUN & DUN: ABYSS

**0.1.0-alpha.1** · Kül Mahzeni, Türkçe arayüzlü gerçek zamanlı 3D savaş ve sanat laboratuvarı. `Oyuna Gir` ve `Grafik Laboratuvarı` aynı yerel sahneyi açar. Multiplayer menüsü 1–4 oyunculu hareket odasına girer. Karakterler ve Dünyalar geliştirme aşamasındadır.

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
CHROMIUM_PATH=/usr/bin/chromium npm run test:browser
```

Test sunucusu bağımsız bir geçici port kullanır. Tarayıcı testi varsayılan olarak Chromium SwiftShader ile tekrarlanabilir yazılım render’ı kullanır. Görselleri ve ölçümleri `reports/` altına yazar. `npm run record:gameplay` iki tarayıcılı oda kontrolünü çalıştırır ve oynanış WebM’i alır. Oyun istemcisi normal tarayıcının WebGL sürücüsünü kullanır.

## Kontroller

| PC | İşlev |
| --- | --- |
| WASD, Shift | Hareket, sprint |
| Fare, isteğe bağlı Fareyi yakala | Kamera |
| Sol tık, F veya Shift + sol tık | Hafif, ağır saldırı |
| Sağ tık basılı, R | Blok, parry |
| Space | Dodge |
| Q | İlk hedef, sıradaki hedef, kilidi aç |
| E | Altını topla |

Android yatay konumda sol joystick, sağ sahne alanını sürükleme ve sağdaki savaş düğmelerini kullan. Aynı anda birden fazla temas alınır. Bağlantı odasını iki ayrı sekmede aynı oda koduyla dene. Odaya giren avatarlar sunucu konumlarını gösterir.

## Render

1. Render Dashboard’da **New → Web Service** seç. Depo olarak `sarsiss12-dot/Dun-dun` ve branch olarak `codex/abyss-foundation-art0` seç. Root Directory boş kalsın.
2. Service Name `dun-and-dun-abyss`, Runtime **Node**, Region **Frankfurt**, Instance **Free**. Environment'a `NODE_VERSION=22.22.0` ve `NPM_CONFIG_INCLUDE=dev` ekle. Bu ayar build sırasında TypeScript ve Vite’ı kurar.
3. Build Command `npm ci && npm run build`, Start Command `npm start`, Health Check Path `/health`. İstersen aynı değerler için repodaki `render.yaml` dosyasını belirterek Blueprint kullan.
4. Deploy sonrası HTTPS sayfasını ve `/health` yanıtını aç. Aynı oda koduyla iki sekmede hareketi sına. Sunucu Render’ın `PORT` değerini kullanır ve `0.0.0.0` üzerinde dinler. Tarayıcı HTTPS üzerinden `wss://<servis>/ws` kullanır.
5. Sunucu oda durumu bellektedir. Tarayıcı tercihleri IndexedDB’dedir. Render diski üzerinde kalıcı karakter veya dünya kaydı tutulmaz.

Servis bu teslimat kapsamında oluşturulmadı.

## Codex Cloud

Eski statik HTML serve ve setup komutlarını yeni dal için aşağıdaki değerlerle değiştir. Ortam düzenleyicisinde repo dalını seçemiyorsan kurulumdan önce çalışma ağacında `git fetch origin` ve `git switch codex/abyss-foundation-art0` çalıştır.

- Node çalışma zamanı 22.16+ (Render ile eşleştirmek için 22.22.0).
- Setup `npm ci`. Test `npm run typecheck && npm test`.
- Production preview `npm run build && PORT=3000 npm start`.
- Tarayıcı QA Chromium erişimi gerektirir. Yürütülebilir dosya farklıysa `CHROMIUM_PATH` ver. Ortam yalnız SSH portalı sağlıyorsa, HTTP Previews üzerinden 3000/TCP ekleyip oturuma uygula.
- [Sonuç raporu](reports/P0-P1-RESULT.md) · [Tasarım](docs/GAME_DESIGN.md) · [Mimari](docs/ARCHITECTURE.md) · [Yol haritası](docs/ROADMAP.md).
