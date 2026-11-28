# Kamera sistemi

TPS varsayılan. V veya mobil üst kamera kontrolü FPS ile TPS arasında geçer. Ayarlar varsayılan modu, FOV değerlerini, omuz uzaklığını ve tarafını, iki hassasiyeti, eksenleri, kamera yumuşatmayı, sarsıntıyı ve FPS baş salınımını saklar. Kamera modu yereldir.

Geçiş 360 ms’lik tersine çevrilebilir bir ağırlığı izler. Konum, bakış noktası ve görüş açısı yumuşak interpolasyonla değişir. Her render adımında oyuncunun göz noktasından yeni kamera noktasına, yakın kesme düzlemini kapsayan hacim kadar şişirilmiş 3D collider sorgusu yapılır. Engel yaklaşması anında sınırlandırılır. Uzaklaşma yumuşatılır. Aynı yöntem duvar, sütun, tavan ve kapı collider’larında kullanılır.

FPS’de yerel dünya modeli gizlenir, özgün rig’in kolları ve silahı kamera koordinatlarında aynı eylemi oynatır. Geometri sahne derinliğini kullanır. Savaş kuralları, menzil ve vuruş penceresi ortak simülasyondadır. TPS serbest facing davranışını korur. FPS yatay bakışı facing niyetine çevirir. Lock-on daha önceliklidir. Saldırı başladığında attackYaw sabitlenir.
