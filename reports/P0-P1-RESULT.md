# P0/P1 sonuç raporu · 0.1.0-alpha.1

## Depo

| Alan | Değer |
| --- | --- |
| GitHub | sarsiss12-dot/Dun-dun |
| Bilinen başlangıç ve doğrulanan main | `687c5e0bf0cdd85b39579b4463dbef64f214a9b4` |
| Arşiv | `legacy-dun-and-dun`, GitHub’da başlangıç commit’ine doğrulandı |
| Push erişimi | Arşiv ve geliştirme dalı push’u başarılı |
| Geliştirme | `codex/abyss-foundation-art0`, ayrı çalışma ağacı |
| Uygulama commit’i | `7d568a3f11749a222f96e45bc9ffc8a6c80e858a` |
| Draft PR | [#1](https://github.com/sarsiss12-dot/Dun-dun/pull/1) |
| Sürüm | `0.1.0-alpha.1` |

Uygulama commit’ini tarayıcı doğrulaması ve kanıtları taşıyan teslimat commit’i izler. Dalın güncel ucu [GitHub’da](https://github.com/sarsiss12-dot/Dun-dun/tree/codex/abyss-foundation-art0) bulunur. Arşiv oluşturulurken kaynak checkout temizdi. Main ucunun geliştiği yeni bir commit bulunmadı. Eski revizyonda AGENTS.md yoktu.

## Oynanabilir sürüm

Türkçe ana menüden Kül Mahzeni açılır. PC veya mobil kontrollerle hareket, ayarlanabilir omuz arkası kamera, duvar yaklaşması, hedef kilidi, saldırı, dodge, blok/parry ve kap kırma denenebilir. İki iskelet varyantı yaklaşır, saldırı hazırlanır, darbe alır ve yere düşer. Hafif/ağır vuruş, stamina, duruş ve evade pencereleri ortak 60 Hz simülasyonda uygulanır. Kırılan kap altın bırakır. Tek sefer alınabilir. Düşüşten sonra sahne yeniden başlatılabilir. Kan/kemik parçacıkları, zemin ve duvar izi, kılıç izi, kıvılcım, ses ve kısa görsel hit-stop var.

A yönünde kireçtaşı, sıcak meşale ve demir kaplar. B yönünde fırça dokulu soğuk taş, yosun, sancak ve turkuaz mihrap. C yönünde daha yoğun mor sis, kristaller, altın çerçeve ve mavi büyülü ışık. Kalite ve sanat yönü canlı değişir. Dört profil ve bağımsız görsel ayarlar IndexedDB’ye kaydedilir.

İnsan modelinin yüzü ve zırhı kesitlerden üretilir. Kulak, ağız, burun, göz ve kaş, saç ve sakal, eldiven, bot, kemer, omuzluk, pelerin ve silah yuvaları ayrı parçalar. Süreye bağlı ağırlık aktarımı, gövde dönüşü ve poz interpolasyonu, üç kemikli pelerin. İskeletlerde ayrı göğüs kafesi, kemikler, kılıç ve kalkan. Taşlarda yontulmuş köşeler, çeşitlenen yükseklik ve genişlik, vertex renk ve CanvasTexture. Three.js, Vite, TypeScript, Node.js, ws, tsx ve Playwright Core kullanıldı. Oyun assetleri koddan üretildi.

## Doğrulama

- Node 22.22.0 ile temiz `npm ci` kurulumu, TypeScript typecheck, Vite/Node production build ve 10 birim testi geçti. Testler seed, stamina, saldırı tick sınırları, spam, tek vuruş, dodge, parry, 30/60/144 FPS eşdeğerliği, tek kap ödülü, kamera segmenti ve ağ komut sırasını kapsar.
- Production Node sunucusu HTTP 200 ve sürümlü `/health` döndürdü. SIGTERM ile 0 koduyla kapandı. İki WebSocket istemcisi komut sırasını ve eşin katılıp ayrılmasını doğruladı. İki Chromium sekmesi aynı odada birbirinin hareketini ve ayrılmasını gördü.
- Chrome 156’da menü, A/B/C, dört profil, kan ayarı, fare, hedef değişimi, duvar yaklaşması ve toparlanma, ağır saldırı, dodge, vazo ve altın test edildi. 844×390 yatay emülasyonda joystick, kamera ve saldırı için üç ayrı temas ve bırakma kontrol edildi.
- Asset kontrolünde oyun dosyaları kaynakta üretilen geometri, CanvasTexture, CSS ve Web Audio kullanıyor. Chromium istemcisi dış HTTP asset isteği yapmadı. Rapor PNG ve WebM’leri kanıt amaçlı, production build’e girmez.
- İlk tarayıcı turunda modal klavye odağı ve meşale sprite kaynak temizliği düzeltildi. Kapanış testi kullanıcı arabirimi tuvalinin kaldırıldığını ve Three.js kaynak sayaçlarının sıfırlandığını kontrol eder. Tarayıcı testi aynı görsel kodla önceden başarıyla alınan masaüstü görüntülerini yeniden kullanabilir. Android görüntüsü yeniden alınır.

## Ölçülen performans

Chromium 156, ANGLE SwiftShader yazılım WebGL 2. Cihaz GPU’su ve Android telefon ölçümü bulunmuyor. Aşağıda performans panelinin örneklediği duvar saati verileri yer alır.

| Koşul | FPS | Kare süresi | Çizim çağrısı | Üçgen | Işık | Simülasyon/kare |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| 1280×720, Orta | 1,0 | 983,3 ms | 286 | 235.848 | 7 | 1,00 ms |
| 844×390 Android emülasyonu, Düşük | 3,8 | 266,7 ms | 163 | 183.856 | 5 | 0,43 ms |

Altı yeniden başlatma içeren 70,4 saniyelik çalışmada Three.js kaynak sayıları 197 geometri ve 16 dokuda kaldı. Kapanışta sayaçlar 0/0 oldu, tuval kaldırıldı. Masaüstü örneklerinde JS heap 30,6–31,3 MiB aralığındaydı. Bu süre bellek sızıntısı için uzun oturum kanıtı sayılmaz. 30/60 FPS hedeflerinin gerçek cihaz doğrulaması açık. [Ölçüm verisi](measurements.json).

## Sınırlar ve teknik borç

- Salon odalarının topolojisi sabit. Seed kırılabilir ve dekor yerleşimi, taş çeşitleri ve ödülde kullanılıyor. Çok kat, tuzak, gizli oda, boss ve gerçek ilerleme zinciri sonraki fazlarda.
- İnsan rig’i eklem bazlı. Pelerin skin edilir. Tam humanoid skinning, ayak IK’si, ayrı döngü setleri, tam gövde LOD ve kesintisiz ayak teması açık. Açısal vuruş taraması görsel kılıç ucu boyunca fizik motoru taraması yapmaz. Bölge hasarı veri şeması hazır, laboratuvar kollar ve gövdeye temas yazar.
- Görsel basamak, sandık, kapı ve bazı dekorlar etkileşimsiz. Yatay kinematik fizik katmanının ötesinde arazi ve dikey hareket P4’te ele alınır. Duvar kanı duvara yakın darbelerde basit yüzey projeksiyonudur.
- Online oda otoriter hareket, dört yer sınırı, komut sırası, snapshot ve istemci interpolasyonu sunar. Lobi, tam co-op savaş, reconnect, reconciliation, delta ve ekonomi sonraki fazlarda.
- Android fiziksel cihazı ve Render üzerinde canlı HTTPS/WSS bu çalışmada ölçülmedi. Render Blueprint ve kurulum [README](../README.md) içinde. Node 22.16+, setup `npm ci`, doğrulama `npm run typecheck && npm test`, önizleme `npm run build && PORT=3000 npm start`. Frankfurt Free, `/health`, `npm ci && npm run build`, `npm start`. Render build ortamında `NODE_VERSION=22.22.0` ve `NPM_CONFIG_INCLUDE=dev`.
- P2’de özellikle yüz hacmi, zırh eklemleri, vurma pozuyla sweep uyumu, ayak teması, uygun Android ölçeği ve B/C seçimi üzerinde çalış. P3’te otoriter co-op savaş ve oturum güvenilirliğine geç.

## Gerçek oyun görüntüleri

| | | |
| --- | --- | --- |
| [Ana menü](screenshots/01-ana-menu.png) | [A](screenshots/02-stil-a.png) | [B](screenshots/03-stil-b.png) |
| [C](screenshots/04-stil-c.png) | [İnsan yüzü](screenshots/05-insan-yuz.png) | [İnsan arkadan](screenshots/06-insan-arka.png) |
| [İskelet yakından](screenshots/07-iskelet.png) | [Mahzen detayı](screenshots/08-mahzen-detay.png) | [Savaş](screenshots/09-savas.png) |
| [Dodge](screenshots/10-dodge.png) | [Kırılan nesne](screenshots/11-kirilan-nesne.png) | [Android yatay emülasyon](screenshots/12-android-yatay.png) |
| [Grafik ayarları](screenshots/13-grafik-ayarlari.png) | [Performans paneli](screenshots/14-performans.png) | |

Görüntüler production build’i üzerinden Chromium otomasyonuyla kaydedilir. Karakter ve çevre yakın görüntüleri için test kamerası kullanılır. Üç sanat yönü aynı başlangıç konumunda ve aynı kamera doğrultusunda çekilir.

[Oynanış kaydı](gameplay.webm) · 11 saniye, production WebGL tuvalinden, sessiz. Arcane Fantasy, hedefe kilitlenme, ağır saldırı ve dodge içerir. Kayıt düşük profilde yazılım render’ından geldi.
