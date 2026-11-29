# DUN & DUN: ABYSS — ALPHA.7
# Class Mastery, Living Characters, Equipment Diversity & Dungeon Expansion

Bu dosya Alpha.7 uygulama görevinin tamamıdır. Önceki sohbet promptunun tekrarları birleştirilmiş, görev kapsamı korunmuştur. Yalnızca araştırma veya öneri üretme: çalışan kod, test, rapor, commit ve taslak PR teslim et. Öncelikli işleri bitir, güvenli checkpoint al, kapasite elverdiğince sonraki işlere geç. Bloke işleri açıkça kaydet, bağımsız işlere devam et.

## 1. Depo ve başlangıç
- Depo: sarsiss12-dot/Dun-dun.
- Görev dosyası dalı: tasks/alpha7. Bu yalnızca talimat dalıdır; oyun kodunu burada değiştirme.
- Başlangıç: codex/abyss-combat-economy0, doğrulanmış HEAD 1c44084816ab4eb526efdc17cc9edba0a70d9125, PR #6.
- Yeni geliştirme dalı: codex/abyss-class-art-mastery0. Hedef 0.1.0-alpha.7.
- Alpha.6 protokol 5, yerel arşiv 2, SQLite 3, jeneratör 4.
- Bu dosyanın tamamını oku ve görevleri kendi çalışma planında koru. Geliştirme dalını Alpha.6 tabanından oluştur, görev dosyası dalından değil. Dal zaten varsa mevcut çalışmayı incele ve kaybetmeden devam et. Taban ilerlemişse güvenli güncel commit'i raporla.
- Önce AGENTS.md, README.md, docs/TASK_LEDGER.md, ROADMAP.md, GAME_DESIGN.md, ARCHITECTURE.md, ART_DIRECTION.md, COMBAT_DESIGN.md, SKILL_SYSTEM.md, ECONOMY_DESIGN.md, PERSISTENCE.md, NETWORK_PROTOCOL.md, PERFORMANCE_BUDGET.md, ASSET_GENERATION.md (docs/ altında) ve ilgili ek belgeleri oku. reports/ALPHA6-{SUMMARY,PERSISTENCE,ONLINE-ECONOMY,CLASS-PROGRESSION,COMBAT,HUMANOID-RIG,REGIONAL-DAMAGE,DUNGEON-AI,MULTIPLAYER,PERFORMANCE,AUDIO}.md ve ham kanıtları incele.
- Node 22.22.0 ile npm ci, typecheck, 87 birim testi, production build ve ilgili kayıt/ekonomi/MP/tarayıcı testlerini başlangıç referansı olarak çalıştır.

## 2. Kesin proje kuralları
Main'e merge veya force push yapma, legacy-dun-and-dun, tasks/alpha7 ve STARS deposu/servislerine dokunma. Android yatay ekran birincil; PC korunur. TPS varsayılan, FPS tam oynanabilir alternatif; akıcı geçiş, kamera duvar/tavan/kapı engelleri. Painted Fantasy Grimdark B ana sanat yönü. Sağ el tek elli ana silah, sol el kalkan. Harici hazır model, animasyon, materyal, ses, müzik veya oyun asseti kullanma; proje içinde özgün üret. Ücretli servis/veritabanı oluşturma. Render Free geçici diskini kalıcı sayma. Çalışan sistemleri silerek test geçme. Maket UI, veri satırı veya test fixture tek başına işlevsel mekanik değildir. Gerçek fiziksel Android/WAN testi yapılmadıysa yapıldı deme. TASK_LEDGER kimliklerini ve açık işleri koru.

## 3. Alpha.6 durumu ve korunacak mekanikler
SQLite aktif sefer journal/restart, karakter-dünya ayrımı, üç slot, dört kişilik ortak Abyss, otoriter envanter/depo/istasyon/takas, online SP/sınıf gelişimi, 6 kök +27 temel sınıf yeteneği +6 ırk aktifi; çoğu ırk pasifi/dezavantajı; fiziksel büyü, yay/arbalet/mühimmat, ilk ustalık/kombo, altı vücut bölgesi, uzuv kaybı ve Ruhban/Abyss rejenerasyonu; üst üste katlar, 27 basamak, kat haritası, ilk engel navigasyonu, görüş/işitme, üç biyom, Mezar Muhafızı, beş NPC, yedi özgün müzik teması, beş ses kanalı. 87 birim testi; dört WS istemcisi final koşusu 21 dk 37 sn, 16 reset, 15 reconnect. İki Chromium lobi denemesinde timeout. Production kalıcılığı yok. Aşağıdaki maddeler önceki teknik borç ve yeni saha talepleridir; mevcut kodla doğrula.

# A — Saha hataları (P0)

## 4. Fullscreen görünmez ayarlar
Gerçek Android Alpha.6 gözlemi: oyun içi ayarlar tam ekranda görünmüyor ama dokununca seçenekler çalışıyor; oyun sahnesi önde kalıyor. Kök nedeni yeniden üret ve bul: fullscreen target, DOM overlay/canvas, stacking context/z-index, top layer, opacity/visibility/display/pointer-events, transform, viewport/ResizeObserver/orientation/safe-area/PWA. Rastgele z-index artışıyla yetinme. Görünür panel kullanılabilir, gizli panel dokunulamaz; modal açıkken hareket/saldırı sızmasın, kapanınca input düzelsin; MP simülasyonu menü yüzünden durmasın. Ayarlar, duraklatma, grafik, HUD editörü, envanter, stat, yetenek, tüccar, demirci, depo, takas, rota, mini harita, ölüm/seyirci ve sonuç panellerini normal/fullscreen/standalone, Android yatay ve PC, FPS/TPS, 20 fullscreen döngüsü, açık menüyle yön ve fullscreen geçişlerinde test et. Fiziksel Android onayı açık kalabilir.

