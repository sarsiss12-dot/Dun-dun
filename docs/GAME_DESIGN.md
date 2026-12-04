# DUN & DUN: ABYSS · Oyun tasarımı

Bu belge kalıcı tasarım kararlarını ve hedef içerikleri saklar. Üretimdeki özelliklerin durumu [ROADMAP.md](ROADMAP.md) dosyasındadır.

## Vizyon

Birincil platform Android, mobil oynanış yatay ekranda. PC uyumlu, varsayılan omuz arkası TPS ve oynanabilir FPS sunan 3D Soulslike aksiyon RPG. Roguelite dungeon zincirleri kalıcı karakter gelişimi, Abyss, sınıflar, ırklar, co-op, prosedürel ekonomi ve ganimet, sınırlı çanta, bölgesel hasar, dinamik rakipler, tuzaklar ve çevre etkileşimleriyle birleşir.

Dungeon çekirdeği ileride krallıklar, şehirler, köyler, yollar, kaleler, nehirler, dağlar, biyomlar, NPC’ler, ticaret, siyasi ilişkiler, loncalar ve krallık savaşları olan prosedürel açık dünyaya büyür. Karakter, savaş, envanter, animasyon, dünya kaydı ve multiplayer sözleşmeleri bu geçişte yaşayabilmeli. Açık dünya chunk akışı, çok kat, sahne kimliği ve doğrulanabilir seed bu hedefi destekler.

Özgün prosedürel varlıklar, orta detaylı el boyaması fantastik görünüm, okunabilir insansı anatomi ve düşük profilde bile okunur zemin/düşman/tuzaklar. Resmî sanat yönü B / Painted Fantasy Grimdark. Soğuk mahzen, sıcak meşale, stilize koyu kan ve yıpranmış yüzeyler hedeflenir. Sanat yönü kalite profilinden bağımsız. Android multitouch ve düzenlenebilir HUD, PC klavye/fare, tam ekran ve PWA kurulum kabuğu, daha sonra gamepad ve APK.

Oyun solo ve 1–4 oyunculu co-op çalışır. FPS yatay bakışı karakter yönü niyeti olarak kullanır; TPS serbest kamera saldırı yönünü belirlemez. İki moda aynı stamina, hasar ve menzil kuralları uygulanır. Kan ve gore yoğunluğu oyuncu tercihidir.

## Karakter ve dünya

- Üç bağımsız karakter slotu. Karakter yaratma ve dünya yaratma ayrı ekranlar ve kayıtlar.
- Karakter XP, SP, altın, ekipman, görünüm, ırk ve sınıfı taşır. Singleplayer karakteri arkadaş dünyasına katılabilir. Sunucuya transfer ayrımı aşağıda belirtilir.
- Dünya seed, zorluk, dungeon zinciri ve ilerlemeyi tutar. İlk aşamada katı dünya slot sınırı yok.
- Yüz, burun, çene, ten, saç, sakal, göz, fizik ve sınırlı boy özelleşir. Canlı 3D karakter döndürme ve animasyon önizlemesi. Boy ve fizik görünümünün hitbox avantajı vermesini engelle.

## Abyss güvenli merkezi

3D dolaşılabilir merkezde tüccar, demirci, yetenek geliştirme alanı, genel depo, antrenman alanı, görsel dungeon rota haritası, boyut kapısı, co-op grup hazırlığı ve oyuncular arası takas var. Başlangıç deposu 100 yuva. Aynı oyuncunun üç karakteri depoyu paylaşabilir. Oyuncular arası depolar ayrıdır. SP yalnız Abyss’te harcanır.

Dungeon başarıyla tamamlanırsa veya oyuncu ölürse Abyss’e dönülür ve kalıcı karakter yaşar. Başarıda sefer altınının %100’ü, ölümde %50’si korunur. Eski Abyss altını etkilenmez. XP, SP ve çantadaki yeni eşyalar korunur, harcanan sarflar geri dönmez. Kaybedilen uzuvlar merkeze dönüşte otomatik yenilenir. Co-op diriltme fırsatı, seyirci modu ve güvenli grup dönüşü sağlar.

## Dallanan dungeon zinciri

