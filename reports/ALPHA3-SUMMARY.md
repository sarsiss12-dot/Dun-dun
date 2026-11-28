# DUN & DUN: ABYSS · Alpha.3 teslimatı

- Depo `sarsiss12-dot/Dun-dun`, sürüm `0.1.0-alpha.3`.
- Başlangıç `e66984642003d232e1911d75fbd82407672336ed`. Önceki PR #2 ve önceki dal `codex/abyss-art-combat1`.
- Geliştirme dalı `codex/abyss-camera-coop-dungeon0`. Kod kontrol noktası `70410778f1a3796b12448f057a78efd2dba9d3f8`. Son HEAD için taslak PR’ın Commits sekmesi. [Taslak PR #3](https://github.com/sarsiss12-dot/Dun-dun/pull/3)
- Uzak main ve legacy referansları `687c5e0bf0cdd85b39579b4463dbef64f214a9b4`. Taslak PR alpha.2 geliştirme dalına açıldı.

## Uygulananlar

- **P2.5** Varsayılan TPS ve oynanabilir FPS. Geri çevrilebilir FOV/konum geçişi ve yakın kırpma güvenliği. Baş geometrisini gizleyen ve aynı bilek/kuşanma rig’ini kullanan FPS elleri. Tam ekran, yatay fallback, sürümlü PWA kabuğu. Kamera başına ayarlanabilir yerel HUD, joystick, deadzone ve kayıt. Silah profilleri, sweep, poz güncellemeleri ve uzak animasyon LOD. [P2.5 raporu](P2.5-RESULT.md)
- **P3** 60 Hz otoriter Node simülasyonu, dört kişilik hazır lobi, can ve düşman AI, blok/parry/dodge, kırılma ve tek ödül. Protokol 2, 20 Hz snapshot, öngörü, ACK düzeltmesi ve aynı kimlikle süreli reconnect. İki Chromium ve iki WS eşiyle lobi, başlangıç ve dönüş gözlendi. [P3 raporu](P3-RESULT.md)
- **P4 temeli** Sekiz oda, seed, doğrulama ve iki yerel WebSocket istemcisinde eş checksum. Grimdark taş kiti, mini harita, anahtar, kapı, sandık, diken, çıkış ve görünüm kaynak temizliği. Sabit Kül Mahzeni kullanılabilir. [P4 raporu](P4-FOUNDATION-RESULT.md)

## Test ve kanıt

Son mobil kontrolde büyütülmüş ve örtüşen düğmelerden seçilenin ön plana alınması doğrulandı. Ayrı boyut ve opaklık, deadzone, sürükleme ve IndexedDB yeniden yüklemesi geçti. [Node 22.22.0 mobil sonucu](alpha3-mobile-node22.json)

- Alpha.2 production build, 17 tarihsel birim testi ve tarayıcı regresyonu çalıştırıldı. Alpha.3 birim paketi **27 başarılı, 0 başarısız**. Node 22.22.0 ortamında `npm ci`, production build, 27 birim testi, HTTP `/health`, PWA önbellek başlıkları, WS ve SIGTERM doğrulandı. Ana tarayıcı paketi Chromium 156/SwiftShader ile 12 kontrolü tamamladı. Altı sahne reseti yaklaşık 71 sn sürdü; renderer kaynakları 207 geometri/18 doku seviyesine döndü, teardown sonrasında 0/0 oldu. [Bütün çıktı](measurements-alpha3.json)
- Dört WS istemcisi, beşinci reddi, aynı kimlik ve güncel ganimetle reconnect; ayrıca iki Chromium ve iki WS eşi ile dört üyeli lobi. Erken Chromium turlarında ağır eşzamanlı SwiftShader yükünde lobi zaman aşımı görüldü. Düşük yükteki son lobi turu geçti. [WS](alpha3-coop-tests.json) · [Tarayıcı lobisi](alpha3-lobby-tests.json)
- 1.000 seed birim doğrulaması ve 10 gerçek 3D kurulum/çıkarma döngüsü. Dört uygulama gecikmesiyle giriş ACK ve 24 sunucu senaryosu. Gecikme ve snapshot atlaması test istemcisinde enjekte edildi. [Dungeon](alpha3-dungeon-tests.json) · [Sunucu ölçümü](alpha3-server-performance.json)

| Kanıt | Dosyalar |
| --- | --- |
| Menü, fullscreen ve PWA | [Menü](screenshots-alpha3/01-menu.png), [kurulum](screenshots-alpha3/02-kurulum.png) |
| Aynı sahnede iki kamera | [TPS](screenshots-alpha3/03-tps.png), [FPS](screenshots-alpha3/04-fps.png), [ayarlar](screenshots-alpha3/13-kamera-ayarlari.png) |
| Grimdark ve karakter | [Grimdark B](screenshots-alpha3/regression/03-grimdark-b.png), [yüz](screenshots-alpha3/regression/05-insan-yuz.png), [Çiftçi](screenshots-alpha3/regression/08-ciftci.png), [Serseri](screenshots-alpha3/regression/09-serseri.png), [Öğrenci](screenshots-alpha3/regression/10-ogrenci.png) |
| Kontrol ve efekt | [Android yatay](screenshots-alpha3/regression/14-android-yatay.png), [HUD](screenshots-alpha3/regression/15-hud-duzeni.png), [savaş](screenshots-alpha3/regression/11-savas.png), [dodge](screenshots-alpha3/regression/12-dodge.png), [kan](screenshots-alpha3/regression/13-kan-ve-gore.png), [kırılma](screenshots-alpha3/regression/18-kirilan-nesne.png) |
| Co-op | [Oda ekranı](screenshots-alpha3/05-oda-ac-katil.png), [dört üye](screenshots-alpha3/06-dort-kisilik-lobi.png), [dört kişilik sahne](screenshots-alpha3/07-coop-savunma.png), [ağ paneli](screenshots-alpha3/08-ag-paneli.png), [reconnect](screenshots-alpha3/09-yeniden-baglandi.png) |
| Prosedürel rota | [Seed 31](screenshots-alpha3/seed-31-harita.png), [Seed 1985](screenshots-alpha3/seed-1985-harita.png), [dar koridor](screenshots-alpha3/10-fps-dar-koridor.png), [hazine](screenshots-alpha3/11-hazine-odasi.png), [diken](screenshots-alpha3/12-diken-uyarisi.png) |
| Kısa oynanış | [Production WebM](gameplay-alpha3.webm) yaklaşık 6,8 sn. Kamera geçişi, FPS savaş ve dodge |
| Metrikler | [Panel](screenshots-alpha3/regression/16-performans.png), [grafik ayarları](screenshots-alpha3/regression/17-grafik-ayarlari.png) |

## Performans

Karşılaştırma Chromium 156 / ANGLE SwiftShader ile aynı Kül Mahzeni doğuşunda, B sanat yönünde, 844×390 CSS piksel ve DPR 1 ile yapıldı. Rapor 3,2 saniyelik hedef örneklemede yazılım kare aralığı medyanını, p95’i, draw call, üçgen, ışık, parçacık ve JS heap’i içerir. Özellikle Ultra örnekleri az kare içerir. Bu kısa koşuda Düşük TPS geriledi, Orta ve Ultra TPS yükseldi. Eşzamanlı CPU yükü örneklerde dalgalanma oluşturdu. Android GPU hızı ve uzun süreli performans ölçümü bekliyor.

| Profil | Alpha.2 TPS · FPS medyanı | Alpha.3 TPS · FPS medyanı | Alpha.3 FPS modu · FPS medyanı | Alpha.3 TPS/FPS · p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Düşük | 3,75 | 2,22 | 2,00 | 1333,20 / 583,20 |
| Orta | 1,43 | 1,94 | 2,00 | 566,70 / 1050,00 |
| Yüksek | 1,30 | 1,30 | 1,30 | 783,30 / 1083,30 |
| Ultra | 0,65 | 0,78 | 0,77 | 1300,00 / 1366,70 |

Düşük profil Alpha.3 TPS/FPS çizim çağrıları 167/133, üçgen 157.776/147.666 ve ışık 5/5. Sabit sahne parçacığı 0. FPS ışık bütçesi aynı kalarak TPS’den daha az geometri çizdi. Düşük TPS’de Alpha.2 üçgen sayısı eşitti ve 166 draw call ölçüldü.

1.200 tick’lik sunucu karşılaştırmasında başlangıç yükü dört oyuncu ve 40 düşmanken p95, Kül Mahzeni’nde 0,72 ms ve prosedürel mahzende 3,60 ms. Tek karelik tam snapshot yaklaşık 21,3 KiB’ye ulaştı. Bu örnek yerel tezgâh yüküdür. Dört aktif gerçek mobil istemci ve Render Free CPU bütçesi ayrı doğrulanmalıdır. [Render ham verisi](performance-alpha3.json) · [Sunucu ham verisi](alpha3-server-performance.json)

## Sınırlar ve sonraki adımlar

- Tam humanoid skinning, eğim/basamak IK, yüz yenilemesi, menüden tek tek ekipman değişimi ve gövde FPS görünümü açık. Ekipman bağlantıları ve mevcut parçalı rig sonraki entegrasyonlar için korunur.
- Delta snapshot, kalıcı hesap/dünya kimliği, 4 oyunculu WAN soak, seyirci/dirilme ve Abyss ölüm politikası açık. Dört oyunculu gerçek Android/PC ağ testi ayrı yapılmalı.
- Çok kat, duvar keşfiyle açılan gizli oda, kapsamlı boss ve biyomlar uygulanmadı. P4 oda kiti tek yeraltı mimarisini kullanır.
- Android cihazında FPS/TPS konforu ve clipping, landscape orientation lock, PWA kurulum ve güncelleme, Ultra FPS/ısınma ve çoklu dokunma gecikmesi ölçülmeli. Alpha.1 için kullanıcı saha verisi Ultra’da yaklaşık 35 FPS. Alpha.2 ve alpha.3 için fiziksel cihaz ölçümü yok.
- Sıradaki işleri gerçek Android testi, tam gövde rig’i, delta snapshot/bağlantı sağlamlığı, prosedürel oda ve boss çeşitliliği olarak sırala.

## Render

Mevcut `dun-and-dun-abyss` servisi için önerilen dal `codex/abyss-camera-coop-dungeon0`. Node 22.22.0, Frankfurt Free, `NPM_CONFIG_INCLUDE=dev`, build `npm ci && npm run build`, start `npm start`, health `/health`. YAML yerel olarak ayrıştırıldı ve alanları kontrol edildi. Render şema URL’si bu ortamda 403 döndürdü. [Blueprint](../render.yaml) · [Kurulum](../README.md#render)

Canlı servis ayarı, deploy ve canlı WSS testi yapılmadı. Deploy sonrası HTTPS üzerinde `status=ok`, `version=0.1.0-alpha.3` ve `protocol=2` beklenir. Render Free yeniden başlatması RAM odalarını kapatır.
