# Alpha.7 · Dungeon ve AI

Jeneratör 5, altı biyom, iki fiziksel kat ve üç üst oda. Üst odalara mevcut 27 basamakla erişilir. Mini harita katı otomatik takip eder, farklı kattaki müttefik sayısını gösterir. 4.000 ana seed ve 4.000 çok katlı, altı biyomlu üretim kontrolü çalışır. Jeneratör 3/4 önceki kayıtlarla saklanır.

Oda grafiği, kapı durumuna bağlı rota ve engel çevresindeki kısa detour korunur. İşitme sprint, yürüyüş, ağırlık, büyü ve kırılmayı kullanır. İki yakın dövüş tehdidinden sonra yeni saldırgan yana kayabilir. Beş rol yeni geometri ve davranış taşır. Yükseklik değişiminde uzun AI/merdiven, arama ve gizlilik geri bildiriminin gerçek koşu matrisi açık.

[Seed, yükseklik ve graph testleri](../tests/dungeon.test.ts)
