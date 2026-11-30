# Alpha.8 · SQLite ve PostgreSQL

PostgreSQL 17.12 gerçek sunucu süreci üzerinde `pg` adaptörüyle kalıcı ekonomi ve sefer çalıştı. SQLite şema 3 korunuyor. PostgreSQL şema 1 migrasyonu profil, karakter, dünya, eşya konumu, işlem makbuzu, benzersiz aktif sefer ve roster kısıtlarını kurar. Her iki adaptör aynı oyun işlemlerini transaction içinde yürütür. [Kurulum ve sınırlar](../docs/PERSISTENCE.md)

İki backend için aynı ekonomi senaryosu tüccar, demirci, profil deposu, birim bazlı takas, SQL trigger ile rollback, iki bağımsız worker’dan aynı makbuz, fiziksel ok, seferde sarf, eşya bırakma ve eşzamanlı pickup’ı sınar. Doğal 15 saniyelik kiradan sonra sert `SIGKILL`, aynı sefer ve roster’ı döndürür. Kontrollü `SIGTERM` senaryosu bozuk son checkpoint’ten önceki geçerli revizyonu kullanır. [PG SIGKILL](alpha8-postgres-1.json) · [PG SIGTERM](alpha8-postgres-0.json) · [SQLite SIGKILL](alpha8-sqlite-1.json) · [SQLite SIGTERM](alpha8-sqlite-0.json)

PostgreSQL kilit hatasında 2.505 ms içinde isteği reddetti. Aynı kimlikle tekrarlandığında yalnız bir işlem işlendi. Test bağlantısı sonlandırıldığında sağlık geri geldi ve onaylanmış kayıt korundu. Desteklenmeyen şema, mevcut satırları değiştirmeden başlatmayı durdurdu. [Bağlantı ve şema kurtarma testi](alpha8-postgres-recovery.json)

Yetkili production PostgreSQL, WAN/TLS veritabanı trafiği, çoklu web süreçli oda sahipliği ve işlem türü başına tam crash matrisi açık. PostgreSQL ile SQLite arasında veri dönüştürme akışı yok. Render Free varsayılan kip `temporary`. Yerel Node ve gerçek PostgreSQL süreçleri ayrı makinelerde ölçülmedi.
