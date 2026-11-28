# Alpha.5 kayıt ve güvenlik

Yerel IndexedDB şema 2 aktif seferi, oyuncu/düşman durumunu, RNG, açılan kapılar ve sandıklar, kırılan nesneler, tuzak kapatma, kazanılan XP ve eşya kimlikleriyle birlikte saklar. Yeniden yükleme seed, jeneratör ve checksum’ı karşılaştırır. 120 simülasyon adımı, oda geçişi ve önemli olaylarda kayıt yapılır. Geçersiz birincil arşivde önceki geçerli kopya seçilir. Eski sekmeden gelen kayıt reddedilir. Sefer sonucu arşivden aktif kaydı kaldırırken tek kimlikle XP/SP, altın ve ekipmanı uygular.

SQLite worker isteğe bağlıdır. Sunucu doğrulanmış profilde üç gezgin saklar. Dünya kayıtları ayrı sahiplik ve revision taşır. Tek süreçte aynı karakter veya dünya eşzamanlı ikinci odada kontrol edilemez. Kayıtlı çevrimiçi gezgin kendi odasında solo oynayabilir veya bir arkadaşın odasına girebilir. Çevrimdışı XP, altın ve eşyalar sunucu yaratımına aktarılamaz.

Gerçek Node süreci kapatılıp aynı yerel SQLite dosyasıyla yeniden başlatıldı. Önceki doğrulanmış oturum, karakter ödülü ve tamamlanmış dünya derinliği geri geldi. SQLite tetikleyicisiyle ödül kaydı ile karakter güncellemesi arasına hata yerleştirildi. İki değişiklik geri alındı. Aynı event daha sonra bir kez uygulanabildi. Başka profile erişim, dördüncü slot, eşzamanlı kontrolcü, yetkisiz reconnect ve iptal edilen cookie reddedildi. [Ham kayıt](alpha5-storage-tests.json) · [Doğrulanmış profil ekranı](screenshots-alpha5/expedition/13-verified-traveler.png)

Kalıcı çevrimiçi aktif sefer journal’ı, üretim veritabanı ve ekonomi işlemleri açık. Render Free varsayılanı `temporary`. Kalıcı dosya konumu kendiliğinden seçilmez. Mevcut depolama ayarları ve güven sınırı [PERSISTENCE.md](../docs/PERSISTENCE.md).
