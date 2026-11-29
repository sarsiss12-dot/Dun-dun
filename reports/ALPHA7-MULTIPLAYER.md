# Alpha.7 · Multiplayer ve lobi

Protokol 6, 32 bit üstü delta alanında ACK, uzuv ve germe değişikliklerini birlikte doğru çözer. İki Chromium ve iki protokol istemcili üç bağımsız deneme dört oyunculu lobi, hazır, başlangıç, ağ görünümü ve otomatik reconnect’i geçti. Chromium ikinci başlangıçta yaklaşık 9–28 s ek süre kullandı. Menü ve modal arkasındaki çizim sıklığı düşürüldü, tekrarlı başlangıç ayar ekranı kaldırıldı, aşama süreleri kaydedildi. A/B kontrollü GPU profili kesin timeout kök nedenini ayırmadı.

Lokal protokol, SQLite ekonomi ve Chromium farklı test gruplarıdır. Fiziksel dört cihazlı WAN, production WSS, tam uzun doğrulanmış ekonomi ve aynı anda tüm yeni savaş eylemlerini kapsayan sefer matrisi açık. [Deneme 1](alpha7-lobby-1.json) · [Deneme 2](alpha7-lobby-2.json) · [Deneme 3](alpha7-lobby-3.json)

Ara derleme 31 dakika 5 saniye çalıştı. Dört protokol istemcisi 24 reset ve 22 reconnect tamamladı. 50/100/200/400 ms RTT, jitter ve uygulama seviyesinde delta atlama kullanıldı. Son gönderilen kodun kısa koşusu ayrı kaydedilir. İstemci sayaçları her oyuncunun son aktarım bağlantısına aittir. [Uzun koşu](alpha7-soak-progress.json)

Son kodla tekrar 3 dakika 54 saniye sürdü. Dört protokol istemcisi üç reset ve üç reconnect tamamladı. Bu denemede 0/50/100 ms RTT koşulları örneklendi. Önceki 31 dakikalık koşu 200/400 ms koşullarını da içeriyordu. [Son kod koşusu](alpha7-soak-final.json)
