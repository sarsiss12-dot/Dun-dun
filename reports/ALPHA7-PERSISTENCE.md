# Alpha.7 · SQLite ve kayıt

SQLite WAL ve FULL synchronous ile tek süreçli doğrulanmış kayıt. Journal kritik sefer olaylarını yayın öncesi işler. Sert `SIGKILL` ile kabul edilmiş işlemler sonrasında gerçek Node yeniden başlatması doğal 15 saniye lease sona erince aynı sefer, iki oyuncu, checksum, harcanmış sarf ve yerdeki eşya durumunu geri yükler. Ayrı `SIGTERM` testi, bozuk son kontrolden önceki geçerli kayda dönüşü sınar. Yetkisiz profil, çift aktif oturum ve aynı ganimeti eşzamanlı alma senaryoları çalışır.

Kabul edildiği bildirilen sefer olayları yayın bariyerine girer. Son rutin kontrolün ötesindeki yalnızca görsel veya henüz kabul edilmemiş hareketler sert kapanışta kaybolabilir. Bütün ekonomik birleşimlerde ayrı ayrı SIGKILL matrisi yapılmadı. PostgreSQL adaptörü tamamlanmadı ve yetkili production veri deposu doğrulanmadı. Free yapılandırması geçici. [SIGKILL](alpha7-economy-sigkill.json) · [SIGTERM](alpha7-economy-sigterm.json)
