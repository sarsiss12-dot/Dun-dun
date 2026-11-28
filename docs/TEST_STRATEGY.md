# Alpha.3 doğrulama

`npm ci`, `npm run typecheck`, `npm test` ve `npm run build` ile başla. Tarayıcı ve ağ komutları önce üretilen Node/HTTP production paketiyle çalışır. Chromium yolu `CHROMIUM_PATH` ile değiştirilebilir.

| Komut | Kapsam |
| --- | --- |
| `npm run test:camera` | Production menü, fullscreen, PWA kabuğu, göz/FOV ve hareket/saldırı sırasında kamera geçişi |
| `npm run test:browser` | Yerel savaş ve sanat regresyonları, mobil pointer akışı, ayarlar, lifecycle, HTTP ve dört WS istemcisi |
| `npm run test:coop` | Oda limitleri, protokol, input ACK, otorite, kırılma, ganimet, reset ve reconnect |
| `npm run test:lobby` | İki gerçek tarayıcı ve iki WS eşiyle lobi, ağ paneli ve Chromium reconnect |
| `npm run test:server-performance` | 5–40 aktörlü düşman baskısı ve dört uygulama gecikme senaryosu |
| `npm run test:dungeon` | 10 render/lifecycle, seed ve iki WS istemcisinin eşit dünya tanımı |
| `ABYSS_BASELINE_DIR=/path/to/alpha2 npm run test:performance` | Karşılaştırılabilir production build’lerde yazılım render ölçümü |
| `npm run record:gameplay` | İki tarayıcı ve gerçek canvas üzerinden kısa WebM |

Birim paketi 100 geri çevrilebilir kamera geçişi ve 1.000 seed üretimi içerir. Geciken snapshot matematiğinin test edilmesi gerçek RTT/jitter enjeksiyonundan farklıdır. SwiftShader metrikleri Android sürücüsü, touch latency, termal davranış ve bağımsız PWA kurulumunu doğrulamaz. Donanım ve gerçek WSS turu ayrı tutulur.

## Alpha.5

Node 22.22.0 altında production build’den sonra `test:storage` gerçek SQLite dosyası, rollback ve süreç restart’ını doğrular. `test:profile` tarayıcıdan doğrulanmış profil, gezgin ve dünya seçer. `test:expedition` yerel sefer devamı, ganimet kimliği, rota ve portalı çalıştırır. `test:tls` localhost üzerinde üretilen test sertifikasıyla HTTPS/WSS ve Secure cookie’yi denetler.

`ABYSS_SOAK_SECONDS=900 npm run test:soak` dört protokol istemcisiyle yeniden bağlanma ve oda sıfırlaması yapar. `ABYSS_SOAK_LABEL=final` rapor dosyasını ayırır. Hazır seed matrisi 2.000 ayrı seed çalıştırır. Fiziksel Android ve gerçek WAN, emülasyon ve uygulama seviyesinde gecikme testinden ayrı doğrulanır.
