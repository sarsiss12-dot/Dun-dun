# Alpha.5 multiplayer

Protokol 4. Otoriter 60 Hz savaş, 20 Hz delta, periyodik tam snapshot, resync, reconnect, hazır olma, seyirci ve tek sefer ganimet korunur. Paylaşılan Abyss ek bir güvenli aşamadır. Ev sahibi portalın yanındayken hazır oyuncuların seferini açabilir. Rota seçimi diğer oyuncuların hazır durumunu sıfırlar. Oda aynı seed ve jeneratör sürümünü dağıtır.

SQLite yapılandırılan testte iki doğrulanmış karakter aynı odaya katıldı. Aynı kalıcı karakterle tek kişilik oturum da başlatıldı. Başka hesaba ait karakter reddedildi. Oda reconnect anahtarının doğru profil cookie’si olmadan kullanımı reddedildi. İki Chromium ve iki protokol istemcisiyle lobi, hazır kontrolü ve otomatik reconnect çalıştı. Bir Chromium ve üç protokol istemcisiyle dört kişilik Abyss’ten ortak dungeon’a geçildi. [Lobi](alpha5-lobby-tests.json) · [Depolama](alpha5-storage-tests.json) · [Abyss tarayıcı testi](alpha5-browser-expedition.json)

50, 100, 200 ve 400 ms RTT hedeflerinde kontrollü jitter ve uygulama seviyesinde delta atlama altında hareket/dodge onayı alındı. Bu deney localhost özgün WebSocket akışına gecikme ekler. Fiziksel WAN, dört telefon ve ağ değişimi doğrulaması saha testine kalır. [Ölçümler](alpha5-server-performance.json)

Yerel TLS ters vekilinde HTTPS sağlık ve doğrulanmış profil yanıtı, Secure cookie ve WSS lobi el sıkışması çalıştı. [Yerel TLS](alpha5-local-tls.json)

Odadaki aktif sefer mevcut süreçte reconnect ile sürer. SQLite worker karakter ve tamamlanan dünya ilerlemesini saklar. Aktif seferin sunucu yeniden başlatmasında kurtarılması, kalıcı çevrimiçi eşya ekonomisi ve takas açık.

## Süre testi

Dört protokol istemcisi ara Alpha.5 derlemesinde 928,2 saniye çalıştı. 12 oda sıfırlaması ve 11 yeniden bağlanma tamamlandı. RTT 0/50/100/200/400 ms ve jitter 0–80 ms kullanıldı. En uzun gözlenen dönüş yaklaşık 622 ms. Sondaki bütün istemciler bağlıydı ve aynı checksum’ı gördü. Rapor bağlantı sayaçlarını son bağlantı örneği üzerinden ayrı ayrı verir. [15 dakika ham veri](alpha5-soak.json)

Oda ve navigasyon değişikliklerini içeren sonraki derlemede 127,3 saniye, 1 sıfırlama ve 2 reconnect ile tekrarlandı. Uzun çalıştırma gerçek Chromium oturumu, aktif ekonomi, sunucu restart kurtarması veya WAN ölçümü içermiyor. [Sonraki derleme ham verisi](alpha5-soak-final.json)