- Başarı her aşamada seed tabanlı iki veya üç rota açar. Abyss haritası biyom, zorluk, hazine ve altın, SP, XP, nadir eşya, elit yoğunluğu, boss, tuzak ve özel koşul/risk bilgileri gösterir.
- Rota türleri hazine, gelişim, av, boss, lanetli, kayıp tapınak, tüccar ve bilinmeyen.
- Başarısızlık sonraki aşamayı açmaz. Mevcut rota veya açık diğer rotalar tekrar denenebilir. Tekrar ödülü çoğaltma veya kolay sınırsız üretim doğurmamalı.
- Dünya yaratımında kısa, uzun ve sonsuz zincir. Yaklaşık her beş dungeon’da bir önemli mücadele veya özel boss olabilir.

### Dungeon üretimi

Mantıksal oda bağlantı grafiği ve fiziksel 3D yerleşim. Alternatif yollar, gizli oda, hazine, elit oda, tuzak odası, kilit/anahtar, kırılabilir duvar, çok kat, köprü/merdiven/asansör, kısa yol, boss ve çıkış. Üretim erişilebilirlik, çakışma ve çözülebilirlikle doğrulanır. Irk ve sınıf avantajları alternatif yol açabilir. Her seed temel kadroyla çözülebilir.

Biyomlar yeraltı mezarları, terk edilmiş madenler, mantar mağaraları, donmuş tapınaklar, volkanik demirhaneler, sular altındaki harabeler, lanetli kutsal alanlar, organik yaratık kovanları, antik krallık harabeleri ve kristal mağaralarıdır. Her biyomun mimarisi, düşmanı, tuzağı, sesi, müziği, dekoru, tehlikeleri ve ganimeti özgündür.

Tuzaklar zemin mızrağı, duvar oku, sallanan balta, alev püskürtücü, zehirli gaz, çöken zemin, yuvarlanan kaya, büyülü rün, kilitlenen oda ve zamanlı mekanizma. Okunabilirlik ve etkisizleştirme önceliklidir. Bazıları düşmanlara karşı da kullanılabilir.

## Sınırlı çanta ve ekonomi

| Çanta | Yuvalar | Altın |
| --- | ---: | ---: |
| Yıpranmış | 6 | Ücretsiz |
| Gezgin | 10 | 400 |
| Maceracı | 14 | 1.200 |
| Sefer | 18 | 3.000 |
| Uçurum | 24 | 7.500 |
| Boyutsal | 30 | 15.000 |

Fiyatlar başlangıç dengelemesidir. Çantalar Abyss tüccarında altınla alınır. Başta Abyss’ten dungeon’a en çok üç sarf (iksir, bandaj, parşömen, onarım malzemesi) götürülür. Irksal ek istisna İnsan pasifidir. Sarf ve yedek ekipman çanta yuvası kullanır, kuşanılmış zırh ve silah kullanmaz. Dungeon ganimeti sınırlı istiflenir. Yer açmak için yere bırakılan eşya sahnede fiziksel kalır ve sahibi veya başka bir oyuncu alabilir. Sefer kapanışında yerde kalanlar kaybolur. Çanta doluluğu, dodge kalitesini etkileyen kuşanılmış ekipman ağırlığından ayrı izlenir.

## Ganimet ve envanter

Düşman, kap ve sandık altın, SP, silah, zırh, kalkan, aksesuar, iksir, parşömen, rün, anahtar, üretim malzemesi ve özel nesne verebilir. Düşman türleri ayrı loot table kullanır. Nadirlik sırası sıradan, yaygın olmayan, nadir, epik, efsanevi ve lanetli.

Bazı eşyalar mekanik değiştirir. Ağır saldırıda alev dalgası çıkaran kılıç, parry ile mana veren kalkan ve kusursuz dodge’dan sonra özel saldırı açan hançer örneklerdir. Envanterde canlı karakter, ekipman yuvaları, eşya karşılaştırma, açıklama ve yere bırakma bulunur.

## Multiplayer ve takas

- 1–4 oyunculu co-op, oda kodu, lobi ve kendi kalıcı karakteriyle katılım. Karakter, dünya ilerlemesinden ayrıdır.
- Sunucu otoriter simülasyon, client prediction, reconciliation, interpolation, yeniden bağlantı, snapshot ve delta, sıralı komut, idempotency ve protokol sürümü kontrolü. Aynı karakterin eşzamanlı iki oturumu önlenir.
- Altın ve eşya doğrudan takas edilebilir. Altın hediye edilebilir. SP/XP aktarılamaz. Yere bırakılan eşyayı diğer oyuncular alabilir. Her eşya benzersiz kimlik taşır.
- Takas iki tarafın onayını alır. Teklif değişince iki onay da sıfırlanır. Envanter kapasitesi kontrol edilir. Sonuç atomik işlenir. Kopma güvenli iptal getirir. Çifte ödeme ve çoğaltma engellenir.
- Yerel offline ilerleme cihaz sahibinin kontrolündedir. Online ilerleme sunucu tarafından doğrulanır. Sunucuya güvenli geçişte görünüm taşınabilir, online envanter ve ekonomi sunucuda bağımsız başlar. Offline ilerlemenin online ekonomiye doğrulanmış aktarımı henüz çözülmemiştir. Bağlantı kopması ve Render’ın geçici diski online kayıt kaynağı olamaz. Ücretli çalışma zamanı zorunlu tutulmaz.