# B — Zorunlu görsel revizyon ve canlı animasyon (P1-A, sona bırakma)

## 5. Başlangıç görsel incelemesi
Kullanıcı cüce anatomisini ve düz karakter tasarım ekranını beğenmedi. Ekranlardan çıkarılan ek sanat değerlendirmeleri: kukla hissi veren yüz ve sert gövde eklemleri, yapay elf kulakları, benzer saçlar, düz kıyafet, zayıf ırk silüetleri. Bunları kullanıcı tarafından tek tek doğrulanmış hata gibi değil, revizyon hedefi olarak ele al. Altı ırkı aynı kamera, ışık ve kıyafetle önce/sonra kaydet. Poligon artırmak tek çözüm değildir; oran, silüet, hacim, materyal ve animasyon öncelikli.

## 6. Altı ırkın özgün anatomisi
Ortak animasyon altyapısı, ırka özel gerçek geometri ve anatomik profiller:
- İnsan: dengeli oranlar, omuz/boyun/kalça/diz/dirsek, doğal el, alın/elmacık/çene/burun, vücut varyasyonları.
- Elf: ince atletik, hafif uzun uzuvlar, zarif omuz, doğal ince boyun, keskin yüz, arkaya/yana uzanan doğal sivri kulak, farklı duruş/yürüyüş; aşırı manken oranı yok.
- Cüce: özellikle yeniden tasarla. Kısa güçlü gövde, geniş ve derin göğüs, kalın boyun/önkol, iri eller, kısa orantılı bacak, sağlam kalça/ayak, belirgin burun/çene/kaş, yoğun sakal, geniş dengeli duruş ve güçlü adım. İnsan modelini eksenlerde sıkıştırarak cüce yapma; baş, gövde, uzuv geometrisi özgün olsun.
- Ork: güçlü trapez/omuz, kalın boyun, geniş gövde, belirgin alt çene ve dişler, iri eller, kaslı uzuvlar, ağır duruş; yeşil insan değil.
- Külsoylu/Ashborn: kül teni, farklı yüz, soluk gözler, kontrollü stilize lanet/çatlak izleri, sakin doğaüstü duruş; gereksiz ışık kaynağı yok.
- Sürüngen Halkı: gerçek sürüngen başı/uzamış çene, pul, özgün göz, pençe/el/ayak, ayrı boyun/gövde oranları, uygunsa kuyruk. Kuyruk animasyon/ekipman/pelerin/kamera/MP clipping kontrolü.

## 7. Tam humanoid skeleton ve skinning
Alpha.6 gövde/yaka/dirsek/diz deformasyonu var fakat tek tam iskelet yok. Root, pelvis, alt/üst omurga, göğüs, boyun, baş, iki köprücük/omuz, üst-alt kol, el/parmak grupları, üst-alt bacak, ayak/ayak ucu, ırksal ek kemik/pelerin/socket'leri ortak iskelette gerçek ağırlıklı deformasyona bağla (Three.js SkinnedMesh veya eşdeğer). Omuz, kalça, dirsek, diz, gövde dönüşleri doğal; normalize ağırlık, ırk retarget, FPS/TPS, iki el ekipman, merdiven IK, limb loss, uzak MP aktörleri uyumlu. Önce insan pilotu, sonra altı ırk kabul edilebilir; gerçek kapsama göre raporla. Çalışan rig fallback'i koru. Ekipman değişiminde gereksiz rig rebuild yapma.

## 8. Yüz
Hacimli alın, kaş kemiği, göz çukuru/kapağı, burun köprüsü/uç, elmacık, yanak, çene, ağız, kulak, boyun bağlantısı. Düz yapıştırma göz/ağızla yetinme. Dengeli/keskin/geniş/ince/sert, uygunsa yaşlı varyantlar; gerçek görsel fark. Gözlerin taşması, yapay aralık, kukla gölgesi kontrolü. Düşük maliyetli painted gölgelendirme.

## 9. Saç ve sakal
Kel, çok kısa, kısa, orta, uzun, bağlı, dağınık, uygun ırkta örgülü saç; sakalsız, kirli, kısa, tam, uzun, örgülü, bıyık ve ırksal sakal. Cüceye hacimli örgüler. Düz blok yerine stilize tutam/silüet. Miğferde gizleme/uyarlama. Uygunsuz ırkta anlamsız seçenek gösterme.

## 10. Kıyafet ve materyal
Çiftçi yamalı gömlek/eski pantolon/bot/dirgen; Serseri yırtık kapüşon/paçavra/ip kemer/paslı hançer; Öğrenci yamalı cübbe/kumaş ayakkabı/eski asa. Kıvrım, dikiş, asimetrik yama, yırtık, kir, aşınma, deri kayış/toka. Başlangıç yoksulluğunu ve zayıf ekipmanı koru; kaliteli model güçlü ekipman demek değildir.

