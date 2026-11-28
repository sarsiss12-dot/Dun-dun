# Kalıcı kayıt ve kimlik

## Uygulandı

Yerel arşiv şeması 2, eski arşiv 0 ve 1’i okuyup sefer listesi ekler. Karakter ve dünya alt şemaları 1. Üç karakter yuvası, 80 yerel dünya ve üç eşzamanlı kayıtlı yerel sefer sınırı uygulanır. Aynı dünya aynı anda tek yerel sefer tutar. Boyut sınırı 512 kB.

Sefer durumu dünya kimliği, derinlik, seed, normalleştirilmiş seçenekler, jeneratör sürümü ve checksum ile tekrar kurulur. Oyuncu ve düşmanlar, RNG, saldırı hedefleri, can/stamina/mana, ırksal bekleme, sarf, anahtar, kapılar, tuzak, kırılan nesne, zemin ganimeti, XP listesi ve taşınan eşyalar aynı IndexedDB işlemiyle yazılır. Geçerli önceki arşiv ayrıca korunur. Yüklemede dungeon tanımı yeniden üretilir ve kontrol edilir. Oda değişimi, önemli olay veya 120 simülasyon adımı kayıt tetikler. Sayfadan ayrılmadan önce son kayıt en iyi çabayla denenir. Sert kapanış en son tamamlanmış kontrole düşer. Devralma kimliği ve adım sayacı eski sekmenin yazmasını engeller. Sefer kaydı ve ödül aktarımı aynı işlemdir.

Çevrimiçi profiller için tek sunuculu, işlem destekli SQLite adaptörü var. `ABYSS_DB_PATH` mevcut kalıcı dizindeki dosyayı gösterir. `node:sqlite` Node 22’de deneysel uyarı verebilir. SQL worker simülasyon döngüsünden ayrı çalışır. WAL, foreign key, benzersiz hesap/yuva/ödül/sonuç anahtarları, şema 0→1→2 geçişi ve revision kontrolü etkin. Karakter ve dünya yazmaları ayrı mağazalardır. Ödül defteri ve karakter değişikliği aynı SQL işleminde yazılır. Dünya derinliği yalnızca ev sahibi dünyasındaki başarı ile ilerler. Aktif karakter ve dünya kiraları tek süreçte birlikte yönetilir.

Sunucu 256 bit oturum ve kurtarma anahtarı üretir. Veritabanında SHA-256 özeti tutulur. Oturum 30 gün geçerlidir. Cookie HttpOnly ve SameSite=Strict taşır. HTTPS üzerinden Secure kullanılır. Kurtarma ile oturum yenilenince önceki istek cookie’si iptal edilir. Çıkış aktif WebSocket’i ve reconnect yetkisini de iptal eder. Oda reconnect anahtarı tek kontrolcüye ve doğrulanmış cookie’ye bağlıdır. Oda katılımı hesap sahipliğini denetler. Sunucu çevrimiçi karakter yaratırken ad, ırk, kök ve uygun görünüm alanlarını işleyip XP, altın ve ekipmanı kendisi atar.

## Kısmen uygulandı

Çevrimiçi basit XP/SP ve sonuç altını kalıcıdır. Aktif odalar ve sefer durumları süreç RAM’inde tutulur. Sunucu yeniden başladığında aktif sefer durumundan devam, dağıtık oturum kilidi, sunucu tarafı depo/sarf kullanımı ve çevrimiçi eşya ekonomisi kapsam dışı kalır. Yerel arşivin önceki kopyasına dönüş, son kontrolden beri olan oyunu geri alabilir. Çevrimdışı arşiv güven sınırının dışındadır.

## Bloke

Render Free bağlı kalıcı dosya sistemi olmadan `temporary` modunda çalışır. Production karakter/dünya kalıcılığı için gerçek, yetkili depolama gerekir. SQLite yolu Free sunucunun geçici diskine ayarlanmamalıdır. Birden çok sunucu örneği planında dağıtık kiralar ve paylaşılan işlemsel depo gerekir.

## Planlandı

Kalıcı Run ve Inventory depoları, yeniden başlatma kurtarması, ikinci cihazdan devam, güvenli kurtarma anahtarı rotasyonu, SQL yedekleme/geri yükleme otomasyonu ve sunucu otoriter takas.
