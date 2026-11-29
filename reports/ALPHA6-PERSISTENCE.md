# Alpha.6 kalıcı sefer

SQLite şeması 3, `expeditions`, aktif gezgin kayıtları, kira ve önceki revizyonu ekler. Oda sunucusu sefer başlangıcında dünya sahipliğini, bütün gezginlerin doğrulanmış olmasını ve sarf sınırlarını denetler. Kimlik, roster, dünya/rota, RNG, kapı/anahtar/tuzak/ganimet, can, geçici etki, aktif mermi ve XP aynı günlükte taşınır. Yaklaşık iki saniye arayla, önemli olayda ve oda değişiminde worker’a yazılır. SIGTERM, yazma kuyruğunu sonuçlandırır. Sonuç ve ödül SQL işlemiyle kapanır.

Gerçek iki Node süreci geçici yerel SQLite dosyasını sırayla kullandı. Son revizyon bilerek bozuldu. Önceki revizyondan aynı oyuncu kimlikleri, aynı sefer ve aynı checksum geldi. Harcanmış sargı gelmedi ve yerdeki kalkanın kimliği korundu. Yabancı kimlik ve ikinci eşzamanlı kontrol reddedildi. Üretim WebSocket test kodunda geçici test dosyası ve başlangıç XP/altın kredisi var.

Canlı üretim veritabanı sağlanmadı. SQLite adaptörü gerçekten kalıcı bir dizin kullanan tek Node sürecinde desteklenir. Render Free varsayılanı `persistence=temporary` döndürür. PostgreSQL, iki süreçli çalışma ve fiziksel kesintide son tamamlanmış kontrol noktasından sonraki eylemlerin kurtarılması açık. Yerel IndexedDB arşivi şema 2, v3 graph checksum’ları yeniden üretilebilir.

[Entegrasyon kanıtı](alpha6-online-economy.json) · [Dağıtım ve veri modeli](../docs/PERSISTENCE.md)