## 11. Bütün canlılarda nefes ve doğal idle
Yeni kullanıcı talebi: düz odun gibi durmasınlar. Mevcut idle/nefes kodunun kapsamı, görünürlüğü, FPS/TPS, MP, NPC/düşman, maliyeti önce incelensin. Eksikse ekle, yetersizse geliştir.
- Tüm canlı oyuncular, canlı NPC ve düşmanlar/yeni yaratıklar: göğüs kafesi hafif genişleme, karın/omurga, omuz, küçük ağırlık transferi/pelvis/diz, hafif baş/el/bilek hareketi. Tüm modeli balon gibi ölçekleme değil kemik/uygun lokal deformasyon.
- İnsan dengeli, Elf hafif kontrollü, Cüce derin göğüs ve omuz/geniş duruş, Ork güçlü göğüs/ağır duruş, Külsoylu sakin, Sürüngen Halkı göğüs-karın/baş/kuyruk.
- Yaratıklar türe göre solunum, pençe, kuyruk, çevreye bakma ve tehdit duruşu.
- İskelet biyolojik nefes almaz: omurga/baş/omuz/silahda doğaüstü küçük duruş hareketleri; zombi/lanetliler ayrı uygun idle.
- Beş Abyss NPC'si nefes, ağırlık, oyuncuya bakma ve mesleki küçük hareketler (demirci alet, tüccar bekleme, usta silah).
- Ölü/etkisiz aktöre canlı nefes uygulatma.

## 12. Duruma bağlı nefes
Normal sakin, koşu sonrası hızlanma, düşük stamina/yorgunluk, savaş sonrası toparlanma, düşük can/yaralı duruş, ağır yük/zırh, savaş hazır gerginliği, güvenli Abyss rahatlığı. Yumuşak blend, animasyon katmanı öncelikleri; saldırı/cast/dodge idle tarafından bozulmasın.

## 13. Mikro animasyonlar
Göz kırpma, baş bakışı, omuz gevşetme, tutuş düzeltme, ayaktan ayağa ağırlık, el/parmak, hafif kumaş/pelerin/saç hareketi. Abartılı rastgele sallanma yok. Aktör ID'sine dayalı farklı phase; kalabalık aynı anda nefes/bakış yapmasın.

## 14. Idle performansı
Yakın tam, orta düşük güncelleme, uzak sade, görünmez güncellemesiz LOD. 4 oyuncu/40 düşman testi. Solunum ve mikro animasyonlar istemci sunumudur; ağdan kemik açıları gönderme, otoriter hitbox/hasar/menzil/konumu etkileme. Reconnect/save sonrası doğal başlat.

## 15. FPS nefes
Çok hafif el/silah sway; kamera zıplamasın ve gerçek nişan isabeti değişmesin. Headbob ve sway ayrı yoğunluk/kapalı seçeneği. TPS gövde görünümü, kamera geçişinde animasyonun sıfırlanmaması.

## 16. Irka özgü hareket
Displacement gait korunur: insan dengeli, elf hafif, cüce kısa güçlü adım, ork ağır, Külsoylu kontrollü, sürüngen türe uygun. Gerçek hareket hızı değişmesin; ayak kayması ve çok hızlı adım regresyonu, IK.

# C — Karakter yaratma V2

## 17. Yerleşim
Mobil yatay öncelikli gerçek RPG UI. Sol ırk/kök/vücut/yüz/saç/sakal/ten/göz; orta büyük canlı döndürülebilir 3D önizleme; sağ ırk aktif/pasif/dezavantaj, kök, ekipman ve stat önizlemesi; alt isim/geri/oluştur. Küçük ekranda sekme veya iki panel; önizleme küçücük kalmasın.

## 18. Kontroller
Açılır kutuları azalt; ok, kart, palet, sekme, +/- ve dokunma hedefleri. İsim dışında klavye açma. Irk değişiminde görünüm, özellik, saç/sakal geçerliliği, kamera ve kaynak yönetimi. Üç slot ve isim doğrulaması korunur. Online görünüm özelleştirmesini de görev defterinde izle.

## 19. 3D önizleme ortamı
Taş sütun, karanlık salon, taş kaide, sıcak yan/soğuk arka ışık, kontrollü hafif sis/gölge; karakter okunur olsun. Tam vücut, yüz yakın plan, üst gövde, döndürme, zoom/reset. Cüce/ork/elf ve diğerlerine otomatik framing, baş/ayak kırpılmasın.

## 20. Ekran uyumu
740x360, 844x390, 915x412, geniş Android ve PC, fullscreen/standalone. Portrede yatay öneri/güvenli fallback; yön değişiminde taslak karakter kaybolmasın, geri/oluştur erişilebilir. Adres ve sistem çubukları/safe-area.

## 21. Görsel kabul kanıtı
Altı ırk aynı açı ön/arka/yüz; cüce/elf önce-sonra; üç kök kıyafet; saç/sakal; yeni yatay ekran; gerçek nefes/idle videosu. Tek kare nefesi kanıtlamaz. Gerçek production önizleme ve oyun içi model uyumlu.

# D — Multiplayer ve kayıt güvenliği

## 22. Chromium lobi timeout
Alpha.6 ikinci Chromium yükleme/menü adımındaki iki timeout'u incele. Shader/asset, ana thread, yazılım render CPU, worker/cache, lobi/WS yarışları, arka plan throttling, test süresi. Aşamaları ölç ve kök neden; sadece timeout yükseltme. En az üç bağımsız iki tarayıcı + iki protokol istemcisi denemesi.

## 23. Sert kapanış
SQLite journal/restart, önceki geçerli checkpoint, rollback korunur. SIGTERM ve ani kill ayrı. Kabul edilmiş alım/ganimet/sarf/mühimmat/XP/altın/takas/SP/sınıf/depo/sonuç işlemleri kaybolmasın veya çoğalmasın. Ekonomik işlemleri transaction/journal ile dayanıklı yap; her hareket tick'ini diske yazma zorunluluğu yok. Idempotency, sahiplik, revision ve lease. Eski arşiv/graph uyumu.

