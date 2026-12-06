# INVENTORY-WINDOW0 · Sonuç

Envanter panelini taşınabilir ve yeniden boyutlandırılabilir yapan istemci prototipi. Kapsam yalnız envanter görünümleri, sunucu/protokol/kayıt biçimleri değişmedi.

## Taban, dal ve sürüm

| Alan | Değer |
| --- | --- |
| Görev | `tasks/inventory-window0` · `prompts/INVENTORY-WINDOW0.md` · görev commit'i `62456ae8d5cd24111ecde18fcebd16e221e8bc55` · blob `d53e9c5c…` · 8 bölüm + `INVENTORY-WINDOW0-END-8` doğrulandı |
| Taban | `codex/abyss-multiplayer-creator0` HEAD `e92db0f2be1eef8ab184898f8f73dfef0c3286e3` (Alpha.13, `0.1.0-alpha.13`) |
| Uygulama dalı | `claude/abyss-inventory-window0` (tabandan, otomatik rebase yok) |
| HEAD | Son ürün kodu commit'i `10f0f46`. Bu rapor ve kanıt dosyaları dalın sonraki commit'inde; güncel dal HEAD'i `git log origin/claude/abyss-inventory-window0` ile görülür. |
| Değişmeyenler | Ürün sürümü 0.1.0-alpha.13, protokol 8, dungeon jeneratör 6, arşiv 2, SQLite 3, PostgreSQL 1, tercih 5 (`dun-abyss` v1 `preferences/current`), `render.yaml`, package |

## Dosyalar