## Irklar

Her ırkta iki özgün pasif, bir aktif, doğal dezavantaj ve kendine özgü dodge eğilimi. Irksal aktif başlangıçta açıktır ve sınıftan bağımsızdır. Her ırk tüm sınıfları seçebilir. Irksal alternatifler erişilebilirliği bozmaz.

| Irk | Pasif 1 | Pasif 2 | Aktif | Dezavantaj |
| --- | --- | --- | --- | --- |
| İnsan | Doğuştan Öğrenci, başka temel sınıftan sınırlı yetenek | Hazırlıklı Gezgin, kapasiteye tabi bir ek sarf | İkinci Nefes, stamina ve kısa toparlanma avantajı | Düşük lanet direnci |
| Elf | Keskin Duyular, gizli geçit ve tuzak algısı | Dans Eden Bıçak, kusursuz dodge sonrası ilk saldırı hızlı | Rüzgâr Adımı, düşman içinden geçebilen hızlı atılış | Düşük azami can |
| Cüce | Taşın Hafızası, gizli taş mekanizması ve zayıf duvar algısı | Usta Demirci, dungeon’da sınırlı onarım | Deprem Darbesi, düşman sarsma ve kırılabilir nesne hasarı | Kısa dodge |
| Ork | Kan Kokusu, ağır yaralı yakın düşmanı algılar | Kaba Kuvvet, belirli kapıları açar ve duruş kırınca stamina kazanır | Savaş Narası, zayıfları korkutur, güçlüyü sarsar | Yavaş mana yenilenmesi |
| Külsoylu | Lanetle Beslenme, lanet altında saldırılardan karanlık enerji | Ruh Hasadı, aktif yetenek için düşmandan ruh parçası | Ruh Patlaması, ruhu alan hasarı ve sınırlı iyileşmeye çevirir | Düşük normal iyileştirme |
| Sürüngen Halkı | Soğukkanlı Avcı, hareketsizken zor fark edilir | Doğal Rejenerasyon, savaş dışında hafif/bölgesel yaraları iyileştirir | Deri Değişimi, zehir, kanama ve yavaşlamayı temizler | Düşük soğuk direnci |

### Sınıf ağacı

Ana ilerleme yapısı **3 kök / 9 temel / 18 uzmanlık / 36 ileri dal**. Her temel sınıf iki uzmanlık açar, her uzmanlığın iki ileri dalı olur. İleri dal isimleri ve kuralları P8’de netleşir. Her ırk her sınıfı seçebilir. Irksal aktif/pasif yetenekler sınıf ağacından bağımsızdır.

| Başlangıç kökü | Temel sınıflar | Görsel başlangıç ve yön |
| --- | --- | --- |
| Çiftçi | Savaşçı, Barbar, Dövüşçü | Yamalı gömlek, yıpranmış pantolon, eski bot, basit eski dirgen. Yakın dövüş ve fiziksel güç. |
| Serseri | Haydut, Okçu, Korucu | Yırtık kapüşon veya dış giyim, ip kemer, eskimiş deri/kumaş, paslı hançer. Çeviklik, gizlilik ve uzun menzil. Okçu bu kola bağlıdır. |
| Öğrenci | Büyücü, Ruhban, Okültist | Yamalı cübbe, kumaş ayakkabı, basit ahşap asa. Yeni başlayan büyü, ritüel ve ruhbanlık. Okültist bu kola bağlıdır. |

Oyuncu yoksul ve mütevazı başlar. Başlangıç ekipmanı basit gereçlerden ve paçavralardan oluşur. Kahramanlık silüeti ve donanımı ilerlemeyle kazanılır. Laboratuvardaki görüntüler ekipman konseptini doğrular. Ortak yetenek ağacı, silah ustalıkları ve sınıflar arası co-op komboları korunur. Uzmanlıkların ayrı mekanik, aktif/pasif, kaynak ve taktik farkları olacak.

### XP, SP ve istatistikler