## 24. PostgreSQL
Repository uyumlu gerçek adaptör, migration, unique/FK, transaction, idempotency, revision, item ownership, takas rezervasyonu, run journal, session/character lease, rollback, bağlantı/reconnect. Yetkili test DB veya yerel PostgreSQL varsa entegrasyon; erişim yoksa neyin doğrulanmadığını belirt. Ücretli kaynak oluşturma, secret repoya koyma. Production depolama hâlâ dış engelse geçici modu açık göster ve güvenilir kalıcı ekonomiyi açma. SQLite korunur. Çalışan görsel/RPG işlerini DB engeliyle durdurma.

# E — Sınıf ustalığı

## 25. Onaylı sınıf ağacı
3/9/18/36 = 66 düğüm, mevcut 1/5/15/30 seviyeleri. Her ırk her sınıfı seçebilir. Çiftçi fiziksel yakın dövüş; menzilli fiziksel uzmanlık Serseri; okültizm Öğrenci. Kökler ve 27 temel yeteneği koru. Kesin ağaç:
- Çiftçi / Savaşçı / Şövalye → Muhafız, Savaş Lordu; Silah Ustası → Kılıç Ustası, Mızrak Ustası.
- Çiftçi / Barbar / Berserker → Kana Susamış, Yıkıcı; Gladyatör → Arena Şampiyonu, Cellat.
- Çiftçi / Dövüşçü / Keşiş → Demir Yumruk, Ruh Yumruğu; Kavgacı → Kemik Kıran, Savaş Keşişi.
- Serseri / Haydut / Suikastçı → Gölge Bıçağı, Zehir Ustası; Düellocu → Kılıç Dansçısı, Silahşör.
- Serseri / Okçu / Keskin Nişancı → Şahin Gözü, Ölüm Oku; Savaş Okçusu → Arbalet Ustası, Ok Yağmuru.
- Serseri / Korucu / İz Sürücü → Tuzak Ustası, Gölge Avcısı; Canavar Avcısı → Canavar Terbiyecisi, Yaban Muhafızı.
- Öğrenci / Büyücü / Elementalist → Alev Ustası, Buz Efendisi; Arkanist → Savaş Büyücüsü, Rün Ustası.
- Öğrenci / Ruhban / Paladin → Tapınak Şövalyesi, Engizisyoncu; Rahip → Ruh Şifacısı, Işık Habercisi.
- Öğrenci / Okültist / Nekromant → Ölüm Lordu, Kemik Çağıran; Lanetçi → Kan Büyücüsü, Uçurum Habercisi.

## 26. 18 uzmanlık
Her biri en az 1 özgün aktif +1 özgün pasif: 36 işlevsel yetenek hedefi. Şövalye takım/kalkan; Silah Ustası teknik/kombo; Berserker yarada öfke; Gladyatör duruş/bitirici; Keşiş stamina/meditasyon; Kavgacı fiziksel kontrol; Suikastçı gizlilik/arka saldırı; Düellocu parry; Keskin Nişancı hassas tek atış; Savaş Okçusu hareketli hızlı atış; İz Sürücü iz/tuzak; Canavar Avcısı zayıflık; Elementalist ateş/buz; Arkanist rün/mana; Paladin kutsal yakın dövüş; Rahip destek; Nekromant sınırlı çağırma; Lanetçi süreli zayıflatma/bedel. Sadece hasar çarpanı kopyaları olmasın.

## 27. 36 ileri uzmanlık
Her biri 1 özgün aktif +1 pasif: 72 hedef, toplam yeni 108 yetenek. Muhafız koruma/Savaş Lordu takım saldırısı; Kılıç/Mızrak Ustası kendi silahı; Kana Susamış sürdürülebilir saldırı/Yıkıcı ağır alan; Arena Şampiyonu uzun mücadele/Cellat bitirici; Demir Yumruk fiziksel/Ruh Yumruğu iç enerji; Kemik Kıran kontrol/Savaş Keşişi savunmalı dövüş; Gölge Bıçağı gizlilik/Zehir Ustası durum; Kılıç Dansçısı akıcılık/Silahşör hassas düello; Şahin Gözü isabet/Ölüm Oku tek hedef; Arbalet Ustası reload/Ok Yağmuru çoklu; Tuzak Ustası alan/Gölge Avcısı takip; Canavar Terbiyecisi kontrollü müttefik/Yaban Muhafızı doğa savunması; Alev Ustası yanma/Buz Efendisi soğuk; Savaş Büyücüsü savaş/Rün Ustası rün; Tapınak Şövalyesi koruma/Engizisyoncu lanet karşıtı; Ruh Şifacısı şifa/Işık Habercisi destek; Ölüm Lordu güçlü çağırma/Kemik Çağıran çoklu küçük çağırma; Kan Büyücüsü can bedeli/Uçurum Habercisi lanet/alan. Bunlar öneri etkileridir; denge ve önceki belgeleri dikkate al. Önce 18 uzmanlığı bitir, sonra üç köke dengeli dağıtılan ileri dallar. Veri girişi veya yalnızca miras alınan yetenek tamamlandı sayılmaz.

