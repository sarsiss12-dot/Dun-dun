# Alpha.9 · TPS ve FPS

Yeni profilde TPS mesafesi 3,10 dünya birimi, omuz ofseti 0,43. Konum ve düşey odak farklı zaman sabitleriyle yumuşar. Girdi yaw ve pitch aynı anda işlenir. Engel boyunca yakın düzlemi kapsayan alan taranır. Engel yaklaşınca kol kısalır ve boşluk açıldığında yumuşak geri döner. FPS/TPS geçişi 220 ms ve iki yönlüdür. Irka, bloğa ve bacak durumuna göre göz yüksekliği sunumda hesaplanır.

Hafif hız FOV'u ve omuz salınımı yeni profilde düşük ayarda başlar ve kapatılabilir. Eski kamera seçimleri saklanır. Saldırı yönü ve menzil ortak simülasyonda eskisi gibi kalır. 100 ters geçiş, duvar ve 30/60/90/120 Hz odağı otomasyonda sınandı. Fiziksel oyuncuda uzun merdiven, uzun silah ve nişan hissi ayrıca ölçülecek. [Kamera tarayıcısı](alpha9-camera-tests.json) · [Birim testi](alpha9-logs/build-unit.txt)

İki sürümün üretim tarayıcısında aynı başlangıç odasında klavyeyle yürürken FPS’ye geçildi. Saldırı ve TPS’ye dönüşün ardından kaçınma denendi. Kayıtlar doğal hareket farkıyla farklı konumlara ulaştı. Alpha.9 aynı oturumda 100 hızlı ters geçişi tamamladı ve TPS’ye döndü. [Alpha.9 oyun klibi](alpha9-camera-motion.webm) · [Alpha.8 referans klibi](alpha9-camera-reference.webm) · [Tarayıcı geçişi ve konumlar](alpha9-camera-motion.json)
