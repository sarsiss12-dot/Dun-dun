# Yol haritası

## Alpha.12 · AI, boss, karşılaştırma ve onaylı D ödülü

Uygulandı:
- Kullanıcı onaylı D ödülü (katkı altını ve XP'si) üretim varsayılanı oldu.
- İki tarayıcıda gerçek SQLite ile yetenek regresyon testi yapıldı.
- AI tehdit tablosu, ranged arka hat ve son görülen konum araması eklendi (`alpha12` profili).
- Derinlik 11/21/31 için üç boss varyantı ve telegraph eklendi.
- Kozmetik silah geri tepmesi ve malzeme vuruş sesi eklendi.
- Gerçek değerlerle eşya karşılaştırma kartı eklendi.
- Biyoma özgü koridor motifleri eklendi (yalnız render).
- Kamp NPC ipucu kartları eklendi.
- Botlar artık ekipman alıyor, yükseltiyor ve SP eğitiyor.

Sırada:
- 3D item silüetleri ve rarity detayı.
- Karakter oranları ve kıyafet skinning'i.
- Oda ölçeğinde biyom mimarisi, ikinci merdiven, düşme ve kurtarma.
- Yoldaş bekle/takip komutu.
- Fiziksel Android/WAN ve üretim PostgreSQL.

[Alpha.12 özeti](../reports/ALPHA12-SUMMARY.md)

## Alpha.11 · Yetenek erişimi, derinlik ve parti

Uygulandı: öğrenilmiş yetenekler için her zaman görünür ✦ yetenek çubuğu, otomatik Z/X ataması ve pasif/aktif açıklaması; sefer başında kilitlenen sınırlı derinlik eğrisi; Serseri Gölge Adımı; Çürümenin Efendisi solo minyon kotası; AI saldırı slotları; Çeviklik/Algı etkili tavanı; katkı penceresiyle altın/XP deneyi (varsayılan kapalı); masaüstü tarayıcı testi kök nedeni. Sırada: katkı ödülü kararı, AI-001 arka hat ve tehdit, boss derinlik varyantları, eşya karşılaştırma, vuruş geri bildirimi, sonra görsel/dungeon/yoldaş işleri. [Alpha.11 özeti](../reports/ALPHA11-SUMMARY.md)

## Alpha.10 · Denge ve sonraki adımlar

Uygulandı: olay izlemeli rota botu ve A/B matrisi, parti ölçeği ve takviyeler, partide boss zırhı, Çeviklik/Algı etkileri ve gerçek duruş eşiği, ilk çanta 320 g, görünür ganimet paylaşımı. Sırada: derinlik zorluk eğrisi, Serseri solo dengesi, altın ve parti XP politikası kararı, AI-001 grup taktikleri, sonra P1-B görsel/animasyon ve P2 dungeon/yoldaş işleri. [Alpha.10 özeti](../reports/ALPHA10-SUMMARY.md)

## Alpha.8 · Uygulama ve kalan saha işleri

36 ileri dalın aktif/pasif çiftleri, kök rütbeleri, katlanabilir palet, otoriter çağırma, v6 biyom yerleşimleri, Çürümenin Efendisi ve Başrahip faz davranışları ile çevrimiçi oluşturucu eklendi. Aynı kalıcı ekonomi SQLite ve gerçek PostgreSQL 17.12’de çalıştırıldı. Üretim PostgreSQL, fiziksel Android/PWA ve WAN açık. Yara animasyonları, tam ırk retarget matrisi, uzun AI arama ve boss denge koşulları, tam sefer ekonomi dengesi ve soğuk başlangıç GPU/CPU ayrımı devam ediyor. [Alpha.8 raporu](../reports/ALPHA8-SUMMARY.md)

## Alpha.7 · Doğrulanan durum

Tam ekran katmanı, yeni karakter oluşturucu, 18 uzmanlık, altı ileri dal, serbest aktif yuva, rütbeler, yığın ve miktarlı online işlemler, analog yay, görsel uzuv ayrılması, rejenerasyon ve takım diriltme ilk sürümü uygulandı. Jeneratör 5 altı biyom, üç üst kat odası ve biyom karşılaşmaları içerir. Eski jeneratörler 3 ve 4 kullanılabilir.

Kalan 30 ileri dal, çağrılan müttefikler, ileri boss davranışları, fiziksel Android ile dört cihaz WAN, üretim kalıcılığı ve PostgreSQL adaptörü açıktır. Gövde/yaka ve eklem skinning’i ortak iskelete bağlıdır. Bütün kıyafet ve gövde yüzeyinin sürekli deformasyonu ile iki elli pozların ırk bazlı saha testi kısmi. Alt başlıkların geçmiş faz durumları korunur. [Görev defteri](TASK_LEDGER.md)

## Uygulanmış

- P0/P1 eski main ucunun doğrulanması ve arşiv dalı. Ayrı geliştirme çalışma ağacı.
- P0/P1 Türkçe menü, Kül Mahzeni, A/B/C canlı geçişi, PC ve Android yatay girişleri, omuz kamera ve hedef geçişi.
- P0/P1 insan, iskelet ve kalkanlı muhafız, ortak savaş kuralları, fıçı/vazo, tek ödül, ses/efekt, dört profil, tercih kaydı ve ölçüm paneli.
- P0/P1 tek Node Web Service build’i, Render Blueprint, sürümlü oda paketi ve 1–4 istemci hareketi.

- P2 Painted Fantasy Grimdark ana sanat yönü, meşale/soğuk dolgu dengesi, taze ve kuru kan, parlaklık.
- P2 saldırı yönü kilidi, yürüyüş/koşu/sprint/strafe gait’i, ayağı zemine yaklaştıran iki segmentli çözüm ve vuruş yayıyla poz uyumu.
- P2 dört sürekli mobil kontrol, bağlamsal etkileşim ve IndexedDB’de taşınabilir HUD düzeni. Android mobil oynanış yatay ekran.
- P2 Çiftçi, Serseri ve Öğrenci için yoksul başlangıç kıyafeti ve dirgen, hançer, asa görünümleri; laboratuvar seçimi.

- P2.5 oynanabilir çift kamera, geri çevrilebilir geçiş, yakın kırpma hacmi, fullscreen ve PWA kabuğu. Kamera başına kalıcı mobil HUD ve ayarlanabilir deadzone.
- P2.5 üç kök silah kuralları, segment taraması ve uzak animasyon güncelleme kademesi.
- P3 1–4 otoriter savaş, hazır lobi, aynı odada hareket/hasar/ganimet, ACK/öngörü ve süreli reconnect.
- P4 temeli seed, 8 oda, harita, kapı/anahtar, sandık/tuzak/çıkış, istemcide eşzamanlı jeneratör ve görünüm kaynak temizliği.

- Alpha.4 anatomik el eşlemesi, veri temelli dinlenme grip’i, meşale ışık kotası içinde geçiş, bildirim kuyruğu.
- Alpha.4 V3 delta, resync, geçici misafir kimliği/XP, takım sonucu ve seyirci prototipi.
- Alpha.4 V2 uzunluk ve biyom seçenekleri, gizli duvar, üç tuzak, iki fiziksel yükseklik ve Mezar Muhafızı.
- Alpha.4 altı ırk, üç kayıtlı gezgin, ayrı kayıtlı dünyalar, 66 sınıf ağacı, XP/SP ve altın, ekipman, Abyss ve ortak depo.

- Alpha.5 yerel seferde atomik kontrol noktası ve devam, üç seçenekli dallanma, sınıf geçişi, üç aktif ve üç pasif kök yeteneği.
- Alpha.5 doğrulanmış profil, kimlik ve dünya kayıtları için opt-in SQLite, protokol 4, ortak güvenli Abyss, hazır kontrolü ve portal.
- Alpha.5 altı çanta, altı sarf, yerel eşya bırakma/geri alma, alım/satım, tamir/geliştirme, gerçek basamaklar, kapı duyarlı takip, tuzak kapatma ve dört prosedürel ambiyans.

- Alpha.6 doğrulanmış SQLite sefer kurtarma ve atomik online ekonomi, ortak depo, Abyss istasyonları, protokol 5 ve iki taraflı takas.
- Alpha.6 dokuz temel sınıf, fiziksel atış, yay/arbalet, statü etkileri, ustalık ve kombo.
- Alpha.6 v4 fiziksel üst üste kat ve harita filtresi, bölgesel hasar ve uzuv prototipi, rollere özgü düşüş ve ses miksajı.

## Kısmen uygulanmış

- P0/P1 tek salon topolojisinde seed kontrollü dekor ve kırılabilir yerleşimi. Alpha.5 prosedürel odaları iki fiziksel yükseklikte basamaklarla bağlar. Alpha.6 aynı XZ’de kat, harita filtresi ve bir merdiven bağlantısı ekler. Tekrarlanabilir çok katlı oda aileleri ve takım işaretleri açık.
- P0/P1 ayrı görünüm parçalı eklem rig’i, pelerin skinning’i ve poz geçişleri. P2 düz zeminli ayak hedefleri ekler. Alpha.6 gövde ve yaka deformasyonu ekler. Ortak tam gövde iskeleti, yüz yenileme ve retarget açık.
- P3/Alpha.4 delta snapshot ve resync uygular. Alpha.5 SQLite ile doğrulanmış profil ve yazılmış karakter/dünya ilerlemesini korur. Alpha.6 aynı seferi tek SQLite sürecinde kurtarır. Paylaşılan kalıcı üretim deposu ve fiziksel WAN doğrulaması açık.
- P0/P1 uzuv durum veri modeli, kollar/gövde temas eşlemesi ve darbe tepkisi. Alpha.6 altı hacim, kayıp, sınırlı alternatif vuruş ve rejenerasyon bağladı. Ayrılan uzuv mesh’i ve gelişmiş animasyon açık.

## Planlanmış

Sınıf hattı **3/9/18/36** ilerler. Çiftçi → Savaşçı, Barbar, Dövüşçü. Serseri → Haydut, Okçu, Korucu. Öğrenci → Büyücü, Ruhban, Okültist. Her temel sınıf iki uzmanlık ve uzmanlık başına iki ileri dal açar. Her ırk her dala erişebilir ve irksal yetenekler ayrı kalır.


| Faz | Kapsam |
| --- | --- |
| P2 ek iyileştirmeler | Tam gövde skinning, eğimli zemine ayak yerleşimi, animasyon LOD’u ve gerçek cihazda görsel ayar kalibrasyonu |
| P3 devam | Dağıtık üretim kalıcılığı, fiziksel WAN ve genişletilmiş ekonomi stres testi |
| P4 devam | Çeşitli kat topolojileri, takım harita işaretleri, gelişmiş gezinme ve boss çeşitliliği |
| P5 | Üç karakter slotu, canlı özelleştirme, bağımsız dünya kayıtları ve migrasyon, uzunluk/zorluk/seed, offline ve online karakter akışı |
| P6 | Abyss, 100 yuvalı ortak depo altyapısı, tüccar ve demirci, SP, ölüm/dirilme/seyirci ve ödül aktarımı, dallanan zincir |
| P7 | Sınırlı çanta ve altı ekonomik kademe, sarflar, düşürme ve toplama, nadirlik ve eşya mekanikleri, benzersiz kimlikli atomik takas |
| P8 | Altı ırk ve aktif/pasifler, Çiftçi / Serseri / Öğrenci kökleri, 9 temel sınıf, 18 uzmanlık ve 36 ileri dal, XP/SP, istatistikler, yetenek ağacı, silah ustalıkları ve kombo |
| P9 | Bölgesel hasar, uzuv kaybı, iyileştirme, dodge ağırlığı, düşman duyuları, taktikler, grup dağılımı ve boss fazı |
| P10 | On biyom, daha fazla boss, özgün müzik, dinamik katmanlar, çevre ve efekt çeşitliliği |
| P11 | Android donanım ölçümü, termal oturum ve uzun süreli kaynak analizi, co-op güvenilirliği, gamepad/PWA/APK değerlendirmesi |
| P12+ | Seed tabanlı açık dünya chunk akışı, krallıklar, su/yol/şehir/köy/kale, NPC, ticaret, lonca, savaş ve siyasi simülasyon |

Ekonomik değerler, XP/SP kuralları, bütün ırk yetenekleri, sınıf ağacı, rotalar, tuzaklar ve biyomlar [oyun tasarımında](GAME_DESIGN.md) yer alır.

## Bloke veya dış doğrulama bekleyen

- Alpha.6 Android fiziksel cihaz performansı, ısınma ve uzun süreli davranışı. Kullanıcının P0/P1 Ultra saha referansı yaklaşık 35 FPS. Prototip bu ortamda Chromium yazılım render’ında ölçülür.
- Render HTTPS/WSS deploy’u ve kalıcı sunucu depolaması. Free Blueprint geçici modda kalır. Yetkili kalıcı depolama ve canlı dağıtım gerekir.
- Offline ilerlemenin online ekonomiye güvenli aktarımı. Sunucu otoritesiyle ayrı online başlangıç önerisinin ötesindeki model sonraki tasarım çalışmasına bağlı.

## Alpha.9

Görsel RPG günlüğü, sınıf ağı, üç joystick modu, yeni omuz çerçevesi, NPC ölüm/ganimet ayrımı ve görsel biyom ayrıntıları Alpha.9 sahne kapsamıdır. Fiziksel Android, kurulu PWA ve WAN, tam esnek giyim ve retarget, dinamik AI taktikleri ve çoklu web işçisi açık.

## Alpha.13

P0 Multiplayer V2 ve altı özgün yüz profili uygulandı. Geçici oda, yerel Abyss daveti ve Rastgele Görünüş ana kabul akışları. Güvenli aktif sefer katılım kuyruğu, tam ekipman retarget ve yeni oda mimarisi açık. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
