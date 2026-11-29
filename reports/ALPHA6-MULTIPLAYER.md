# Alpha.6 multiplayer

Protokol 5, önceki protokolü reddeder. 4 oyuncu kapasitesi, sunucu otoritesi, delta/reconnect, kısa tahmin ve seyirci korunur. Ekonomi teklifleri ve özel envanter görünümü sadece ilgili oturuma gider. Oda snapshot’ı mermi konumlarını ve uzuv maskesini taşır. Sunucu simülasyonu cihazın kamera ayarından bağımsızdır.

Yerel HTTP ve TLS/WSS testleri geçti. Dört geçici istemci ile hareket, bağlantı kaybı ve resync korundu. İki doğrulanmış SQLite gezginiyle istasyon, SP ve ekipman, atış/mühimmat, takas, yeniden başlatma, önceki checkpoint ve eşzamanlı ganimet alımı test edildi. WAN yerine loopback WebSocket kullanıldı. Ayrı uzun koşu, uygulama düzeyinde gecikme/jitter ve delta atlama ile çalışır.

[4 istemci smoke](alpha6-coop-tests.json) · [Kayıt ve ekonomi](alpha6-online-economy.json) · [Yerel TLS](alpha6-local-tls.json)
