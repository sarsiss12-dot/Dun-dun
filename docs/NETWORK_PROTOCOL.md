# Ağ protokolü

Node sunucusu aynı HTTP origin’de `/ws` kabul eder. HTTPS sayfaları WSS seçer. Her bağlantı sunucu UUID’si alır. Trafik UTF-8 JSON. Sürüm 1.

| Yön | Tip | Alanlar ve davranış |
| --- | --- | --- |
| İstemci → sunucu | join | `v=1`, `room` (1–16 ASCII harf/rakam/tire, büyük harfe normalleşir) |
| Sunucu → istemci | welcome | `v`, `id`, `room` |
| İstemci → sunucu | move | `sequence` artan güvenli tam sayı, sonlu `x,z`. Tekrarlar/yavaş gelen sıra uygulanmaz |
| Sunucu → istemci | snapshot | `tick`, `peers[{id,x,z,yaw,speed,ack}]`, 20 Hz tam görüntü |
| Sunucu → istemci | error | protocol, room, full, capacity |

60 Hz ortak hareket çözümü ve tick tabanlı giriş zaman aşımı. Oda başına dört bağlantı, süreç başına 32 oda, en çok 128 WebSocket. Ping/pong, son oyuncu çıkınca oda temizliği, sınırlı payload ve kapanış süresi. İstemci artan snapshot’ı kabul eder ve son konuma yaklaşır. İstek sırası aynı bağlantı boyunca geçerlidir. Snapshot deltasına, bağlantı devralmaya, prediction/reconciliation’a ve savaş protokolüne P3’te geçilir.

Oda kodu erişim kolaylığı sağlar. Kimlik doğrulama ve kalıcı ekonomi yoktur. Online karakterler ileride sunucu otoritesiyle oluşturulacak. Çevrimdışı kaydın altınını veya eşya kimliğini online ekonomiye serbestçe aktarmak çoğaltma riski taşır. Güvenli ilk model, offline görünüm ayarları aktarılırken online ilerlemeyi sunucu karakteri olarak ayrı başlatmaktır. Tek karakter oturumu, takas atomikliği, idempotent işlem anahtarları ve tekrar bağlanma modelinin P3/P7’de tasarlanıp doğrulanması gerekir.