## 28. Yetenek rütbeleri
1/2/3 ve uygunsa ileri; seviye, ön koşul, SP, etkide/koruma/hedef/kaynak/cast/cooldown değişimi. Otoriter öğrenme yalnızca Abyss'te, kalıcı ve tekrara dayanıklı. Yetenek ID, rank, cost, target, cast/channel, durum, animasyon ve ses ortak motorla.

## 29. Serbest aktif yuva
Öğrenilmiş ve geçerli kök/temel/uzmanlık/ileri aktifleri seç; ayrı ırk aktifi. Kompakt palet, mobil HUD kalabalığı yok, PC keybind, kamera HUD tercihi. Sunucu seçimi doğrular; yuva değiştirerek cooldown resetleme yok.

## 30. Irklar
Her ırka 2 pasif/1 aktif/1 dezavantaj korunur ve gerçek akışta test edilir.
İnsan sınırlı yabancı kök pasifi ve +1 sarf, İkinci Nefes, lanet zayıflığı; Elf tuzak/gizli alan ve perfect dodge takip, Rüzgâr Adımı, düşük max HP; Cüce taş sırrı ve saha tamiri, Deprem, kısa dodge; Ork yaralı hedef ve fiziksel engel/duruş kırmada stamina, Savaş Narası, yavaş mana; Külsoylu lanetli enerji/ruh hasadı, Ruh Patlaması, düşük heal; Sürüngen durağan gizlilik/yenilenme, Deri Değiştirme, soğuk zayıflığı. Özellikle eksik Ork fiziksel engel açma ve tuzak/gizli geçit UI. Irka özel mekanikler yalnızca metin olmamalı.

# F — Ekipman ve envanter

## 31. Stack (öncelikli oynanabilirlik)
Oklar şu an ayrı yuva; altı yuvalı çantada okçuya engel. Ok 20–30, arbalet oku 15–25/yuva öneri; sarf ve materyal makul stack. Birleştirme/bölme, miktarla bırakma/satış/takas/depo, üst sınır, özellikleri farklı itemleri ayır, ekipman stack yok. Miktar toplamı, sahiplik, unique ID, rollback, save migration, eşzamanlı transfer. Başlangıç iksir/sarf sınırı 3 birim, insanda 4; mühimmatı ayrı politika ile oynanabilir tut, stack ile sarf sınırını delme. Klavye yerine +/-.

## 32. Silah kataloğu
Kısa/uzun kılıç, hançer, balta/büyük balta, topuz, savaş çekici, mızrak, dirgen, savaş asası, çift elli kılıç, yay/uzun yay, arbalet, ahşap/rünlü asa, büyü odağı, silahsız. Her işlevsel aile özgün model, grip, menzil, hazırlık, sweep, hasar/duruş, stamina, recovery, ustalık, kombo. Sadece isim/model kataloğu olanları ayrı raporla.

## 33. Zırh/aksesuar
Paçavra, kumaş, deri/güçlendirilmiş deri, zincir, plaka, miğfer, omuzluk, eldiven, bacak, bot, pelerin, kalkan, yüzük/tılsım/kolye. Tüm önemli slotların görsel karşılığı; altı ırk clipping, performans.

## 34. Nadirlik
Sıradan, Kaliteli, Nadir, Destansı, Efsanevi: drop ağırlığı, stat aralığı, affix sayısı, değer, görsel, özel etki. İlk derinlikte efsanevi sıradanlaşmasın.

## 35. Affix
Güç/çeviklik/dayanıklılık/zekâ/irade/algı, fizik/büyü hasarı, savunma, lanet/zehir/soğuk direnci, stamina/mana verimi, durum bonusları. Sunucu RNG, benzersiz instance, deterministik kalıcılık; reload ile affix reroll/dupe yok.

## 36. Ekonomi dengelemesi
İlk 5–10 derinlikte altın, sarf, tamir, mühimmat, drop, çanta erişimi, XP/seviye/SP, nadirlik, solo/co-op, kayıp sefer simülasyonu. Çanta 6 ücretsiz, 10/400g,14/1200g,18/3000g,24/7500g,30/15000g (öneri; değişiklik gerekçeli). Kuşanılmış eşya yuva kullanmaz, ağırlık ayrı. Başarı yeni altın %100, yenilgi yeni altın %50, eski altın/XP/SP/taşınan loot korunur, harcanmış sarf geri gelmez; yerde kalan eşya sefer sonunda kaybolur. Başarısızlıkta aynı derinlik, başarıda ilerleme; kolay tekrar istismarını önle.

# G — Savaş ve animasyon

## 37. Analog yay
Basılı tutma, sürekli draw miktarı, min/tam germe, sürdürme, bırakma/iptal, stamina, draw'a göre hız/hasar, mobil kontrol. Gerçek kiriş/grip, TPS/FPS paralaks, duvar engeli, sunucu doğrulama.

## 38. İki el IK
Yay/arbalet, çift elli kılıç/balta, mızrak/asa: ana ve ikinci grip, bilek/dirsek/omuz, ırksal uzuv uzunluğu, el havada veya silah içinde kalmasın.

## 39. Arbalet reload
Tutuş, germe, bolt yerleştirme, hazırlık, doldururken hareket kısıtı, kesilme, tetik ve recovery animasyonu. Yaydan belirgin farklı.

## 40. Ustalık ve kombolar
Silah ailesi/rütbe/teknik açma, hafif zincir, ağır geçiş, parry/dodge karşılığı, stance kırma, kontrollü input buffer, animasyon blend. Geçerli isabetle kazanım, güvenli alanda boş saldırı ve sonsuz iptal zinciri yok.