| Dosya | Değişiklik |
| --- | --- |
| `client/ui/panel-layout.ts` | Yeni. Saf geometri (`availableArea`, `clampRect`, `moveRect`, `resizeRect`, `normalizeRect`, `denormalizeRect`, `parseLayout`), `layoutStore` (localStorage + bellek yedeği, capture'da disk yok) ve `PanelLayout` denetleyicisi (`attach`/`detach`/`reset`/`dispose`). |
| `client/main.ts` | Tek `inventoryLayout` örneği; yerel sefer çantası `showModal` sonrası `attach`; RpgPanel ve OnlineEconomy'ye `layout` bağlanır. |
| `client/ui/rpg-panel.ts` | `render()` sonunda yalnız `gear` görünümü `attach`, diğer tüm görünümler `detach`. |
| `client/ui/online-economy.ts` | `inventory()` sonunda yalnız `gear`/`expedition` `attach`, diğer istasyonlar `detach`; `showPeers` ve `meeting` (takas) `detach`. |
| `client/ui/style.css` | `.panel-layout` başlık/tutamaç kuralları, güvenli alan probu. Varsayılan dialog kurallarına dokunulmadı. |
| `tests/panel-layout.test.ts` | 7 birim testi. |
| `tests/inventory-window-browser.mjs` | Üretim build tarayıcı kabul testi. |

## Envanter yolları

| Yol | Giriş (gerçek UI) | Durum |
| --- | --- | --- |
| Yerel ekipman | Menü → Gezginler → Ekipman | Doğrulandı |
| Yerel sefer çantası | Yerel sefer → H | Doğrulandı |
| Geçici online sefer çantası | Geçici oda → kamp → portal → H | Doğrulandı |
| Doğrulanmış (SQLite) online sefer çantası | Doğrulanmış profil/dünya → kamp → portal → H | Doğrulandı |
| Online `gear` servisi | Tabanda istemci UI girişi yok | Kod yolu bağlı, UI ile doğrulanamadı |

Online `gear` notu: protokolde `service:'gear'` var ve `OnlineEconomy.inventory('gear')` aynı ekipman günlüğünü çizer. Ancak Alpha.13 istemcisinde bu servisi açan buton veya tuş yok. Kampta ekipman ekranı Demirci istasyonu (`smith`) üzerinden açılır ve görev bunu ayrı kapsam sayar. Yeni giriş noktası eklemek kapsamı genişleteceği için eklenmedi. Bu yolu WS/fixture ile açıp “tüm UI doğrulandı” denmedi.

## Depolama ve yalıtım

- Anahtar `dun-abyss:panel-layout:inventory:1`, localStorage. Değer `{"v":1,"x","y","w","h"}`.
  - `w`/`h` kullanılabilir alanın oranı. `x`/`y` panelin yanındaki boş alanın oranı, böylece sağa yaslı panel başka ekranda da sağa yaslı kalır.
- Yüklemede doğrula, normalize et, sınırla. Bozuk JSON, eski/yanlış sürüm, eksik alan, negatif/NaN/sonsuz/aralık dışı değer varsayılana düşer.
- Depolama hatası (kapalı, kota, SecurityError) bellek yedeğine geçer, UI çalışmaya devam eder.
- Yazma yalnız başarılı pointerup sonunda olur (klavye ok adımı da tek hareket sayılır); pointermove başına disk yazımı yok.
  - Yeniden sınırlama (küçük ekran, dikey, tam ekran) kaydı ezmez. Büyük ekran tercihi yeni bir hareket olmadan korunur.
- `?capture` (persist=false) kipinde diske hiç dokunulmaz (birim + tarayıcı).
- “Varsayılana dön” yalnız bu anahtarı siler ve satır içi rect'i kaldırır.
- IndexedDB `dun-abyss`/`preferences/current`, RPG arşivi, SQL ve ağ formatları değişmedi (tarayıcıda önce/sonra eşit).
- Sunucuya senkron yok.

## Yerleşim, sınırlar ve giriş yaklaşımı

- **Varsayılan.** Kayıtlı yerleşim yoksa Alpha.13 CSS rect'i aynen kalır; denetleyici satır içi stil yazmaz. Başlıkta yalnız taşıma tutamacı ve pasif “Varsayılana dön”, sağ altta boyut tutamacı görünür. Taban ölçümü aşağıda.
- **Özel rect.** Modal `<dialog>` top layer'da ve `position:fixed` kalır. Yalnız `left/top/width/height` ile `margin:0`, `max-*:none` satır içi verilir. `showModal`, backdrop, Escape, odak, Kapat ve oyun girişini engelleme davranışı değişmedi.
- **Sınırlar.**
  - Alan `visualViewport` boyutundan `env(safe-area-inset-*)` ve 8 px kenar boşluğu çıkarılarak bulunur.
  - Minimum min(320×220, alan); 740×360'ta alan 724×344.
    - Gerekçe: 220 px yükseklik başlık + bir eşya kartı sırası + kaydırma için yeterli, 320 px genişlik tek sütun kart ve Kapat/Varsayılana dön için yeterli.
  - Maksimum alanın tamamı. Negatif veya NaN boyut üretilmez (birim testleri).
- **Hareketler.**
  - Başlıktaki boş alandan veya görünür `⠿` tutamacından taşıma; yalnız sol fare tuşu veya birincil parmak.
  - Buton/input/select/link/label/summary/output ve `[tabindex]` üzerinde hareket başlamaz.
  - Sağ alt 44×44 CSS px boyut tutamacı `nwse-resize` imleci ile. Köşeden 8 px dışarı taşar, böylece içerik ve kaydırma çubuğunun yalnız köşesini kaplar.
  - Eşik 6 px. Aktif tek `pointerId`, yakalama dialog öğesinde (`setPointerCapture`).
    - Bu sayede içerik yeniden çizilip tutamaç DOM'dan çıksa da hareket sürer.
  - `pointerup` kaydeder. `pointercancel`, `lostpointercapture`, `blur`, `visibilitychange`, dialog `close`, `fullscreenchange`, `resize`, `orientationchange` ve visualViewport resize hareketi kaydetmeden iptal eder ve son rect'e döner.
  - Hareket sonu sentetik click yakalama aşamasında bastırılır.
- **Yan etkiler.**
  - `touch-action:none` yalnız başlık ve tutamaçlarda; içerik dokunmayla kaydırılır.
  - Rect güncellemesi tek `requestAnimationFrame` ile yapılır. Liste yeniden kurulmaz, ağ isteği ve Three.js resize olmaz.
  - Dinleyiciler dialog başına bir kez delege edilir; pencere dinleyicileri tek `AbortController` altındadır.
- **Klavye.** Odaklı tutamaçta ok tuşları 10 px (Shift 40 px) taşır veya boyutlandırır. `aria-label` ve `:focus-visible` çerçevesi var.

## Testler

Ortam: Node 22.23.5, Chromium (Playwright 1.65.1) ANGLE SwiftShader, headless. Fiziksel Android/WAN yok.

### Taban ve birim

| Komut | Taban `e92db0f` | Dal |
| --- | --- | --- |
| `npm run typecheck` | geçti | geçti |
| `npm test` | 289/289 | 296/296 (7 yeni: `tests/panel-layout.test.ts`) |
| `npm run build` | geçti | geçti |

Birim kapsamı: alan/inset/kenar boşluğu, min/maks ve min(hedef, alan), 1×1 ve 0×0 dahil küçük viewport, NaN/sonsuz giriş, taşıma/köşe boyutlandırma çapası, normalize gidiş-dönüş ve sağa yaslı kalma, bozuk kayıt (13 biçim), depolama hatasında bellek yedeği, yalnız kendi anahtarını silen reset, capture kipinde disk yok.

### Tarayıcı kabulü: `tests/inventory-window-browser.mjs`

`ABYSS_BASELINE_DIR=<Alpha.13 build> node tests/inventory-window-browser.mjs` → **109 kontrol, sayfa hatası 0, çıkış 0**. Ham kanıt: [`reports/inventory-window0-browser.json`](inventory-window0-browser.json).

| Bağlam | Giriş | Kapsam |
| --- | --- | --- |
| Yerel 844×390 (Pixel 7 dokunma) | CDP touch | Ekipman + sefer çantası, tam set |
| Yerel 1280×720 masaüstü | fare | Ekipman + sefer çantası, tam set |
| Yerel 740×360, 915×412 dokunma; 960×540 dar masaüstü | touch / fare | Ekipman: taban rect, taşı/boyutla, kenar, min/maks, kaydırma, diğer görünüm, Escape/yeniden aç, reset |
| Geçici online 844×390 | CDP touch, `?capture` (persist=false) | Sefer çantası tam set, Demirci görünümü |
| Doğrulanmış SQLite online 1280×720 | fare, `?capture&persist` | Sefer çantası tam set, Demirci ve takas listesi görünümü |

Tam set:
- Hareket ve sınırlar:
  - 6 px altı dokunuşta hareket ve yazma yok.
  - Başlıktan ve `⠿` tutamacından taşıma.
  - Köşeden boyutlandırma.
  - Dört kenar ±5000 px.
  - Minimum 320×220, maksimum alanın tamamı.
  - Minimum boyutta içerik kaydırma (dokunma sürüklemesi / fare tekerleği); panel kıpırdamaz.
- Kesinti ve iptal:
  - pointercancel (dokunma) ve lostpointercapture (fare) kaydetmeden geri döner.
  - İkinci parmak paneli sürüklemez; birincil olmayan parmak hareket başlatamaz.
  - Hareket ortasında `blur` iptal eder.
- Yeniden sınırlama:
  - 600×300, dikey ve 360×240'ta panel alan içinde kalır ve Kapat hit-test geçer.
  - Yataya dönüşte kayıtlı rect ±2 px geri gelir; yazma yok.
- Tekrar ve kalıcılık:
  - 12 hızlı hareket, hareket başına tam bir yazma.
  - Escape → yeniden aç; yerel yollarda reload ile rect korunur.
  - 20 aç/kapa sonrası sızıntı yok (aşağıda).
  - Varsayılana dön.
- Durum karşılaştırması (önce/sonra eşit):
  - Oyuncu x/z/facing/action/hp/gold, omuz yaw'ı, kamera kipi ve kilit, yerel tick, koşu loot/drop sayısı.
  - RPG arşivi (çanta kimlik/miktar, XP, altın, ekipman) ve `prefs/current`.
  - Online: ping/input dışında WS mesaj türü sayıları değişmez; hareketler hiç komut üretmez.

Ek senaryolar:
- Yerel ekipmanda hareket sürerken gerçek UI ile “Kuşan”: liste yeniden çizilir, aktif rect ve tutamaçlar korunur, hareket tamamlanır, ekipman arşive yazılır.
- Online'da Demirci'de gerçek “Çıkar” ile çantaya eşya alınır. Seferde gerçek “Yere bırak → Bırakmayı onayla” sunucudan `economy-result` + `inventory` paketi getirir.
  - Dokunma kipinde bu hareket ortasında olur: aktif rect ve tutamaç sayısı korunur.
  - Masaüstünde kayıtlı rect korunur.
- Yerel ekipmanda kaydedilen yerleşim sefer çantasında aynen açılır (tek mantıksal yerleşim).
- Tam ekran: uygulama ayarlarından tam ekrana girilir, çanta tam ekranda açılır ve tutamaçlar hit-test geçer. Hareket ortasında tam ekrandan çıkış hareketi iptal edip rect'i geri getirir.
- Normal akış sürer: gerçek onaylı “Yere bırak” çalışır.
- Joystick (dokunma) veya W (klavye) basılıyken H ile çanta açılıp kapanınca oyuncu 0,6 s boyunca 0,02 birimden fazla kaymaz (takılı giriş yok).
- Diğer görünümler eski rect'te ve tutamaçsız kalır, satır içi stil yoktur: yerel Gezginler (taban ±2 px), Sınıf ağacı, online Demirci (taban ±2 px), doğrulanmış takas listesi.

Varsayılan rect, Alpha.13 tabanı ile aynı build akışında ölçüldü (`ABYSS_BASELINE_DIR`); x, y, genişlik, yükseklik CSS px:

| Görünüm | Alpha.13 | Dal (kayıt yok) |
| --- | --- | --- |
| Yerel ekipman 844×390 | 19, 10, 806, 370 | 19, 10, 806, 370 |
| Yerel ekipman 1280×720 | 130, 13.3, 1020, 693.5 | 130, 13.3, 1020, 693.5 |
| Yerel ekipman 740×360 | 19, 10, 702, 340 | 19, 10, 702, 340 |
| Yerel ekipman 915×412 | 19, 10, 877, 392 | 19, 10, 877, 392 |
| Yerel ekipman 960×540 | 19, 10, 922, 520 | 19, 10, 922, 520 |
| Online sefer çantası geçici 844×390 | 19, 51, 806, 288 | 19, 51, 806, 288 |
| Online sefer çantası doğrulanmış 1280×720 | 130, 232.2, 1020, 255.7 | 130, 232.2, 1020, 255.7 |
| Yerel sefer çantası 844×390 / 1280×720 | 19, 50.1, 806, 289.8 / 130, 219.8, 1020, 280.5 | reset sonrası ±2 px eşit |

20 aç/kapa sızıntı ölçümü (ilk → son):

| Yol | Dinleyici (window+document+dialog) | Panel + yerleşim düğümü | Belge düğümü | Prob | rAF bekleyen |
| --- | --- | --- | --- | --- | --- |
| Yerel çanta 844×390 | 46 → 46 | 106 → 106 | 629 → 629 | 1 | 1 → 1 |
| Yerel çanta 1280×720 | 46 → 46 | 106 → 106 | 629 → 629 | 1 | 1 → 1 |
| Online geçici 844×390 | 47 → 47 | 45 → 45 | 594 → 594 | 1 | 1 → 1 |
| Online doğrulanmış 1280×720 | 47 → 47 | 45 → 45 | 608 → 608 | 1 | 1 → 1 |

Bekleyen tek rAF sahnenin kendi döngüsüdür. Bir ara koşuda belge düğümü 605 → 608 oynadı, dinleyici ve panel düğümü sabitti. Bu yüzden belge toplamı sınıf bazlı farkla kaydedilir, onaylanan ölçüt panel ve yerleşim düğümleridir. Son koşuda fark boş.

### Kabul sırasında bulunan ve düzeltilen hatalar

- **Kaydırma.** Özel rect altında ekipman görünümünde fare tekerleği kaydırmıyordu. Sebep: `.rpg-fields` taşmayan bir `overflow:auto` + `overscroll-behavior:contain` kabıydı. Özel rect'te tek kaydırıcı dialog yapıldı (`a2b119d`).
- **Dar başlık.** Dar özel genişlikte başlık iki satıra kırılıyor ve butonların yanında birkaç px boşluk kalıyordu; dokunma ayarı bu boşluğu butona yapıştırıyordu. Özel rect'te başlık tek satır ve üç nokta ile kısaltılır (`10f0f46`).

Test kararlılığı için yapılan düzeltmeler ürün davranışını değiştirmez:
- Kamp yürüyüşüne ara nokta.
- SQLite worker hazır olana kadar `/health` beklemesi.
- `lostpointercapture` ve `fullscreenchange` olaylarının Chromium'daki gecikmeli teslimini bekleme.

### Regresyon (dal `10f0f46` build)

| Test | Sonuç | Not |
| --- | --- | --- |
| `npm run test:browser` | geçti | |
| `npm run test:rpg` | geçti | |
| `npm run test:camera` | geçti | |
| `npm run test:coop` | geçti | |
| `npm run test:lobby` | geçti | |
| `npm run test:storage` | geçti | |
| `npm run test:expedition` | geçti | |
| `npm run test:economy` | geçti | |
| `node tests/alpha7-fullscreen.mjs` | geçti | |
| `node tests/alpha9-touch-browser.mjs` | geçti | |
| `node tests/alpha9-rpg-ui.mjs` | geçti | |
| `node tests/alpha12-compare-ui.mjs` | geçti | |
| `npm run test:profile` | **taban flake** | Dal: 3 koşuda 1 geçti / 2 kaldı. Taban `e92db0f`: 4 koşuda 1 geçti / 3 kaldı. Hepsi aynı hata: “Abyss station navigation timeout” (kamp istasyonuna klavyeyle yürüme). Envanter paneli o adımda açık değil. |
| `node tests/alpha13-multiplayer-browser.mjs` (geçici ve `ABYSS_ALPHA13_VERIFIED=1`) | **taban başarısız** | 740×360 mini harita/joystick çakışma assert'i (satır 145). Tabanda aynı rect'lerle (`map` 17,202,90×65 · `joystick` 31.8,250,74×74) başarısız; yeni hata değil. Gevşetilmedi. |

Yeni hata yok. Regresyon koşularının üzerine yazdığı eski kanıt dosyaları git ile geri alındı.

## Görseller

`reports/screenshots-inventory-window0/`:
- Önce (Alpha.13 tabanı): `before-local-gear-844x390`, `before-local-gear-1280x720`, `before-local-bag-*`, `before-online-expedition-*`.
- Sonra: `after-default-*`, `after-moved-*`, `after-reset-*`.

Video kaydedilmedi; kanıt PNG ve ham JSON'dur.

## Bilinen sınırlar

- Fiziksel Android, gerçek multitouch ve WAN yok.
  - Dokunma Chromium `Input.dispatchTouchEvent` emülasyonudur (Pixel 7 profili, ANGLE SwiftShader).
  - `blur` olayı `window.dispatchEvent` ile, yakalama kaybı `releasePointerCapture` ile tetiklendi.
  - Hareket sırasında yeniden çizimi başlatan eşya tıklaması (kuşan, yere bırak onayı) dokunma kipinde öğeye programatik `click` ile verildi. Hareketin kendisi gerçek pointer girdisidir.
- Online `gear` servisi için istemci giriş noktası yok (yukarıda).
- Kamera konumu menü ve boşta sahnede zamanla kendiliğinden kayıyor. Karşılaştırma omuz yaw'ı, kamera kipi ve kilit ile yapıldı. Capture API kamera pitch'i vermiyor.
- Tam ekran testi: uygulamanın ayarlar düğmesiyle tam ekrana girip paneli tam ekranda açma ve hareket ortasında `document.exitFullscreen()`. Headless Chromium'da tam ekran viewport boyutunu değiştirmez.
- Online kayıt kalıcılığı için ayrı yeniden yükleme yapılmadı; aynı anahtar ve kod yolu yerel yeniden yüklemede doğrulandı.

## Diğer panellere yayma önerisi

1. Her panel kendi kalıcı kimliğini alsın (`dun-abyss:panel-layout:<id>:1`) ve kendi `PanelLayout` örneğini kullansın. Tüccar/takas gibi ortak dialoglarda görünüm başına `attach`/`detach` aynı kalıp.
2. Önce kısa ve sabit içerikli paneller (ayarlar, depo), sonra istasyonlar (tüccar, demirci, eğitim). Takas ve Creator en son: Creator'ın kendi grid yüksekliği var, takasın onay akışı hassas.
3. HUD düzenleyicisinin normalize konum modeli ile birleştirme, Preferences v6 gerektirir; o zaman ayrı göç ve kullanıcı onayı gerekir.
4. Her panel için bu testteki kabul akışının küçük bir kopyası: varsayılan rect = taban, hareket, iptal, sızıntı, diğer görünüm.
