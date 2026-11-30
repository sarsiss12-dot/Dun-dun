# Alpha.8 · Multiplayer

Protokol 7, çağırma, boss fazı, kombo ve yetenek zamanlarını delta ile taşır. Oyuncu tanılaması gecikme, jitter, snapshot yaşı, kısa bağlantı olayları, tick ve kip dışa aktarır. Paket, oda kodu, kimlik ve kurtarma değeri dışa aktarılmaz. Chromium zaman işaretleri varlık yüklemesi, depolama, WebGL bağlamı, salon ve etkileşim hazır anlarını ayırır.

Dört protokol istemcisi aynı yoldaşı ve graph checksum’ını gördü, kopan istemci aynı aktörü full snapshot’la aldı. Karışık lobi denemelerinde ev sahibi ve konuk tarayıcı, iki WS istemcisi, bağlantı kopması ve eski protokol reddi incelendi. [Dört WS çağırma](alpha8-summon-coop.json) · [HTTP/TLS](alpha8-local-tls.json) · [Co-op temel](alpha8-coop-tests.json)

Üç bağımsız karışık denemede ilk Chromium 2,62–3,70 saniyede etkileşime ulaştı. İkinci Chromium’un uçtan uca ölçümleri 2,51, 8,42 ve 15,37 saniye sürdü. Bir kanıtta ikinci bağlamın kurulması 3,81 saniye, sahne hazır işareti 8,01 saniye ve en uzun HTTP isteği 130 ms idi. Başka bir denemede Chromium iç etkileşim işareti 2,12 saniyede geldiği hâlde dış süre 15,37 saniyeydi. Yerel zamanlama ve WebGL sahne hazırlığı farklı katkılar yapıyor. Shader derleme ve CPU/GPU maliyetinin kesin ayrımı açık. [Deneme 1](alpha8-lobby-1.json) · [Deneme 2](alpha8-lobby-2.json) · [Deneme 3](alpha8-lobby-3.json)

Son oyun kodu `0b6aead` ile dört WebSocket istemcisi 30 dakika 38 saniye boyunca oynadı. 24 oda sıfırlaması ve 23 yeniden bağlantı sonrasında dört istemci aynı dünya checksum’ındaydı. 0/50/100/200/400 ms RTT ve jitter benzetildi. Ham rapordaki konuk sayaçları son bağlantıya aittir. [Son kodun dayanıklılık sonucu](alpha8-soak-release.json)

Ayrı SQLite koşusunda dört doğrulanmış oyuncu Abyss’te buluştu. Miktarlı alım aynı işlem kimliğiyle tekrarlandığında ikinci kez ücret çıkmadı. Gerçek `SIGKILL` ve kira süresi bitimi sonrasında dört üye, yoldaş, iki birimlik yer yığını, sefer kimliği ve graph checksum geri geldi. Sonraki 6 dakika boyunca 12 yeniden bağlantı geçti. Sunucu tick medyanı 0,108 ms, p95 0,266 ms ölçüldü. İlk test girişimi sefer çantasını açmadan komut gönderdiği için zaman aşımına uğradı. Test normal çanta açma mesajıyla düzeltildi ve aynı oyun koduyla tam koşu tekrarlandı. [SQLite dayanıklılık ve kurtarma](alpha8-durable-soak.json)

Koşular loopback üzerinde. Gecikme ve atlanan delta uygulama seviyesinde uygulandı. Fiziksel WAN, uzun tarayıcı grubu ve takas, kat geçişi, boss, diriltme ve sonucun tek doğrulanmış uzun koşuda birleşimi açık.