## 41. Büyü ve çağırma
Mevcut fiziksel mermiler korunur. Ortak motorla alan/süreli alan, koruma/grup şifa, rün/lanet, can bedeli/ruh, tuzak, geçici müttefik. Çağırmalar sunucu otoriter, owner, süre/sayı kotası, uygun AI, checkpoint/reconnect.

# H — Bölgesel hasar

## 42. Kopan uzuv görselleri
Mevcut limb mask mekaniklerini koru; ayrılan kol/bacak ayrı stilize mesh, kısa sınırlı fizik/yerçekimi/zemin/dönüş, kan, ömür ve pooling/dispose. Gore kapalıyken rahatsız edici görsel yok; hasar kuralları değişmez, ağ/sunucu gereksiz fizik yükü yok.

## 43. Yaralı animasyonlar
Sağ kol yoksa ana silah engeli/tekme/tek kollu idle; sol kol yoksa kalkan engeli/tek kollu savunma; bacak yarasında topallama, ağır yarada hareket/dodge/recovery cezası, bacak kaybında kısıtlı alternatif hareket. Gerçek simülasyonla uyumlu.

## 44. Rejenerasyon parşömeni
Nadir sarf, maliyet, kesilebilir kullanım, bir uzuv geri gelir (yaralı olabilir), server/save/load; Ruhban ve Abyss otomatik rejenerasyon korunur.

## 45. Takım diriltme
Yakın etkileşim, süre, saldırıyla kesilme, sarf/yetenek bedeli, sınırlı can/kısa toparlanma, seyirciden çıkış, eşzamanlı duplicate engeli. Rahip/Ruhban farklı destek. Bütün takım öldüğünde mevcut başarısızlık; %50/%100 ödül politikası korunur.

# I — Dungeon ve AI

## 46. Katlar
Mevcut 27 basamak/üst salon korunur. Birden çok üst oda, bağlantı, merdiven tasarımı, kat düzeni, takım arkadaşı farklı kat işareti, AI/mermi/yakın dövüş kat engelleri. Jeneratör 3/4 kayıt/checksum uyumu.

## 47. Navigasyon
Grid/waypoint/navmesh uygun yaklaşım; sütun, köşe, sandık, dekor, kapı, merdiven, farklı kat, açılan/kapanan geçit. Düşman engel dolaşsın, dar geçit yığılması azalsın, son konuma gidip arayabilsin. Cache/bütçe, her kare tam hesap yok.

## 48. Grup taktikleri
Çevreleme, saldırı fırsatı sırası, yığılma önleme, kalkan ön/menzilli arka, büyücünün cast konumu, uygun canlıda yaralı geri çekilme, çok oyunculu tehdit, kontrollü hedef değişimi/takip bırakma. Ölümsüz/canlı farklı davranabilir.

## 49. Gizlilik
Yürüme/sprint/zırh/silah/kırılma/büyü sesi, görüş konisi, karanlık, son konum, şüphe/arama/alarm. Haydut/Suikastçı/Korucu/Sürüngen özellikleri, anlaşılır feedback. Elf/Cüce/Korucu tuzak ve gizli geçit etkileşimlerini koru.

## 50. Beş yeni düşman
Çürümüş zombi, Lanetli şövalye, Kemik canavarı, Zehirli yeraltı yaratığı, Karanlık büyücü. Özgün silüet/model, idle/uygun solunum, gait, gerçek saldırı/telegraph, direnç/zayıflık/loot; yalnızca renkli iskelet değil.

## 51. Çürümenin Efendisi
Mezarlık boss'u: özgün çürümüş silüet, kök/kemik/zırh, ağır türe uygun idle/hareket, ağır saldırı, zehirli alan, sınırlı minion, telegraph/recovery, ikinci faz, özel loot; otoriter.

## 52. Lanetli Başrahip
Ritüel Tapınağı boss'u: özgün cübbe/yüz, fiziksel büyü, lanet alanı, kesilebilir cast, güvenli konum değiştirme, ikinci faz, özgün efekt ve özel loot; otoriter.

## 53. Mezar Muhafızı
Korunur; doğal ağır saldırı, telegraph, faz geçişi, hazırlık, solo/co-op davranış dengesi, özel eşya ödülü, ölümsüz idle.

## 54. Üç yeni biyom
Kül Mahzeni, Çürümüş Yeraltı Mezarlığı, Lanetli Ritüel Tapınağı korunur. Yeni öneriler:
- Donmuş Yeraltı Geçitleri: buzlu taş/su/kırağı, soğuk mavi ışık, buz tuzağı/soğuk etki, ambiyans.
- Terk Edilmiş Madenler: kaya, ahşap destek, eski ray/araba, kırık alet, damar, dar geçit/çökme riski.
- Kızıl Uçurum: kızıl taş, boşluk/kırık köprü, ısı veya lanet, karanlık kristal, tehlikeli çevre.
Her biyom farklı mimari/materyal/dekor/oda/tuzak/düşman dağılımı/çevre riski/ambiyans; renk filtresiyle yetinme.

# J — Abyss ve ses

## 55. NPC
Tüccar/demirci/eğitim ustası/büyü öğretmeni/depo muhafızı yeni rig, yüz/kıyafet/duruş, nefes, mesleki hareket, diyalog/etkileşim. Büyü öğretmeni eğitim ustasından ayrı anlamlı hizmet. Online güvenli alan ve portal korunur.