XP karakter seviyesi ve uzmanlık erişimini, SP yetenek öğrenimi ve geliştirmeyi yönetir. SP düşman, elit, boss, sandık, kırılan fıçı/vazo, gizli oda ve özel olaylardan kazanılır. Yalnız Abyss’te harcanır. Temel istatistikler Vitality, Endurance, Strength, Dexterity, Intelligence, Faith, Willpower ve Perception. Dodge kalitesi ırk, sınıf, kuşanılmış ekipman ağırlığı, taşıma kapasitesi, pasif ve bölgesel yaralanmadan oluşur. Çok çevik, çevik, normal, ağır, çok ağır ve aşırı yükte kullanılamayan dodge seviyeleri.

Alpha.10 uygulaması altı statı kullanır (Güç, Çeviklik, Dayanıklılık, Zekâ, İrade, Algı). Çeviklik dodge mesafesi ve bedelini, Algı yay/arbalet hasarı, tuzak hasarı ve 7+ düzenek sezmesini değiştirir. İkisinin etkisi 15’te tavan yapar. [Stat etkileri](../reports/ALPHA10-STAT-EFFECTS.md)

## Savaş, bölgesel hasar ve kırılma

Can, stamina, hazırlık/aktif/toparlanma, gerçek zamanlı hitbox veya sweep, kısa dodge dokunulmazlığı, yönlü blok, parry, duruş, stagger ve ölüm. Aynı saldırı hedefe bir kez işler. Serbest kamerada savurma, saldırı başında karakterin kendi facing yönüne kilitlenir. Hedef kilidinde başlangıç yönü rakiptir. Hareket, bakış ve vuruş yönleri ayrı kalır. Okunabilir animasyon, silah izi, kontrollü hit-stop, kıvılcım, ses, parçacık ve kamera sarsıntısı. Hit-stop yalnız sunumda. Organik hedeflerde yönlü stilize kan, zemin/duvar izi ve kapatma ayarı. İskeletlerde kemik, golemlerde taş parçası. Fıçı/vazo kırılabilir, tek sefer ödül üretir, parçalar sınırlı ömürlü. Bu altyapı duvar, kapı, mobilya, sandık ve tuzaklara genişler.

Baş, gövde, sağ/sol kol ve sağ/sol bacak sağlam, yaralı, kaybedilmiş olabilir. Ağır saldırı, kritik ve tuzak uzuv kaybı yaratabilir. Kol kaybı silah/kalkanı değiştirir, bacak kaybı hareket ve dodge’u değiştirir. Tek elli alternatif hareketler ve AI tepkileri gerekir. Boss’larda kırılabilir zırh ve özel uzuvlar. Bandaj kanamayı keser, rejenerasyon parşömeni uzuv getirir, ruhban da onarabilir. Abyss tüm uzuvları yeniler. Yaralanma oyuncuyu tamamen işlevsiz bırakmamalı.

## Düşman AI

Bileşenler devriye, görüş, işitme, son bilinen konum, araştırma, takip, saldırı, blok, parry, geri çekilme, menzil koruma, çevreleme, alarm, müttefik desteği, grup taktiği, yaralanmaya uyum ve boss fazları. Düşmanlar oyuncuyu sürekli bilmez. Co-op dağılımı bütün düşmanların tek oyuncuya yüklenmesini önler. Düşman toplulukları birbiriyle savaşabilir.

## Özgün müzik ve ses

Sesler ve müzik proje kodu veya proje içinde üretilen dosyalardan gelir. Menü, Abyss, biyom, keşif, savaş, elit, boss, ölüm ve zafer müzikleri ve dinamik katmanlar sonraki üretimdedir. Meşale, su damlası, zincir, yankı, yaratık, ayak sesi, büyü ve tuzak ambiyansı gerekir. İlk faz kılıç, darbe, blok, ayak sesi, kırılma ve meşale seslerini sentezler.


## Alpha.4 oynanabilir durum
Uygulandı. Altı ırk, üç kök, üç gezgin yuvası, 66 sınıf veri düğümü, ayrı dünya kayıtları, sefer XP/SP/altın aktarımı, yerel çanta ve Abyss. Önceki ırk adları İnsan, Elf, Cüce, Ork, Külsoylu ve Sürüngen Halkı olarak korunur.
Kısmen uygulandı. İki seviye eğimle bağlanıyor. Irksal modifier’lar yaşam, dodge ve mana hesaplarına bağlandı. Sınıf geçişi ve tam yetenek setleri planlandı. Çevrimiçi kalıcı ekonomi ve gerçek Android doğrulaması bekliyor.

