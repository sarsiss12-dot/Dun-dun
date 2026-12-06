# INVENTORY-WINDOW0 · Sonuç

Envanter panelini taşınabilir ve yeniden boyutlandırılabilir yapan istemci prototipi. Kapsam yalnız envanter görünümleri, sunucu/protokol/kayıt biçimleri değişmedi.

## Taban, dal ve sürüm

| Alan | Değer |
| --- | --- |
| Görev | `tasks/inventory-window0` · `prompts/INVENTORY-WINDOW0.md` · görev commit'i `62456ae8d5cd24111ecde18fcebd16e221e8bc55` · blob `d53e9c5c…` · 8 bölüm + `INVENTORY-WINDOW0-END-8` doğrulandı |
| Taban | `codex/abyss-multiplayer-creator0` HEAD `e92db0f2be1eef8ab184898f8f73dfef0c3286e3` (Alpha.13, `0.1.0-alpha.13`) |
| Uygulama dalı | `claude/abyss-inventory-window0` (tabandan, otomatik rebase yok) |
| HEAD | `__HEAD__` |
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

__TESTS__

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
