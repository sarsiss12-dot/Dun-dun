# Kalıcı kayıt ve kimlik

## Uygulandı

Yerel arşiv şeması 2, eski arşiv 0 ve 1’i okuyup sefer listesi ekler. Karakter ve dünya alt şemaları 1. Üç karakter yuvası, 80 yerel dünya ve üç eşzamanlı kayıtlı yerel sefer sınırı uygulanır. Aynı dünya aynı anda tek yerel sefer tutar. Boyut sınırı 512 kB.

Sefer durumu dünya kimliği, derinlik, seed, normalleştirilmiş seçenekler, jeneratör sürümü ve checksum ile tekrar kurulur. Oyuncu ve düşmanlar, RNG, saldırı hedefleri, can/stamina/mana, ırksal bekleme, sarf, anahtar, kapılar, tuzak, kırılan nesne, zemin ganimeti, XP listesi ve taşınan eşyalar aynı IndexedDB işlemiyle yazılır. Geçerli önceki arşiv ayrıca korunur. Yüklemede dungeon tanımı yeniden üretilir ve kontrol edilir. Oda değişimi, önemli olay veya 120 simülasyon adımı kayıt tetikler. Sayfadan ayrılmadan önce son kayıt en iyi çabayla denenir. Sert kapanış en son tamamlanmış kontrole düşer. Devralma kimliği ve adım sayacı eski sekmenin yazmasını engeller. Sefer kaydı ve ödül aktarımı aynı işlemdir.

Çevrimiçi profiller için tek sunuculu, işlem destekli SQLite adaptörü var. `ABYSS_DB_PATH` mevcut kalıcı dizindeki dosyayı gösterir. `node:sqlite` Node 22’de deneysel uyarı verebilir. SQL worker simülasyon döngüsünden ayrı çalışır. WAL, foreign key, benzersiz hesap/yuva/ödül/sonuç anahtarları, şema 0→1→2→3 geçişi ve revision kontrolü etkin. Karakter ve dünya yazmaları ayrı mağazalardır. Ödül defteri ve karakter değişikliği aynı SQL işleminde yazılır. Dünya derinliği yalnızca ev sahibi dünyasındaki başarı ile ilerler. Aktif karakter ve dünya kiraları tek süreçte birlikte yönetilir.

Sunucu 256 bit oturum ve kurtarma anahtarı üretir. Veritabanında SHA-256 özeti tutulur. Oturum 30 gün geçerlidir. Cookie HttpOnly ve SameSite=Strict taşır. HTTPS üzerinden Secure kullanılır. Kurtarma ile oturum yenilenince önceki istek cookie’si iptal edilir. Çıkış aktif WebSocket’i ve reconnect yetkisini de iptal eder. Oda reconnect anahtarı tek kontrolcüye ve doğrulanmış cookie’ye bağlıdır. Oda katılımı hesap sahipliğini denetler. Sunucu çevrimiçi karakter yaratırken ad, ırk, kök ve uygun görünüm alanlarını işleyip XP, altın ve ekipmanı kendisi atar.

## Kısmen uygulandı

Alpha.6’da sahibi kayıtlı dünyayı seçince ve bütün takım doğrulanmış gezginlerden oluşunca aktif sefer worker’a yazılır. Günlük dünya, roster, oda, sefer ve jeneratör kimliklerini, oyuncu ve düşman durumunu, RNG’yi, anahtar/kapıyı, mermileri, geçici etkileri, kazanılan XP’yi, zemin ganimetini ve taşınan eşyayı kapsar. Yaklaşık iki saniyelik rutin kaydın yanında önemli olay ve oda geçişinde yazma kuyruğu vardır. SIGTERM kuyruğu boşaltır. Okuma checksum ve dizilim denetler. Son kayıt bozuksa geçerli önceki revizyon kullanılır. Kurtarılan odaya aynı profil ve gezginle girilir. Protokol yeni bağlantı anahtarı üretir. Süreç kaybı son tamamlanmış revizyondan sonraki eylemleri geri alabilir. Yerel arşivin önceki kopyasına dönüş, son kontrolden beri olan oyunu geri alabilir. Çevrimdışı arşiv güven sınırının dışındadır.

## Bloke

Render Free bağlı kalıcı dosya sistemi olmadan `temporary` modunda çalışır. Production karakter/dünya kalıcılığı için gerçek, yetkili depolama gerekir. SQLite yolu Free sunucunun geçici diskine ayarlanmamalıdır. Birden çok sunucu örneği planında dağıtık kiralar ve paylaşılan işlemsel depo gerekir.

## Planlandı

Birden fazla web süreci için dağıtık canlı oda sahipliği, güvenli kurtarma anahtarı rotasyonu ve yedek otomasyonu.

Sefer sonucu karakter kazanımlarını, kalan sarfı, eşya konumlarını, dünya sonucunu ve idempotency anahtarını aynı SQL işleminde yazdırır. Yenilgide yeni altın aşağı yuvarlanmış yarıya düşer. Tutarlı çalışma için tek süreç kullanılır. Aktif sefer 15 saniyelik sahiplik kirası ve revision ile korunur. SQL gecikmesi simülasyon adımlarından ayrı kalır. Kaynak ve kurtarma testleri [Alpha.6 kayıt raporunda](../reports/ALPHA6-PERSISTENCE.md).

