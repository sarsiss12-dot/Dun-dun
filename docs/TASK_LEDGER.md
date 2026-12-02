# Görev defteri

[Alpha.10 kapsam ve doğrulama](../reports/ALPHA10-SUMMARY.md) · [Alpha.9](../reports/ALPHA9-SUMMARY.md)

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
| RPG-003 | Alpha.5 | Doğrulandı | 0b6aead | Abyss öğrenim, kök rütbeleri ve serbest aktif yuva | Üretim deposu ve seviye 30 tam sefer | Hayır | Doğal ilerlemeyle süreli denge |
| RPG-004 | P8 | Kısmi | d06f717 | 36 ileri dal, 60 yeni yetenek, gerçek çağırma | Altı ırkın 24 özelliğinde uçtan uca matris | Evet | Irk etkileri ve ileri dal saha dengesi |
| COM-002 | Alpha.5 | Saha bekliyor | 472ac77 | Analog germe, fiziksel mermi, iki el hedefi | Silah konumu ve ırk bazlı clipping | Evet | Yay/arbaleti FPS/TPS ve uzun WAN’da ölç |
| ECON-001 | P7 | Kısmi | c52672a | Altın kaynağı/harcaması kişi bazında, ilk çanta 400 → 320 g ölçümü | Uzun dönem fiyat ve satış dengesi, derinlik eğrisi sonrası tekrar | Evet | İnsan seferinde ilk çanta süresi |
| ECON-002 | P7 | Doğrulandı | 825f537 | SQLite/PG miktarlı takas, rezervasyon, rollback | Production depo ve fiziksel WAN | Evet | Kopma altında miktarlı ticaret |
| ABYSS-001 | P6 | Doğrulandı | 472ac77 | Dört istemci, güvenli bölge, portal ve öğretmen | Tam öğretmen çevrimiçi UI saha matrisi | Evet | Ortak merkezde yetenek ve depo |
| WORLD-001 | Alpha.3 | Doğrulandı | d06f717 | 8.000 v6 graph, altı biyom, 3–5 uyumu | Daha fazla kat ve kilit şablonu | Evet | Yeni seed ve eski checkpoint |
| WORLD-002 | Alpha.4 | Saha bekliyor | d06f717 | Üç üst oda ve iki kat, v6 biyom düzeni | Çift merdiven, kat şablonu ve fiziksel cihaz | Evet | Merdiven, kat ve boss dönüşü |
| AI-001 | Alpha.5 | Kısmi | d06f717 | İki istek/tick bileşik nav sorgusu, kat/görüş/kapı. Alpha.10 matrisinde AI kilidi gözlenmedi | Daha uzun dinamik takip, grup rolleri ve duyum arayüzü (Alpha.10’da başlanmadı) | Evet | Sayı yerine davranışla grup baskısı |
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
| UX-006 | Alpha.8 | Kısmi | 0b6aead | Katlanan palet, yerel ve sunucu timer | Palet konumu, HUD editörü ve standalone cihaz | Evet | Oyuncu dokunma ergonomisi |
| BAL-001 | Alpha.8 | Kısmi | c52672a | Alpha.10 14 kollu matris, 1.791 sefer, A/B ve iki seed seti | Serseri solo, derinlik eğrisi ve insan oyunu | Evet | Saha listesiyle aynı seed üç kök |
| FIELD-001 | Alpha.8 | Saha bekliyor | 85a9930 | Güncel iki cihaz saha adımları, iki bildirilen seed’in A/B kaydı | Kurulu PWA ve WAN ölçümü | Evet | Aynı sürümde cihaz/ısınma karşılaştırması |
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
| BAL-003 | Alpha.10 | Kısmi | c52672a | `tuning.ts` alpha9/alpha10 profilleri, normal düşman ve boss için ayrı can/hasar, 3–4 kişide takviye, sefer başında kilit, checkpoint ve geri yükleme testleri | Fiziksel saha, kopma sonrası ağırlık | Evet | Üç ve dört kişilik sahada zorluk |
| BAL-004 | Alpha.10 | Kısmi | c52672a | Kök adaleti ölçümü, Serseri hançeri 18/1,22 m | Serseri solo bot ölçümünde hâlâ 0 başarı | Evet | Serseri için silah/teknik kararı |
| ECON-003 | Alpha.10 | Kısmi | c52672a | Bölüşüm, yakın bölüşüm, görgü ve AFK deneyleri; görünür paylaşım bildirimi | Kalıcı altın politikası kullanıcı onayı bekliyor | Evet | Seçenek A–D kararı |
| RPG-005 | Alpha.10 | Doğrulandı | c52672a | Çeviklik/Algı gerçek etkileri, duruş eşiği, eğitim kartı tarayıcı testi | İnsan oyuncunun stat değeri algısı | Evet | Eğitim kartını sahada oku |
| RPG-006 | Alpha.10 | Kısmi | c52672a | Seviye 30 üç zincirde doğal yoldan; XP/SP modeli | Derinlik zorluk eğrisi, parti kill XP paylaşımı | Evet | Derinlik eğrisi prototipi |
| COM-005 | Alpha.10 | Doğrulandı | c52672a | Partide boss hazırlığı sendelemeyle kesilmez, duruş kırılınca sendeler; solo hariç | Okunurluk sahası | Evet | İkili boss savaşı |
