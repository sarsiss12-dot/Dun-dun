# DUN & DUN: ABYSS · Alpha.9

- Depo `sarsiss12-dot/Dun-dun`. Taban `codex/abyss-rpg-balance0` ve `90dfcb763f6ebac6ef5edea477b9820d516da9a6`. Önceki işlevsel checkpoint `0b6aeada7433821f88155092c9b8f05608fa6a2d`.
- Geliştirme ve Render hedef dalı `codex/abyss-immersion-polish0`. Son işlevsel commit `85a9930706d939789e8c11af1a12a501b33999c0`. [Alpha.8 tabanlı taslak PR #9](https://github.com/sarsiss12-dot/Dun-dun/pull/9)
- Sürüm `0.1.0-alpha.9`. Ağ 7, dungeon 6, yerel arşiv 2, SQLite 3, PostgreSQL 1 ve istemci tercih şeması 5.
- `tasks/alpha9:prompts/ALPHA9.md` baştan sona okundu. 1–27 sıralı bölüm ve son satır `ALPHA9-END-27` doğrulandı. Blob `f547de2f43cc51ce66aa3d5aef80d81ff1fd81fe`. [Görev kaynağı](https://github.com/sarsiss12-dot/Dun-dun/blob/tasks/alpha9/prompts/ALPHA9.md)

## Oyuncunun göreceği değişiklik

Çanta ve ekipman artık yan yana. Eğitim kartı bir puanın gerçek etkisini gösteriyor. Üç kök sekmeli 66 düğüm, sınıf geçiş koşulları ve eski yetenekler sırayla incelenebiliyor. Yerel ve ortak Abyss rota kartları biyom, zorluk ve olası ödül bilgisini gösteriyor. Yeni profilde Hibrit joystick, FPS/TPS geçişinde 220 ms yumuşama, ceset ve ganimet için ayrı yaşam döngüsü etkin. Cüce ve ork yeni oranlarla çiziliyor. [RPG ekranları](screenshots-alpha9/ui/) · [Joystick klibi](alpha9-joystick.webm) · [Kamera klibi](alpha9-camera-motion.webm) · [Ölüm ve ganimet klibi](alpha9-death-loot.webm)

## Görev kapsamı

| Bölüm | Durum | Uygulama ve kalan iş |
| ---: | --- | --- |
| 1 | Doğrulandı | Uzak taban SHA eşleşti. Yeni işlevsel checkpoint ve taslak PR açıldı. |
| 2 | Doğrulandı | Alpha.8 temiz Node 22.22.0 kurulumu, typecheck, build, 222 birim ve yerel co-op/depolama. 33 maddelik önceki kapsam aşağıda eşlendi. |
| 3 | Korundu | Otoriter co-op, altı ırk, 66 sınıf, 141+6 yetenek, aynı ekipman ve ödül kuralları. Dış asset ve ücretli kaynak eklenmedi. |
| 4 | Kısmi | Aynı kayıtla RPG ekranları, iki saha seed'i v5/v6 ve aynı Creator kadrajı A/B. Yeni fiziksel oyuncu gözlemi yok. |
| 5 | Kısmi | Ortak SVG ikonları ve RPG günlüğü. Her becerinin bağımsız elle ayrıştırılmış ikonu ve tam fiziksel UI matrisi açık. |
| 6 | Kısmi | Gerçek slot/kapasite, affix, dayanıklılık, drop/satış onayı, 100 depo ve takas. Tam hasar kıyası ve daha geniş nadir ekipman görselleri açık. |
| 7 | Doğrulandı | Altı stat, gerçek önce/sonra farkı, 1 SP maliyeti, çift girişte tek yerel artırma. |
| 8 | Kısmi | Üç kök sekmesi, 66 düğüm, bağlantı, zoom, seçili detay ve ayrı ilerleme onayı. Pinch ve tam rütbe etkisi tablosu açık. |
| 9 | Kısmi | Biyom ve gerçek risk/ödül kartları, mevcut portal ve istasyonlar. Yeni NPC diyalog ağı açık. |
| 10 | Kısmi | Simgeli kaynaklar, XP, gerçek ganimet, kompakt palet ve ayarlara taşınan performans paneli. Tüm pickup/revive efektleri ve yerleşim matrisi açık. |
| 11 | Kısmi | Ölçülmüş altı rig, cüce başı/kas hacmi, orkun boyun/diş/silüeti. Bütün ekipman ve ışıkta saha kabulü açık. |
| 12 | Kısmi | Önceki gerçek skinning testleri ve 40 aktör idle CPU ölçümü. Tam giyim ağırlıkları, tüm retarget ve FPS kırpma açık. |
| 13 | Kısmi | Yerel/online Creator, eş ölçek, silah gizleme ve 36 aynı kadraj. Mevcut karakterin kozmetik düzenlemesi açık. |
| 14 | Kısmi | Daha yakın omuz, farklı düşey/yatay takip, hızlı daralma ve yavaş açılma. Telefonda hareket hissi ve uzun merdiven açık. |
| 15 | Kısmi | FPS göz yüksekliği, yumuşak 220 ms geçiş, geri alma, 100 birim geçişi, 100 hızlı Chromium geçişi ve dört render frekansı. Tüm silah ve uzuv kombinasyonları açık. |
| 16 | Doğrulandı / saha | Üç kip, 20 nötr yeniden dokunma, üç eşzamanlı pointer, blur/iptal ve v4 yerleşim migration otomasyonda geçti. |
| 17 | Kısmi | Yere yerleşme, dekoratif silah, 17,5 sn model temizliği, aynı bağımsız ganimet. Çok katlı 80 ceset ve tüm tipler açık. |
| 18 | Kısmi | Özgün meşale formu ve malzeme/dekor revizyonu, altı biyom, 8.000 graph ve 10 sahne. Yeni fiziksel yapı ve uçurum görevleri açık. |
| 19 | Kısmi | 20 tam ekran çevrimi, normal/hit test, üç yatay boyut, portre, PWA manifest ve fullscreen online istasyon. Fiziksel standalone açık. |
| 20 | Kısmi | 48 eş koşullu sunucu örneği, 40 rig CPU örneği, Chromium yazılım render'ı ve 40 WebGL önizleme kapatması. Termal, saatlik bellek ve ayrı GPU profili açık. |
| 21 | Kısmi / bloke | PostgreSQL 17.12 ve SQLite gerçek rollback/restart, TLS ve oturum regresyonu geçti. Yetkili üretim depolaması ve dağıtık oda sahipliği açık. |
| 22 | Kısmi | 58 gerçek rota denemesi ve 51 terminal sonuç, derinlik 7'ye kadar. Hiçbir solo bot sefere başarıyla son veremedi, derinlik 10, seviye 30 ve gerçek oyuncu dengesi açık. |
| 23 | Kısmi | Üç boss, çağırma ve diriltme regresyonu ile 141+6 yetenek korundu. Yeni grup taktikleri, summon bekletme ve NPC diyalogları başlamadı. |
| 24 | Kısmi | Son kod 229/229, dört protokol istemcisi 30:38, üç 2 Chromium + 2 WS denemesi, gerçek görüntü ve video. Fiziksel WAN ve tüm ekran/çözünürlük kombinasyonları açık. |
| 25 | Doğrulandı | P0 taban, P1-A arayüz, P1-B temas/kamera/ölüm, görsel iyileştirme ve kanıt checkpoint'leri. |
| 26 | Doğrulandı | Eski görev kimlikleri, yeni durumlar, bölüm raporları ve ham çıktılar. |
| 27 | Doğrulandı / dış işlem | Alpha.8 tabanlı taslak PR, yerel üretim sağlık ve Render hedef dalı doğrulandı. Canlı servis değiştirilmedi. |

## Bu fazda seçilen varsayılanlar

Yeni profilde Hibrit joystick kenardan tekrar dokunmaya izin verir. Önceki tercihler, kayıtlı yerleşim aynı kalsın diye Sabit kipte açılır. Silüetin sahada okunması için cücenin baş oranı küçültüldü ve ork boynu genişletildi. TPS omuz mesafesi 3,10 ve ofseti 0,43 seçildi. NPC modeli yaklaşık 17,5 saniye sonra serbest bırakılır, gerçek eşya seferin mevcut kuralları uyarınca kalır. Rota ölçümü fiyat veya ortak ganimet kuralı değiştirilmeden yapıldı. [Joystick](ALPHA9-JOYSTICK.md) · [Kamera](ALPHA9-CAMERA.md) · [Karakter](ALPHA9-CHARACTER-ART.md) · [Ölüm](ALPHA9-DEATH-LOOT.md) · [Ekonomi](ALPHA9-ECONOMY-BALANCE.md)

## Alpha.8 açık kapsamı

| Alpha.8 bölümleri | Alpha.9 devamı |
| --- | --- |
| 1–4 | 1–4 başlangıç, sabit kurallar ve saha referansı |
| 5–8 | 19, 21 ve 24 tam ekran, ağ, PostgreSQL ve crash |
| 9–12 | 8 ve 23 66 düğüm, aktifler, palet, çağırma ve ırklar |
| 13–16 | 11–17 kemik, Creator, kamera, yaralı poz ve NPC ölümü |
| 17–18 | 6, 7 ve 22 kapasite, stack, depo, tam rota ve sınıf gelişimi |
| 19–23 | 18 ve 23 dungeon, AI, boss, müzik ve açık NPC işleri |
| 24–28 | 20 ve 24 performans, soak, üretim ve kaynak ölçümleri |
| 29–33 | 25–27 checkpoint, görev defteri, render ve teslimat |

## Doğrulama ve çalışma sınırı

Alpha.8 tabanında 222/222, Alpha.9 son kodda 229/229 birim testi ve üretim derlemesi geçti. Genel `test:browser` (12 kontrol grubu) ve `test:rpg` de geçti. Dört protokol istemcili 30:38 koşusu 24 oda sıfırlaması ve 23 yeniden bağlantı tamamladı. Ayrı SQLite koşusunda dört doğrulanmış gezgin süreç kaybından sonra aynı sefere döndü. Fiziksel Android veya WAN ölçülmedi. [Test logları](alpha9-logs/) · [Tarayıcı](alpha9-browser-regression.json) · [RPG](alpha9-rpg-regression.json) · [Multiplayer](ALPHA9-MULTIPLAYER.md) · [Performans](ALPHA9-PERFORMANCE.md) · [Saha adımları](ALPHA9-FIELD-TEST.md)

Bir sonraki doğrulama önceliği iki fiziksel cihazda Hibrit, tam ekran, yön değişimi ve yeniden bağlantı. Sonrasında tam 10 derinlikte insan/oyuncu dengesi, 80 ceset/GPU, anatomik giyim matrisi ve üretim PostgreSQL erişimi gelir. [Kalıcı görev defteri](../docs/TASK_LEDGER.md)

Render hedefi `codex/abyss-immersion-polish0`, Node 22.22.0, Frankfurt Free, `npm ci && npm run build`, `npm start` ve `/health`. Free kipinde geçici oda davranışı devam eder. [Kurulum ve deploy adımları](../README.md#render)

## Bölüm raporları

- [Görsel UI](ALPHA9-VISUAL-UI.md) · [Envanter](ALPHA9-INVENTORY.md) · [Sınıf ağacı](ALPHA9-CLASS-TREE.md) · [Joystick](ALPHA9-JOYSTICK.md)
- [Kamera](ALPHA9-CAMERA.md) · [Karakter](ALPHA9-CHARACTER-ART.md) · [Ölüm ve ganimet](ALPHA9-DEATH-LOOT.md) · [Dungeon sanatı](ALPHA9-DUNGEON-ART.md)
- [Ekonomi](ALPHA9-ECONOMY-BALANCE.md) · [Kalıcılık](ALPHA9-PERSISTENCE.md) · [Multiplayer](ALPHA9-MULTIPLAYER.md) · [Performans](ALPHA9-PERFORMANCE.md)