## 56. Ses
Yedi özgün tema ve beş ses kanalı korunur. Yeni biyom/boss katmanı, silah/büyü/yaratık, zemin ayak sesi, hafif uygun nefes/yorgunluk, ekipman sesi. Mesafe ve öncelik, ses kalabalığı yok, akıcı geçiş, Web Audio kaynak temizliği. Hazır müzik yok.

# K — Performans

## 57. Referans
Alpha.6 raporunda 4 oyuncu/40 düşman CPU p95 Alpha.5→6 Kül Mahzeni 0,700→0,873 ms, prosedürel 3,028→3,988 ms. JSON 4,95→4,53 ve 4,58→4,55 KiB. Düşük TPS 174 draw/158498 üçgen. SwiftShader 4–5 karelik örnek fiziksel GPU kanıtı değildir. Aynı koşullu daha uzun ölçüm.

## 58. Karakter optimizasyonu
Skeleton/skin/kemik güncellemesi, animasyon/idle/IK LOD, görünmez aktör, materyal/geometri/ekipman paylaşımı, saç/sakal, atlas/shader, preview dispose. Düşük profil aynı anatomi/silüeti koruyan sade model; kontrolsüz üçgen artışı yok.

## 59. Sunucu
4 oyuncu ve 10/20/40, uygunsa 80 düşman; mermi, durum, çağırma, boss, çok oda/kat, ekonomi/checkpoint. CPU median/p95/p99, duvar tick, paket/kuyruk, bellek, DB süresi. 60 Hz bütçesi, cache, pooling, sınırlı pathfinding, async DB.

## 60. Android
Meşale min görünürlük/yumuşak geçiş, Grimdark, düşük draw, oda/kat culling, parçacık/decal/mermi pooling, fullscreen/PWA/joystick/HUD/multitouch/FPS-TPS. Gerçek cihaz uzun vadeli hedef düşük 50–60, orta 45–60, yüksek 35–50, Ultra 30–45 FPS; ölçülmemişse hedef. Eski Alpha.1 Ultra ~35 ve Alpha.2 düşük ~29–31 farklı koşul, eş benchmark değil.

# L — Test matrisi

## 61. Görsel/animasyon
Altı ırk oran/yüz/saç/sakal/preview/cüce framing/elf kulak; sağ silah sol kalkan; skeleton/weight/omuz/kalça; iki el IK, analog yay/reload, merdiven; nefes, durum hızı, phase farkı, iskelet biyolojik nefessiz, NPC/düşman idle, FPS sway, LOD; limb loss/yaralı hareket/regen. Idle gerçek savaş sonucunu değiştirmez.

## 62. Fullscreen/UI
Normal/fullscreen ayar, envanter, yetenek, takas, tüccar, mini harita, pause ve diğer paneller; açık menüyle 20 giriş/çıkış, görünürlük ve pointer tutarlılığı, yatay karakter ekranı, yön değişimi/taşma/safe-area, standalone, eski protokol. Gizli ama dokunulan panel regresyonu.

## 63. RPG
66 düğüm, 6 kök, 27 temel, yeni uzmanlık/ileri; her aktif gerçek etki, her pasif gerçek koşul, maliyet/cooldown/cast/status/mermi/çağırma, rank/slot/geçersiz slot/online SP/save/reconnect. Gerçek ırk aktif/pasif/dezavantaj. Sadece şema testini yetenek testi diye sayma.

## 64. Ekonomi
Stack split/merge/limit, mühimmat/sarf sınırı, altı çanta, rarity/affix deterministik, reload, düşür/al, miktar takas/depo/merchant/smith, sahiplik, duplicate, ani kill/rollback, PostgreSQL mevcutsa. Toplam miktar ve eşya konumu/sahibi invariant. Kalıcı mod yoksa gerçek online işlemleri kapalı tut.

## 65. Dungeon
En az 4000 seed, tek/çok kat, üst üste odalar, merdiven, eski/yeni biyom, gizli oda, kilit/anahtar, tuzak/spawn/boss erişimi, AI/mermi/kamera, restore/checksum/eski jeneratör. Başarısız seed sakla.

## 66. Uzun MP
Alpha.6 21:37 final, 4 protokol istemcisi, 16 reset, 15 reconnect. Final kodda hedef 30+ dk. 4 oyuncu ortak Abyss, takas/stack, yetenek/mermi/çağırma, AI/boss, limb/revive, reconnect/sonuç/ani kill/restore. RTT 50/100/200/400 ms, jitter, kesinti, delta atlama/resync. Özellikle iki Chromium + iki WS tekrar. Protokol soak, kalıcı ekonomi ve gerçek browser/WAN kapsamlarını ayrı raporla.

## 67. Bellek
Altı ırk/saç/sakal/zoom/preview tekrar, ekipman, skinning, NPC/idle, uzuv/regen, mermi/çağırma, kat, fullscreen, Abyss, takas, WS, audio. Geometry/material/texture/skeleton/listener/audio node ve heap trendi; kısa test uzun süre garantisi değildir.

# M — İş takibi ve teslim

## 68. TASK_LEDGER
docs/TASK_LEDGER.md güncelle, eski ID silme. ART-004 tam skeleton, RPG-004 sınıflar, DB-002 production, DB-003 ani kapanış, DB-004 PG, ECON-001 stack/affix, ECON-002 takas, COM-002 analog/IK, COM-003 ustalık/katalog, GORE-001 uzuv/animasyon, AI-001, WORLD-004 boss, PERF-001 cihaz. Yeni (çakışırsa benzersiz): UX-004 fullscreen, UX-005 karakter V2, ART-005 anatomi, ART-006 yüz/saç/sakal, ANIM-002 nefes/idle, ANIM-003 ırksal hareket, NET-003 timeout, COM-004 diriltme, WORLD-005 biyom. İlk faz, durum, commit, test, eksik, saha ihtiyacı, sonraki işlem. Doğrulandı / Saha bekliyor / Kısmi / Planlandı / Bloke / Regresyon ayrımı.

