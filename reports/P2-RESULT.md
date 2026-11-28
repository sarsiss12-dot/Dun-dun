# P2 sonuç raporu · 0.1.0-alpha.2

**Depo** sarsiss12-dot/Dun-dun · **P2 dalı** `codex/abyss-art-combat1` · **Temel** `4047a0e9944817cfab811753f508c921d0e9a837` · **Kod ucu** `9940bda1c464a7806ee8625ea5358b93bdc4c72e` · [Taslak PR #2](https://github.com/sarsiss12-dot/Dun-dun/pull/2).

Uzak `main` başlangıçta `687c5e0bf0cdd85b39579b4463dbef64f214a9b4` olarak doğrulandı. P0/P1 raporu ve kanıtları korundu. Alpha.1 production build’i Chromium’da açıldı, laboratuvara girildi, serbest kamera çevrilip ağır saldırı başlatıldı ve `/health` sürüm yanıtı okundu.

## Savaş yönü ve animasyon

Alpha.1 serbest saldırı komutuna kamera yaw değerini veriyordu. Bu açı vuruşu çözen aktör yönüne yazılıyordu. P2’de kamera, joystick veya WASD vektörünü dünya eksenlerine dönüştürür. Serbest dövüşte hareket başlangıç facing’ini değiştirir, durağan durum facing’ini korur. Simülasyon, saldırı başladığı anda facing’i `attackYaw` içine sabitler. Hafif/ağır tarama, hamle, darbe yönü ve aktif silah animasyonu bu açıyı kullanır. Kilitte rakip açısı ayrı giriş olarak gönderilir ve strafe yönü bağımsızdır. Dodge hareket yönünü veya facing’e göre geri kaçışı başta kaydeder.

Yürüyüş, koşu, sprint, savunma yürüyüşü ve kilitli strafe hız ve adım evresi olarak ayrıldı. Adım evresi kinematik yer değiştirmeden ilerler. Düz zemin üzerinde iki segmentli bacak çözümü, pelvis ağırlık ayarı ve ayak bileği telafisi kullanılır. Koşu çevrimi yaklaşık 2,20, sprint çevrimi 2,68 döngü/sn. Alpha.1’in 2,94 ve 4,76 döngü/sn değerleriyle koddan hesaplanmış karşılaştırmadır. Vuruşun aktif aşamasında el ekipmanı görsel olarak açısal taramaya yönelir.

## Sanat yönü

Painted Fantasy Grimdark (B), ana menünün ve oynanışın varsayılanı. A ve C laboratuvarda karşılaştırma amaçlı açılır. B’de genel ortam ve ana ışık yaklaşık yarıya veya üçte bire indi. Meşale ışığı daha sıcak ve iki kat civarında güçlü. Soğuk mavi-gri gölgeler, kurum, nemli derzler, yırtık sancak, kafatası, zincir ve kuru kan izleri eklenmiş durumda. Batı koridorundaki sönmüş meşale, sıcak ve soğuk bölgelerin ayrımını güçlendirir. Parlaklık ayarı ve düşük profilde telegraph okunabilirliği korunur. Taze kan, isabet yönünde daha dar bir saçılma ve uzun zemin izi kullanır. Kan kapatılınca taze/kuru kan görünümü kapanır. Kemik parçacıkları, bölgesel hasar verisi ve isabet kuralları korunur.

## Mobil ve kök sınıflar

Dört sürekli mobil kontrol ve ganimet yakındayken ortaya çıkan bir etkileşim tuşu. Saldırı kısa dokunuşla hafif, 320 ms basılı tutuşla ağır. Savunma basılıyken blok, 190 ms altında bırakılınca parry. HUD düzenleyicisi sürükleme ve yön tuşlarını, joystick ve tuş boyutu/opaklığını, HUD ölçeğini, kilit ve etkileşim görünürlüğünü destekler. Kamera hassasiyeti, titreşim, sarsıntı ve parlaklık ayarları cihazda saklanır. Yatay mobil oynanış sırasında birden fazla temas işlenir. Android portrede yatay çevirme uyarısı gösterilir ve yerel simülasyon duraklar.

- **Çiftçi** · Yamalı gömlek, yıpranmış pantolon, eski bot, dirgen.
- **Serseri** · Yırtık kapüşon ve pelerin, ip kemer, yıpranmış kumaş, paslı hançer.
- **Öğrenci** · Yamalı cübbe, kumaş ayakkabı, budaklı ahşap asa.

Görünümler, aynı insansı rig üzerinde laboratuvardaki kök sınıf seçicisi ve **Görünümü incele** kontrolüyle denenebilir. Bu fazda ekipman görünümü aynı prototip savaş kurallarını paylaşır. Ayrı menzil, istatistik ve ilerleme sonraki fazların işi. Yeni 3/9/18/36 planı, Android yatay gereksinimi, görsel yön ve HUD kuralları [Oyun Tasarımı](../docs/GAME_DESIGN.md), [Yol Haritası](../docs/ROADMAP.md) ve [Savaş Tasarımı](../docs/COMBAT_DESIGN.md) içine işlendi.

## Doğrulama

- Node 22.22.0 ile temiz `npm ci`, TypeScript, production build ve 17 birim testi geçti. Testler alpha.1 regresyonlarını ve yeni yön, gait, ayağın yere göre hareketi ve görünmeyen yüz çıkarma kontrollerini kapsar.
- Chromium testleri serbest kamera, kilit, kamera-duvar testi, PC yürüyüş/koşu/sprint, savaş, dodge, kap ve altın, A/B/C, dört grafik profili, parlaklık ve kan ayarını doğruladı.
- 844×390 Android emülasyonunda dört sürekli tuş, üç eşzamanlı temas, saldırı dokunma/tutma ayrımı, 740×360 görünüm, portre/yatay geçiş, sürükleme, boyut ve IndexedDB kalıcılığı doğrulandı. Ayrı 740×360 kontrolünde kısa savunma dokunuşu parry, tutuş blok olarak işlendi ve ganimet yokken etkileşim tuşu gizlendi.
- Production `/health`, SIGTERM, WebSocket komut sırası ve eş ayrılması geçti. İki ayrı Chromium istemcisi birbirinin hareketini gördü. Haricî HTTP asset isteği oluşmadı.
- Son çalışmada 17,5 saniyede altı yeniden başlatma sırasında 206 geometri ve 18 doku sabit kaldı. Kapanışta sayaçlar sıfıra indi ve tuval kaldırıldı. [Tarayıcı kaydı](measurements-p2.json).

## Performans karşılaştırması

Chromium 156 ve ANGLE SwiftShader ile iki production yapımı aynı çözünürlük, profil, sahne tohumu ve başlangıç konumunda çalıştırıldı. Değerler dört aktif örneğin medyanıdır. Simülasyon süresi render karesi başına toplanan tick süresidir. Parçacık sayacı savaş efektlerini sayar.

| Sürüm | Profil | FPS | Kare | Çizim çağrısı | Üçgen | Işık | Parçacık | Simülasyon |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| alpha.1 | 1120×630 Orta | 1,05 | 991,65 ms | 283 | 236.876 | 7 | 0 | 1,90 ms |
| alpha.1 | 844×390 Android emülasyonu Düşük | 4,15 | 252,05 ms | 163 | 183.900 | 5 | 0 | 0,81 ms |
| alpha.2 | 1120×630 Orta | 1,30 | 799,90 ms | 286 | 210.752 | 7 | 0 | 1,85 ms |
| alpha.2 | 844×390 Android emülasyonu Düşük | 2,40 | 420,80 ms | 166 | 157.776 | 5 | 0 | 2,20 ms |

Oynanabilir yüzeye bakmayan taş, tavan ve döşeme yüzlerini çıkarmak son P2 ölçümünde üçgen yükünü masaüstünde %11, Android emülasyonunda %14 düşürdü. Yeni çevre detayları üç çizim çağrısı ekledi. Işık sayısı aynı kaldı. Yazılım render’ında masaüstü medyanı yükseldi, yatay Android emülasyonu medyanı düştü. Kısa örnekleme pencerelerindeki dalgalanma gerçek mobil GPU davranışını göstermez.

**Saha referansı** Kullanıcının alpha.1 gerçek Android testinde Ultra yaklaşık **35 FPS**. Alpha.2 gerçek cihazda yeniden ölçülmeli. [Ham karşılaştırma](performance-p2.json).

## Bilinen sınırlar ve sonraki faz

Ayak çözümü düz laboratuvar zeminini varsayar. Tam humanoid skinning, ayak yerleşimi için yüzey sorguları ve animasyon retarget açık. Görsel silah ve simülasyon yayı aynı başlangıç yönünü paylaşır; fiziksel silah ucu sweep’i sonraki savaş iterasyonunda değerlendirilmeli. Kök sınıf silahları prototip görünümleridir. HUD yerleşimi kullanıcıya serbest konumlandırma verir ve aynı noktaya yakın iki tuş üst üste gelebilir. Grafik Laboratuvarı harita üretimi ve tam karakter yaratımı P2 kapsamının dışında. P3’te otoriter co-op savaşına geçerken `attackYaw` ve dodge vektörünü sunucu durumuna bağla. Gerçek Android’de Ultra benchmark, ısınma, ekran oranları ve kan/ışık okunabilirliği yeniden ölçülmeli.

## Yapımdan alınan kanıtlar

| | | |
| --- | --- | --- |
| [Grimdark B genel](screenshots-p2/03-grimdark-b.png) | [Meşale yakını](screenshots-p2/06-mesale.png) | [Karanlık koridor](screenshots-p2/07-karanlik-koridor.png) |
| [Karakter yakın](screenshots-p2/05-insan-yuz.png) | [Çiftçi](screenshots-p2/08-ciftci.png) | [Serseri](screenshots-p2/09-serseri.png) |
| [Öğrenci](screenshots-p2/10-ogrenci.png) | [Android yatay HUD](screenshots-p2/14-android-yatay.png) | [HUD düzeni](screenshots-p2/15-hud-duzeni.png) |
| [Savaş](screenshots-p2/11-savas.png) | [Dodge](screenshots-p2/12-dodge.png) | [Kan ve gore](screenshots-p2/13-kan-ve-gore.png) |
| [Performans paneli](screenshots-p2/16-performans.png) | [Grafik ayarları](screenshots-p2/17-grafik-ayarlari.png) | [Kırılabilir kap](screenshots-p2/18-kirilan-nesne.png) |

Görüntüler production build’den Chromium otomasyonuyla alındı. Savaş, dodge, kap ve kan görüntülerinde otomasyon ilgili gerçek animasyon karesini durdurur.

[Oynanış kaydı](gameplay-p2.webm) · 5,9 saniye, production WebGL tuvalinden sessiz VP8. Grimdark B’de hedefe kilit, ağır saldırı ve dodge.