## Alpha.5 RPG döngüsü

**Uygulandı.** Yerel sınıf geçişi, kök yetenekleri, üç rota, altı çanta ve altı sarf oyun akışına bağlandı. İsteğe bağlı doğrulanmış profil aynı çevrimiçi karakteri solo ve co-op dünyasında kullanır. Ev sahibinin dünya ilerlemesi katılımcı karakterlerin ilerlemesinden ayrıdır.

**Kısmen uygulandı veya planlandı.** Yerel ve doğrulanmış ekonomi güven alanları ayrıdır. Sıfırdan başlama kuralı, onaylı ırklar ve 3/9/18/36 ağacı korunur. Tam ırk pasifleri, NPC hizmeti, sınıf yeteneği aileleri ve ticaret sonraki faza kalır.

## Alpha.6 oynanabilir kapsam

Kayıtlı çevrimiçi sefer ve ekonomi kabul edilen tasarımın SQLite uygulamasını kullanır. İstasyon ile takas kimliği ve eşya sahipliğini sunucu doğrular. Offline arşiv ayrı güven alanında kalır. 3/9/18/36 yapısı ve 5/15/30 koşulları sürer. Kökler mütevazı başlangıç ekipmanını korur. Dokuz temel sınıfta 27 yetenek çalışır. Uzmanlık ve ileri dal verileri vardır, kendi yetenekleri açık kalır.

İki katlı jeneratör yeni rotada bir alt salonun üzerinde hazine odası üretir. FPS ve TPS aynı mermi ve bölgesel isabeti kullanır. Kayıp uzuv ve Ruhban/Abyss rejenerasyonu prototipi kan ayarından bağımsız çalışır.

## Alpha.7 oynanış ekleri

Birinci şahıs nefes salınımı cihaz tercihidir. Altı ırk ve 3/9/18/36 sınıf ağacı korunur. Aktif yetenekler Z/X yuvasına taşınabilir. Irk aktifi B’dedir, kök G kısayolu çalışmaya devam eder. Eğitim 5/15/30 sınıf eşiklerini korur. Aktif rütbeleri 1/2/3’tür. Altı ileri dal yetenekli, kalan 30 veri ağacında açık tasarım kalemidir. Alışkanlıklar ve iki elli pozlar simülasyon sonuçlarının yanında ayrı görsel katmanda çalışır.

Abyss’te yeni öğretmen istasyonu var. Savaşta yakındaki gezgini mana karşılığında ayağa kaldırma kısa, kesilebilen bir eylemdir. Tüm takım ölürse sefer başarısızdır. Eski altın ve başarısız seferin %50 yeni altın kuralı korunur. Nadir uzuv onarma parşömeni bir kayıp uzvu yaralı durumda döndürür. Gore seviyesi görsel sunumu kontrol eder. Yeni biyomlar Donmuş Yeraltı Geçitleri, Terk Edilmiş Madenler ve Kızıl Uçurum’dur.

## Alpha.8 oynanış ekleri

Mevcut 66 sınıf düğümünün 36 ileri dalında etkin çiftler var. Mızrakla itme, tam çevre duruş baskısı, alan komut desteği, takım arındırması, fiziksel üç ok, çift etki rünü ve sınırlı yoldaşlar işlendi. Saldırı ve koruma pasifleri koşullu ve beklemeli. Altı biyom ayrı oda motifleri kullanır. Kızıl Uçurum korkuluklu geçitle ayrılır. Mezar Muhafızı tempo değiştirir, Çürümenin Efendisi sınırlı düşman çağırır, Başrahip uygun zeminde geri adım atar. Uzun denge ve saha kontrolleri devam eder. [Alpha.8 raporu](../reports/ALPHA8-SUMMARY.md)

## Alpha.9

Görsel RPG günlüğü, eğitimde bir puanın gerçek türetilmiş etkilerini ve 66 sınıf düğümünü gösterir. Yetenek inceleme kaynak harcamaz. NPC ölüm görseli kısa sürede zemine yerleşir ve sonra temizlenir. Yetkili ganimet yerde kalır. Yeni profillerde hareket çubuğunun çevresinde ilk dokunuşu yakalayan görünmez alan bulunur.

## Alpha.13

Geçici gezgin seçilen yerel görünüş ve kökle yeni başlar. İlk sefer derinliği 1. Oda içinde biriken ilerleme ve dünya rotası sunucu ömrü boyunca korunur. Doğrulanmış gezgin ve dünya ayrı kayıt alanıdır. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