## 69. Belgeler
AGENTS.md, README.md ve docs/{GAME_DESIGN,ROADMAP,TASK_LEDGER,ART_DIRECTION,ARCHITECTURE,COMBAT_DESIGN,SKILL_SYSTEM,ECONOMY_DESIGN,PERSISTENCE,NETWORK_PROTOCOL,PERFORMANCE_BUDGET,ASSET_GENERATION}.md güncelle. Gerekirse CHARACTER_ART_V2, HUMANOID_RIG, IDLE_ANIMATION_SYSTEM, CHARACTER_CREATION_UI, CLASS_MASTERY, ITEM_AFFIX_SYSTEM, STACK_SYSTEM, BOSS_DESIGN, BIOME_DESIGN belgeleri.

## 70. Render
Mevcut dun-and-dun-abyss, https://dun-and-dun-abyss.onrender.com, Frankfurt, Free, Node22.22.0, build npm ci && npm run build, start npm start, /health, NPM_CONFIG_INCLUDE=dev. render.yaml hedef codex/abyss-class-art-mastery0. Versiyon 0.1.0-alpha.7, gerekiyorsa protokol yükselt; PWA ve migration güvenliği. Health sürüm/protokol/minimal sağlık ve geçici/kalıcı mod, secret yok. Production HTTP/WS yerel doğrulama; canlı erişim yoksa açık belirt. Yetkisiz servis değişikliği ve ücretli kaynak yok. STARS'a dokunma.

## 71. Üretim kanıtları
Gerçek production screenshot: fullscreen ayar/envanter; yatay creator, altı ırk ve yüzler, cüce/elf önce-sonra, saç/sakal/kök kıyafet, rig ve omuz/kalça, sınıf ağacı ve yeni yetenek/palet, stack/rarity/affix, iki el kılıç/analog yay/reload, yara/uzuv/regen/revive, kat/AI/yeni düşman/boss/biyom/NPC, performans ve ağ paneli. Video: altı ırk idle/nefes, creator, cüce/elf yürüyüş ve savaş, NPC idle, canlı/iskelet farkı, FPS/TPS, yay/iki el, yetenek, yaralı hareket, boss. Fixture/kanca kullanımı belirtilir, sahte maket yok. Yalnızca uygulanmış özellikler için kanıt.

## 72. Kesin öncelik
P0: fullscreen ve tüm menüler; Chromium timeout; kayıt/takas/ani kill.
P1-A zorunlu: anatomi (özellikle cüce/elf), skeleton, yüz/saç/sakal/kıyafet, bütün canlılarda nefes/idle, ırksal gait ve FPS sway, yatay creator ve özgün preview, performans. Bu fazı sona atma.
P1-B: mühimmat/sarf stack, 18 uzmanlık, rank/slot, eksik ırk, 36 ileri sınıf, ekipman/rarity/affix/denge.
P1-C: analog yay, iki el IK/reload, ustalık/kombo, limb mesh/yaralı animasyon, regen parşömeni, takım diriltme.
P2: katlar, navigasyon/taktik/gizlilik, beş düşman, iki boss, üç biyom, NPC ve ses.
PG bağımsız teknik görev olarak erken güvenli aşamada; üretim DB engeli diğer işleri durdurmaz. Performans ve regresyon sürekli. Kapasite yetmezse açık görevleri deftere işle ve güvenli çalışan checkpoint bırak.

## 73. Raporlar
reports/ALPHA7-SUMMARY.md ve ilgili ALPHA7-{FULLSCREEN-FIX,CHARACTER-ART,IDLE-ANIMATION,CHARACTER-CREATION,CLASS-MASTERY,ITEM-ECONOMY,COMBAT,PERSISTENCE,MULTIPLAYER,DUNGEON-AI,PERFORMANCE}.md; uygulandıysa BOSSES, BIOMES, AUDIO. Ham ölçümler, log, ekran/video.
Türkçe sonuç: taban/HEAD/branch/PR/sürüm/protokol; tamamlanan/kısmi/başlanmayan/bloke; fullscreen gerçek nedeni ve test; altı ırk/cüce-elf önce-sonra/skeleton/yüz/saç/creator; başlangıç idle, nefes kapsamı, NPC/düşman/ırksal hareket ve performans; uzmanlık/ileri yetenek sayıları, rank/slot; stack/katalog/rarity/affix/denge; analog yay/IK, uzuv/regen/revive; AI/düşman/boss/biyom; PG/production/timeout; test geçti-kaldı, uzun MP, eş koşullu Alpha.6 performans, gerçek Android/WAN açıkları, Render, görev defteri, sonraki faz. Uygulanmamış işin testini geçti yazma.

## 74. Son teslimat
Her checkpoint typecheck, unit, production build, ilgili entegrasyon; ara commit. Çalışan kodu commit/push et: codex/abyss-class-art-mastery0. Alpha.6 geliştirme dalını taban alan taslak PR aç, main'e merge yapma. 0.1.0-alpha.7 ve seçilecek Render dalını doğrula. Kullanıcıya rapor, açık işler ve test sınırlarını sun.
Görev dosyasının sonu: ALPHA7-END-74. Şimdi uygulamaya başla.
