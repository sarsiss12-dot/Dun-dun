# Alpha.9 · Kayıt ve güvenlik

Yerel arşiv 2, SQLite 3, PostgreSQL 1 ve ağ protokolü 7 devam ediyor. İstemci tercih şeması 5 yeni joystick kipini saklıyor. Önceki joystick düzenleri Sabit ile açılır. Yeni doğrulanmış veya çevrimdışı ekonomi alanı oluşturulmadı.

Yerel PostgreSQL 17.12 ve SQLite gerçek süreçlerde çalıştı. Eşzamanlı iki worker aynı makbuzu bir kez yazdı. SQL rollback, miktarlı takas, fiziksel ok ve sarf, SIGKILL sonrası sefer kurtarma ve aynı ganimeti eşzamanlı toplama sınandı. PostgreSQL SIGTERM düzeninde bozuk son checkpoint'ten önceki geçerli kopya açıldı. Yerel TLS testinde HTTPS kimlik doğrulaması, güvenli cookie ve WSS bağlantısı geçti. [PG sert kapanış](alpha9-postgres-crash.json) · [PG kontrollü kapanış](alpha9-postgres-term.json) · [SQLite sert kapanış](alpha9-sqlite-crash.json) · [HTTPS/WSS](alpha9-local-tls.json)

PostgreSQL ilk deneme eski fixture portuna gitti ve bağlantı kurulamadı. Aynı yerel test süreci gerçek dinleme portunda tekrarlandı. Kilit bekleme, bağlantı kesintisi sonrası iyileşme ve geçersiz şemanın reddi çalıştı. [PostgreSQL kurtarma](alpha9-postgres-recovery.json)

Yetkili üretim deposu ve çoklu web süreci açık. Tüm işlem türlerinin ACK öncesi ve sonrası tek matriste birleşimi ve üretim yedek geri yükleme testi yapılmadı.
