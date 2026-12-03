# Görev defteri

[Alpha.11 kapsam ve doğrulama](../reports/ALPHA11-SUMMARY.md) · [Alpha.10](../reports/ALPHA10-SUMMARY.md) · [Alpha.9](../reports/ALPHA9-SUMMARY.md)

Durumlar **Doğrulandı** (uygulandı ve otomasyonla doğrulandı), **Saha bekliyor**, **Kısmi**, **Planlandı**, **Bloke** veya **Regresyon**. Önceki aşama kimlikleri ve saha gözlemleri korunur. [Alpha.8 sonuçları](../reports/ALPHA8-SUMMARY.md) Alpha.7 ayrıntıları [sürüm raporunda](../reports/ALPHA7-SUMMARY.md). Alpha.6 çalışma kanıtı [sürüm raporunda](../reports/ALPHA6-SUMMARY.md). Alpha.5 geçmişi [önceki raporda](../reports/ALPHA5-SUMMARY.md). Kod bağlantısındaki **Alpha.5** geliştirme checkpoint’i `14347c1` commit’ini, **Alpha.4** doğrulanmış taban `517a297` commit’ini belirtir.

| Kalıcı ID | İlk faz | Durum | Kod | Kanıt | Açık iş | Cihaz | Sonraki işlem |
| --- | --- | --- | --- | --- | --- | --- | --- |
| COM-001 | P2 | Doğrulandı | Alpha.4 | savaş yönü, kilit, sweep unit | Telefon dokunmatik niyeti | Evet | FPS/TPS saha karşılaştırması |
| ANIM-001 | P2 | Doğrulandı | Alpha.4 | gait ve adım uzunluğu unit | Isınma altında ayak kayması | Evet | Uzun rota üzerinde kayıt al |
| UX-001 | P2 | Doğrulandı | Alpha.4 | Chromium mobil HUD | Çentik ve küçük ekranlar | Evet | 740×360 ve farklı oranlarda test |
| UX-002 | P2 | Doğrulandı | Alpha.4 | Chromium joystick/HUD persistence | Gerçek multitouch | Evet | Üç parmakla hareket/kamera/saldırı |
| CAM-001 | Alpha.3 | Doğrulandı | Alpha.4 | kamera ve ters geçiş testleri | Termal FPS | Evet | Fiziksel telefonda 100 geçiş |
| CAM-003 | Alpha.5 | Doğrulandı | `01055a1` | Üretim sefer HUD kutu testi ve sahne modelinin tekrar kullanımı | Daha dar telefon paneli | Evet | Fiziksel sahada mini harita ve hızlı çantayı birlikte kullan |
| CAM-002 | Alpha.3 | Saha bekliyor | `4c4b201` | hacim, fiziksel tavan ve kamera testi | Telefonda uzun merdiven ve kat geçişi | Evet | FPS/TPS ile aynı merdiveni ölç |
| PWA-001 | Alpha.3 | Doğrulandı | Alpha.4 | fullscreen, manifest, worker, eski protokol | Fiziksel Android izinleri | Evet | Kurulu PWA güncelleme ve geri dönüş |
| ART-001 | Alpha.4 | Doğrulandı | Alpha.4 | anatomik socket, FPS kanıtı | Yeni iki elli silahlar | Evet | Sol kalkan ve sağ silah farklı ekipmanla |
| ART-002 | Alpha.4 | Doğrulandı | Alpha.4 | idle grip unit | Yeni ranged ve sakatlanma pozları | Evet | Rig retarget |
| ART-003 | Alpha.4 | Doğrulandı | Alpha.4 | ışık kotası ve hysteresis | Telefon düşük profilde uzun koridor | Evet | Aynı yoldan art arda geç |
| UX-003 | Alpha.4 | Doğrulandı | Alpha.4 | 844×390 üst panel/screenshot | Yeni kısa eylem sırası | Evet | Çentik ve ölçüm paneli birlikte |
| NET-001 | Alpha.3 | Doğrulandı | 0b6aead | Protokol 7 delta, çağrı/kombo/evre ve 32+ bit | Fiziksel dört WAN istemcisi | Evet | WAN, jitter ve resync |
| NET-002 | Alpha.4 | Doğrulandı | 825f537 | SQLite ve PG SIGKILL/SIGTERM, dört üyeli SQLite geri yükleme | Gerçek üretim ortamında kalıcı reconnect | Evet | Üretim ekonomisi ile uzun sefer |
| DB-001 | Alpha.5 | Doğrulandı | `11bbaa5` | SQL rollback ve kontrol noktası | Üretim depolaması | Hayır | Yetkili disk üzerinde yedekle/geri yükle |
| DB-002 | Alpha.5 | Bloke | 825f537 | Free geçici kip, yerel PostgreSQL ve SQLite doğrulandı | Yetkili production PostgreSQL ve TLS/restore | Hayır | Uygun depoda hazırlık ve backup denemesi |
| DB-003 | Alpha.5 | Doğrulandı | 825f537 | İki worker, SQL rollback, işlem makbuzu, sert kayıp ve ganimet | İşlem türü başına tam ACK öncesi/sonrası hata enjeksiyonu | Hayır | Tüm ödeme ve sarf türlerinde crash matrisi |
| RPG-001 | Alpha.4 | Doğrulandı | d06f717 | Üç yuva ve ayrı kayıtlarla çevrimiçi Creator | Mevcut karakteri güvenli güncelleme | Evet | Görünüm değişikliği ve 3 yuva saha testi |
| RPG-002 | Alpha.5 | Doğrulandı | `11bbaa5` | aynı doğrulanmış gezgin, solo, ortak Abyss ve kayıtlı dünya | Fiziksel WAN ve production kalıcılığı | Evet | İki cihazdan kimlik ve gerçek koşu |
| RPG-003 | Alpha.5 | Doğrulandı | 0d665da | Abyss öğrenim, kök rütbeleri ve serbest aktif yuva. Alpha.11: öğrenilen aktif boş Z/X yuvasına otomatik atanır, pasif/aktif ve tuş açıklaması (UX-012) | Üretim deposu | Hayır | Doğal ilerlemeyle süreli denge |
| RPG-004 | P8 | Kısmi | d06f717 | 36 ileri dal, 60 yeni yetenek, gerçek çağırma | Altı ırkın 24 özelliğinde uçtan uca matris | Evet | Irk etkileri ve ileri dal saha dengesi |
| COM-002 | Alpha.5 | Saha bekliyor | 472ac77 | Analog germe, fiziksel mermi, iki el hedefi | Silah konumu ve ırk bazlı clipping | Evet | Yay/arbaleti FPS/TPS ve uzun WAN’da ölç |
| ECON-001 | P7 | Kısmi | c52672a | Altın kaynağı/harcaması kişi bazında, ilk çanta 400 → 320 g ölçümü | Uzun dönem fiyat ve satış dengesi, derinlik eğrisi sonrası tekrar | Evet | İnsan seferinde ilk çanta süresi |
| ECON-002 | P7 | Doğrulandı | 825f537 | SQLite/PG miktarlı takas, rezervasyon, rollback | Production depo ve fiziksel WAN | Evet | Kopma altında miktarlı ticaret |
| ABYSS-001 | P6 | Doğrulandı | 472ac77 | Dört istemci, güvenli bölge, portal ve öğretmen | Tam öğretmen çevrimiçi UI saha matrisi | Evet | Ortak merkezde yetenek ve depo |
| WORLD-001 | Alpha.3 | Doğrulandı | d06f717 | 8.000 v6 graph, altı biyom, 3–5 uyumu | Daha fazla kat ve kilit şablonu | Evet | Yeni seed ve eski checkpoint |
| WORLD-002 | Alpha.4 | Saha bekliyor | d06f717 | Üç üst oda ve iki kat, v6 biyom düzeni | Çift merdiven, kat şablonu ve fiziksel cihaz | Evet | Merdiven, kat ve boss dönüşü |
| AI-001 | Alpha.5 | Kısmi | 7a0bf46 | İki istek/tick bileşik nav sorgusu, kat/görüş/kapı. Alpha.11 saldırı slotları dilimi (AI-002) | Uzun takip, kapı kuyruğu, arka hat/LOS, tehdit tablosu, şüphe/arama/alarm, 10/20/40/80 aktör ve video ([AI](../reports/ALPHA11-AI.md)) | Evet | Ranged/caster arka hat ve tehdit tablosu |
| WORLD-003 | Alpha.5 | Doğrulandı | Alpha.5 | tuzak kapatma, tanık canı | Irksal sezgi ve arayüz | Evet | Pasif keşif ve uzaktan kırma |
| ART-004 | Alpha.4 | Kısmi | 0b6aead | Esnek kol/bacak/kalça/el/ayak/kuyruk ve 6 rig deformasyonu | Tüm giyim ve ırk eklem klipleri, tam kaynak/fiyat matrisi | Evet | Clipping, retarget, termal ve iki el matrisi |
| GORE-001 | P1 | Kısmi | 0b6aead | Tek/çift bacak pozu, tekme, kayıp maskesi ve restore | Detaylı alternatif gait ve dört cihaz sahası | Evet | Her gore seviyesinde uzak istemci |
| AUD-001 | P1 | Saha bekliyor | d06f717 | Altı biyom müziği, boss ve çağırma efekti | Gerçek cihaz ses ve node/heap süreleri | Evet | Uzun düşman/çağırma ses ölçümü |
| PERF-001 | P1 | Saha bekliyor | 85a9930 | Dört profil SwiftShader A/B, 48 sunucu senaryosu, 40 rig CPU örneği | Aynı fiziksel Android ve termal ölçüm | Evet | Dört grafik profili ve uzun saha matrisi |
| COM-003 | Alpha.6 | Kısmi | 0b6aead | 14 yakın dövüş profili ve kombo penceresi, ayrı poz vurguları | Yay/arbalet aile animasyonu ve bütün iki el klipleri | Evet | Silah ailesi başına FPS/TPS |
| DB-004 | Alpha.6 | Doğrulandı | 825f537 | Gerçek PostgreSQL 17.12 ortak ekonomi ve journal kontratı | Dağıtık oda sahipliği ve üretim yükü | Hayır | Yetkili production deposunda TLS ve restore |
| WORLD-004 | Alpha.6 | Kısmi | c52672a | Parti boss ölçeği ve zırhı, üç boss × 1–4 kişi süre/ölüm ölçümü | Efendi solo minyon kotası, boss ganimet kimliği | Evet | Boss savaşını sahada izle |
| UX-004 | Alpha.7 | Saha bekliyor | 85a9930 | 20 fullscreen döngüsü, RGB, üç yatay boyut ve online istasyonlar | Fiziksel Android/standalone ve kalan paneller | Evet | Kurulu PWA, fullscreen, takas ve çanta |
| UX-005 | Alpha.7 | Doğrulandı | 85a9930 | Yerel ve online Creator, 36 eş ölçekli kadraj ve sunucuda görünüm | Mevcut gezgini düzenleme ve fiziksel cihaz | Evet | Altı ırkta sahada kıyafet ve görünüm |
| ART-005 | Alpha.7 | Saha bekliyor | b9cfc9a | Altı ırk ve cüce/elf önce-sonra | Irk anatomileri ve bütün ekipman clipping | Evet | Görüntü ve FPS/TPS saha karşılaştırması |
| ART-006 | Alpha.7 | Saha bekliyor | b9cfc9a | Yüz, saç, sakal ve başlık görselleri | Her saç ve sakal kadrajı, FPS clipping | Evet | Miğfer ve cüce örgü matrisi |
| ANIM-002 | Alpha.7 | Doğrulandı | 85a9930 | Faz, Creator WebM ve 40 aktör idle CPU örneği | Gerçek cihazda uzun animasyon yükü | Evet | Oyun içi canlı/iskelet video |
| ANIM-003 | Alpha.7 | Kısmi | b9cfc9a | Irk eğim ve stride görseli, tempo simülasyon testleri | Tam retarget ve eğimde her ırk | Evet | Merdiven/ayak ilerleme matrisi |
| NET-003 | Alpha.7 | Kısmi | d06f717 | Karışık lobi, WebGL aşamaları ve temiz dışa aktarım | Kısıtlı donanım ve GPU/CPU kök nedeni ayrımı | Evet | Soğuk başlangıç ve gerçek iki cihaz |
| COM-004 | Alpha.7 | Doğrulandı | b9cfc9a | Diriltme rezervasyonu, checkpoint ve koruma | Canlı dört oyuncuda kesinti/diriltme | Evet | Eşzamanlı şifa ve kopma |
| WORLD-005 | Alpha.7 | Doğrulandı | d06f717 | Altı v6 biyom motif ve fizik engeli, köprü, ayrı müzik | İkinci merdiven, uçurumdan düşüş/kurtarma | Evet | Altı üst oda çevre tehdidi |
| SUM-001 | Alpha.8 | Doğrulandı | d06f717 | Dört WS, kota, 4 üretim görünümü ve SQLite süreç kaybında aynı yoldaş | Bekletme komutu, animasyon ve yoldaş yük testi | Evet | Yüksek aktör sayısı ve grup yoldaş testi |
| UX-006 | Alpha.8 | Kısmi | 0d665da | Alpha.11: palet HUD öğesi `skills` olarak taşınabilir, her zaman görünür, kullanımdan sonra kapanmaz, 740/844/915 ve masaüstünde hit-test | Standalone cihaz ve fiziksel dokunma ergonomisi | Evet | Saha listesi adım 1 |
| BAL-001 | Alpha.8 | Kısmi | 7a0bf46 | Alpha.11 matrisi: aynı bot v3 ile α10/α11/AI kapalı/doğrulama/acemi kolları, uzun solo 150 sefer ([solo/co-op](../reports/ALPHA11-SOLO-COOP.md)) | İnsan oyunu; bot altını ekipmana harcamıyor | Evet | Saha listesiyle aynı seed üç kök |
| FIELD-001 | Alpha.8 | Saha bekliyor | 7a0bf46 | Alpha.11 iki telefon kontrol listesi: yetenek öğren/bağla/dokun, derinlik, Serseri, AI slotları ([saha](../reports/ALPHA11-FIELD-TEST.md)) | Kurulu PWA ve WAN ölçümü, Alpha.9 sonrası kullanıcı sahası yok | Evet | Aynı sürümde cihaz/ısınma karşılaştırması |
| NET-004 | Alpha.8 | Doğrulandı | 85a9930 | Alpha.9 son kodla 30:38, 24 oda sıfırlaması ve 23 yeniden bağlantı | Çoklu tarayıcı, fiziksel WAN ve tüm ekonomi olaylarıyla uzun sefer | Evet | Ayrı iki Android ve iki masaüstü istemcisiyle sefer |
| UX-007 | Alpha.9 | Doğrulandı | 85a9930 | Özgün SVG, 141 yetenek ve eşya anahtarları | Her yetenek için benzersiz el çizimi | Evet | Mobil ikon okunurluğu |
| UX-008 | Alpha.9 | Doğrulandı | 85a9930 | Ortak ekipman/çanta, 100 depo, affix, stack ve açık onay | Tam fiziksel dokunma, sürükleme isteğe bağlı | Evet | İki telefonda takas ve dolu çanta |
| UX-009 | Alpha.9 | Doğrulandı | 85a9930 | 66 düğüm, kök sekmeleri, SP bir kez | Katmanlı rank etkisini katalogda ayrıntılandır | Evet | 740 pikselde uzun adlar |
| UX-010 | Alpha.9 | Doğrulandı | 85a9930 | Altı gerçek biyom kartı ve Abyss rota seçimi | Uzun zincir haritasında dallanma ölçeği | Evet | Farklı rotalarda risk ve dönüş |
| UX-011 | Alpha.9 | Saha bekliyor | 85a9930 | Sabit/dinamik/hibrit, kayıt şeması 5 ve pointer temizleme | Çentikli cihaz, fiziksel üç dokunuş, WAN | Evet | İki telefonda hayalet alanını dene |
| CAM-004 | Alpha.9 | Saha bekliyor | 85a9930 | 220 ms blend, ırk göz yüksekliği, TPS takip ve sweep | Sahada hareket hassasiyeti ve merdiven/ranged matrisi | Evet | TPS/FPS kısa oyun kaydı |
| ART-007 | Alpha.9 | Kısmi | 85a9930 | Cüce ve ork oranları, eş ölçek, silah gizleme | Tam kıyafet ağırlıkları, retarget ve kozmetik düzenleme | Evet | Menzilli silah ve baş erişim matrisi |
| ANIM-004 | Alpha.9 | Saha bekliyor | 85a9930 | NPC ölüm pozu, 17,5 sn temizleme, bağımsız loot ve dekoratif silah | Her düşman, 80 ceset ve düşük GPU soak | Evet | Gore seviyeleri ve uzak istemci |
| WORLD-006 | Alpha.9 | Kısmi | 85a9930 | Prosedürel meşale formu, kırık taş, kökler ve mühür | Yeni fiziksel kat bağlantıları ve uçurum düşme görevi | Evet | Her biyomda gerçek rota |
| BAL-002 | Alpha.9 | Doğrulandı | c52672a | Alpha.9 58 rota birebir yeniden üretildi, olay izleyici ve dört bot politikası | Video kanıtı ve insan karşılaştırması | Evet | Bot ölümlerini saha ölümleriyle kıyasla |
| BAL-003 | Alpha.10 | Kısmi | d693126 | `tuning.ts` alpha9/alpha10/alpha11 profilleri; parti ölçeği ve derinlik sefer başında kilitli, checkpoint/geri yükleme testleri | Fiziksel saha, kopma/AFK sonrası ağırlık | Evet | Üç ve dört kişilik sahada zorluk |
| BAL-004 | Alpha.10 | Kısmi | f471980 | Serseri Gölge Adımı (dodge ile atlatılan vuruşta karşı saldırı penceresi ve 10 stamina). Tecrübeli bot solo 0/25 → 3/26, acemi bot 9/36 (en iyi acemi kök) | İnsan Serseri oyunu; bot politikası sınırı | Evet | Saha listesi adım 3 |
| ECON-003 | Alpha.10 | Kısmi | f471980 | Bölüşüm, yakın bölüşüm, görgü ve AFK deneyleri; görünür paylaşım bildirimi. Alpha.11 katkı penceresi deneyi (ECON-004) | Kalıcı altın politikası kullanıcı onayı bekliyor; varsayılan ilk alan | Evet | Seçenek A–D kararı |
| RPG-005 | Alpha.10 | Doğrulandı | c52672a | Çeviklik/Algı gerçek etkileri, duruş eşiği, eğitim kartı tarayıcı testi | İnsan oyuncunun stat değeri algısı | Evet | Eğitim kartını sahada oku |
| RPG-006 | Alpha.10 | Kısmi | d693126 | Seviye 30 üç zincirde doğal yoldan (α11: 46/50/85. sefer). Derinlik eğrisi (BAL-005). Parti kill XP katkı deneyi (ECON-004) | Ekipman alan botla derinlik 20–50 ölçümü, insan sahası | Evet | Derinlik 20–30 bandı |
| COM-005 | Alpha.10 | Doğrulandı | c52672a | Partide boss hazırlığı sendelemeyle kesilmez, duruş kırılınca sendeler; solo hariç | Okunurluk sahası | Evet | İkili boss savaşı |
| UX-012 | Alpha.11 | Doğrulandı | 0d665da | P0 saha hatası "yetenek öğrendim, buton yok": kök neden (ilk kök yetenek pasif ve açıklamasız, palet kapalı ve her kullanımda kapanıyor, ileri aktifler yuvaya girmiyor, sessiz ezme ve sessiz ret). Önce 17 adımın 14'ü başarısız, sonra 20/20 geçti, önce/sonra WebM; sunucu yolu testi ([skill](../reports/ALPHA11-SKILL-HUD.md)) | İki tarayıcılı çevrimiçi öğrenim videosu, fiziksel telefon | Evet | Saha listesi adım 1 |
| BAL-005 | Alpha.11 | Kısmi | d693126 | Sınırlı derinlik eğrisi (can/hasar/ödül/tuzak/tempo, elit ek düşman, boss duruşu), derinlik 100'de durur, sefer başında kilit, rota kartı satırı ([derinlik](../reports/ALPHA11-DEPTH-PROGRESSION.md)) | Boss derinlik varyantları, ekipmanlı 20–50 ölçümü | Evet | İnsan oyuncuda 10–30 derinlik |
| BAL-006 | Alpha.11 | Kısmi | f471980 | Çürümenin Efendisi faz 2 minyon kotası solo 1 / parti 2; solo Efendi öldürme 3/17 → 11/12 (bot) | Saha okunurluğu | Evet | Solo boss sahası |
| ECON-004 | Alpha.11 | Kısmi | f471980 | Katkı penceresi (20 sn) altın ve kill XP deney bayrakları; checkpoint'te, AFK payı %0–1, 3–4 kişide sıfır altın %0 ([ödül](../reports/ALPHA11-PARTY-REWARDS.md)) | Kullanıcı onayı; varsayılan değişmedi; oyun içi açıklama yok | Evet | B veya D kararı |
| AI-002 | Alpha.11 | Kısmi | 7a0bf46 | Saldırı slotları: hedef başına iki yakın dövüşçü, diğerleri kanat halkasında bekler; deterministik, checkpoint dışı; ablasyon 3–4 kişide −7/−10 puan | İnsan okunurluğu, ranged/boss kapsamı | Evet | Saha listesi adım 5 |
| RPG-007 | Alpha.11 | Doğrulandı | fdfd536 | Çeviklik/Algı etkili tavan 15; eğitim sunucuda ve yerelde reddedilir, kart tavanı gösterir | – | Hayır | – |
| TEST-001 | Alpha.11 | Doğrulandı | fdfd536 | `test:browser` masaüstü kök neden: SwiftShader ~2 fps'de tek tuş karesi 30–60 adım; boyalı kısa tuş vuruşu ve yürüyüş, laboratuvar yeniden başlatma seçicisi. Bekleme süreleri gevşetilmedi, oyuncu dokunulmazlığı yok. Masaüstü + mobil geçti | Tekrar kararlılığı uzun koşuda | Hayır | – |