## Alpha.7 yayın bariyeri

Normal hareket checkpoint’i rutin aralıkla alınır. Envanter hassas sefer olaylarından doğan görünüm, journal yazısı geri dönene kadar yayımlanmaz. Mühimmat, eşya bırakma, sarf, oda geçişi, kapı, XP ve sonuç olayları aynı authoritative oturum revizyonunda kalır. Sert süreç kapanışında 15 saniyelik lease doğal olarak sona erer. Kalıcı dosyalı SQLite tek web süreci için doğrulandı. Yerel arşiv 2 ve SQLite 3, eksik yığın ve rütbe alanlarını eski varsayılan olarak okur.

Alpha.7 için gerçek PostgreSQL adaptörü bu aşamada açıktı. Alpha.8 doğrulaması aşağıda.

## Alpha.8 · PostgreSQL

Gerçek `pg` istemcisi SQL worker dışında simülasyona bağlanmaz. SQLite şema 3 aynı desteklenen biçimde kalır. PostgreSQL `abyss_schema` sürümü 1. İşlem katmanı iki adaptör için ortaktır. PostgreSQL, benzersiz profil yuvası, öğe konumu, işlem/ödül makbuzu, aktif dünya/oda ve roster kısıtlarını uyguluyor. Parametreli SQL, revizyon, atomik sonuç aktarımı ve 15 saniyelik sahiplik çiti ortak kuralları izler.

PostgreSQL işlemleri bir bağlantıda READ COMMITTED ve transaction advisory lock ile sıralanır. Kilit 2,5 s, SQL 4 s, istemci sorgusu 5 s, bağlantı elde etme 3 s ile sınırlandırılır. Başarısız sorgu transaction’ı geri alır. Belirsiz commit sonucunda aynı istek kimliğiyle çağıran taraf güvenle sorgulayabilir veya tekrar deneyebilir. Worker başlangıcında uyuşmayan şema/bağlantı `unavailable` döndürür. Başlatılmış havuzun kesinti sonrası erişimi yeniden denenir. Ana tick SQL beklemez. Ayrı veritabanı worker’larıyla aynı işlem makbuzu sınandı. Oda ve takas koordinasyonu için tek Node web süreci desteklenir.

### Kurulum ve kurtarma

- Yetkili özel PostgreSQL veritabanında uygulama için ayrı rol ve şema kullan. İlk açılış rolün şemasında migration işlemi yapar. Bağlantı satırı Render veya işletim sistemi secret ayarında `DATABASE_URL` olarak saklanır. Dev SQLite için `ABYSS_DB_PATH` kullan. Free geçici modda ikisini de boş bırak.
- Production’da sağlayıcının CA zincirini doğrula ve bağlantıyı `sslmode=verify-full` ile kur. `sslmode=disable` yalnızca yerel loopback kontrat testine ayrılır. Ortama iki adaptör birden tanımlanırsa sunucu açılışı reddedilir.
- Yedek için sağlayıcı snapshot’ı veya `pg_dump --format=custom --dbname=service=abyss --file=abyss.dump` kullan. `pg_service.conf` ve parola dosyasını çalışma ağacı dışında sakla. Geri yüklemeyi ayrı veritabanında `pg_restore --dbname=service=abyss_restore abyss.dump` ile dene. Web sürecini durdurduktan sonra bağlantıyı doğrulanmış veriye geçir. SQLite taşımada WAL’ı da kapsayan `sqlite3 .backup` al ve restore testini ayrı dosyada çalıştır. İki depolama motoru arasında canlı veri dönüştürücü henüz yok.
- Yerel test `ABYSS_TEST_DATABASE_URL` sağlandığında ayrılmış test veritabanında rastgele şema açıp sonunda siler. Gerçek PostgreSQL 17.12 üzerinde test edilir. Production ilk bağlantısı, TLS trafiği, limitler ve geri yükleme saha doğrulaması açık. [Kalıcılık sonuçları](../reports/ALPHA8-PERSISTENCE.md)

## Alpha.9

Alpha.9 yerel arşiv 2, SQLite 3 ve PostgreSQL 1 şemalarını korur. Kayıt işlemleri ve aktif sefer journal'ı değişmedi. Yalnız görünüm tercihleri şema 5'e taşındı. Yetkili production PostgreSQL bağlantısı ve dağıtık geçiş bu fazda açık kalır.

## Alpha.13

Geçici şablon alımı yerel seviye, eşya, SP veya dünya derinliğini içe aktarmaz. Oda RAM’inde sefer sonucu ve ayrı kişisel depo vardır. Yerel Abyss’ten oda açarken önce yerel kayıt işlemi denetlenir ve ilk geçerli snapshot gelene kadar solo durum korunur. SQLite 3, PostgreSQL 1 ve yerel arşiv 2 kullanılır. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
