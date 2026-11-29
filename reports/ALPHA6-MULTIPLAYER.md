# Alpha.6 multiplayer

Protokol 5, önceki protokolü reddeder. 4 oyuncu kapasitesi, sunucu otoritesi, delta/reconnect, kısa tahmin ve seyirci korunur. Ekonomi teklifleri ve özel envanter görünümü sadece ilgili oturuma gider. Oda snapshot’ı mermi konumlarını ve uzuv maskesini taşır. Sunucu simülasyonu cihazın kamera ayarından bağımsızdır.

Yerel HTTP ve TLS/WSS testleri geçti. Dört geçici istemci ile hareket, bağlantı kaybı ve resync korundu. İki doğrulanmış SQLite gezginiyle istasyon, SP ve ekipman, atış/mühimmat, takas, yeniden başlatma, önceki checkpoint ve eşzamanlı ganimet alımı test edildi. WAN yerine loopback WebSocket kullanıldı. Ayrı uzun koşu, uygulama düzeyinde gecikme/jitter ve delta atlama ile çalışır.

[4 istemci smoke](alpha6-coop-tests.json) · [Kayıt ve ekonomi](alpha6-online-economy.json) · [Yerel TLS](alpha6-local-tls.json)

İlk Alpha.6 checkpoint koşusu 1.286,35 saniye sürdü. Dört protokol istemcisi, 16 oda sıfırlaması ve 15 reconnect yaptı. Yapay RTT koşulları 0/50/100/200/400 ms, jitter 0/12/25/55/80 ms. En uzun yeniden bağlanma yaklaşık 826 ms idi. Bir oda, geçici dungeon ve senkron graph doğrulandı. Bu koşu işlem kalıcılığı ve takası ayrı kısa SQLite senaryosuna bırakır. [İlk uzun koşu](alpha6-soak-checkpoint.json)

Bir Chromium ve üç protokol istemcisi, ortak Abyss’ten hazır kontrolü ve portalla aynı dungeon checksum’ına geçti. Ayrı iki Chromium ve iki protokol istemcili lobi testi, ikinci Chromium sayfasındaki yükleme/menü adımında zaman aşımına uğradı. [Abyss portal testi](alpha6-browser-expedition.json) · [İki tarayıcı denemesi](alpha6-raw/two-browser-lobby-attempt.txt)

Son sunucu kodu üzerinde dört istemci koşusu **21 dakika 37 saniye** sürdü. 16 oda sıfırlaması ve 15 yeniden bağlanma tamamlandı. En uzun yeniden bağlantı 712 ms idi. Bütün istemciler finalde aynı graph checksum’ını ve dört bağlı oyuncuyu gördü. Geçici dungeon modundaki 0–400 ms RTT/jitter ve uygulama düzeyi delta atlaması loopback üzerinde benzetildi. SQLite kurtarma ve takas ayrı gerçek süreç entegrasyonunda çalıştı. [Son uzun koşu](alpha6-soak-final.json)
