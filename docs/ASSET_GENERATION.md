# Özgün asset üretimi

- `materials.ts` seed ile CanvasTexture üretir. Yüzey gradyanı, tabaka, çizik, çatlak ve damarlar taş, metal, ahşap ve kumaş için farklılaşır. Dışarıdan texture, font, ses, model veya ikon dosyası çekilmez.
- `geometry.ts` yontulmuş taş extrüzyonu, lathe profili, tüp eğrisi ve vertex rengi sunar. Döşeme çeşitleri instanced edilir. Yapısal parçalar ortak malzemeye göre tek mesh’te toplanır. Kumaşlar eğrili yüzey ve altın çizgiler kullanır.
- `architecture.ts` yığma taş zemin, duvar, kemer, sütun, tonoz, kaide, basamak, kapı ve parmaklık üretir. Yan kemerler kör revak olarak çizilir. Merdiven ve bazı dekoratif unsurların collider’ı görsel biçimi takip etmez.
- `decor.ts` fıçı gövde tahtaları, lathe vazo, sandık, meşale, kemik dekoru, kristal, yosun, zincir, ağ ve moloz üretir. Bazı çevre kemikleri basit dekoratif geometridir. Kül Mahzeni’ndeki bazı örnekler dekor amaçlıdır. Prosedürel rotada ayrı mekanizmalar oynanabilir.
- `character.ts` baş ve zırhı kesit loft’larıyla, burun, kulak, çene, kaş, göz, saç ve sakalı ek geometrilerle inşa eder. Gövde, omuzluk, eldiven, kemer, bot, silah ve kalkan ayrı üretilir. İskeletin göğüs kafesi, kemik şaftları ve arketip kalkanı parametrelenir. Aynı rijit eklemdeki geometri malzemeye göre birleştirilir.
- Pelerin üç kemik ve verteks ağırlıklarıyla skin edilir. Geri kalan gövde hiyerarşik eklem rig’idir. Yürüyüş hızı ve yönü bacak pozunu değiştirir. Saldırılar, dodge, blok/parry, darbe, stagger ve ölüm poz interpolasyonu kullanır. Düz zemin için iki segment ayak çözümü kullanılır. Eğim telafisi, humanoid retarget ve tam ağırlıklı gövde skinning’i açıktır.
- Atlas tüm yüzeyler için yeni bir performans alternatifi. Şu an desenler küçük CanvasTexture’larda paylaşılır. Dekor dağıtımı sabit salon şablonunda seçili seed ile değişir.
- `lab-audio.ts` filtrelenmiş gürültü ve osilatör zarflarıyla kılıç, darbe, blok/parry, düşüş, ayak sesi, kırılma ve meşale ambiyansı üretir.

Alpha.3 oda yüzeyleri malzeme başına birleştirilir. Oda görünümü kendi texture/mesh kaynaklarına sahiptir ve seed değişiminde bırakılır. Kamera altındaki FPS rig yalnız kollara ve kuşanılmış parçalarına mesh görünürlüğü verir. PWA PNG’leri `tools/pwa-icon.py` tarafından özgün olarak üretilir.

Ekipman portları baş, gövde, omuzlar, eldivenler, bacaklar, ayakkabılar, pelerin, ana/yan el ve çanta için rig içinde adlandırılır. Silah, kalkan, kapüşon ve pelerin ilgili portu kullanır. Başlangıç kökü seçimi bütün kıyafeti değiştirdiğinden mevcut görünümü yeniden kurar. Envanter ve port bazlı canlı kıyafet değişimi açık.


## Alpha.4
Uygulandı. `joint-skin.ts` dirsek ve diz geçişlerine iki kemikli, ağırlıklı SkinnedMesh kumaş halkası ekler. Kalkan ve silah socket’i anatomik eksene bağlanır. Irk baş ve vücut şekilleri, mezarlık ve tapınak bezemeleri koddan gelir.
Kısmen uygulandı. Gövdenin büyük kısmı önceki parçalı rig’i korur. Tam gövde skinning ve ekipmanın bağımsız geometri önbelleği planlandı. Dış varlık bağımlılığı yok.

## Alpha.5 yeni modeller

**Uygulandı.** Taş basamak ve altı kapasiteye ölçeklenen kumaş/deri çanta mevcut prosedürel mesh ve materyal üretimini kullanır. Rün ve kıvılcım efekti mevcut efekt havuzunda. Ambiyans, kodla sentezlenen gürültü ve osilatörler kullanır.

**Kısmen uygulandı veya planlandı.** Yay, arbalet, yeni düşman ve tam rig deformasyonu kapsamı sonraki faza kalır.

## Alpha.6 özgün üretim

Kumaş ve yaka loft geometrileri Three.js kemik ağırlıkları alır. Tüm altı ırk aynı üretim fonksiyonunu ve kendi ölçeğini kullanır. Yeni zırh geometrileri prosedürel loft, lathe ve düşük segmentli torus ile üretilir. Yay ve arbalet yerel boru ve yüzey geometrilerinden oluşur. Mermiler tek instanced mesh ve renk paleti kullanır. Ses efektleri ve müzik Web Audio osilatörleri, filtrelenmiş seed’li gürültü ve zarflarla üretilir.

Abyss sakinleri aynı procedural karakter fabrikasından, ayrı ırk/görünüm/ekipman ayarlarıyla üretilir. Görsel aktörleri istemcide kalır. İstasyon erişiminin konumu ve ekonomisi sunucunun paylaşılan veri tanımından gelir.

## Alpha.7

Kafatası profili, kaş ve elmacık hacmi, kulak ve saç çizgisi prosedürel loft, tube ve ellipsoid ile üretilir. Cüce sakal örgüleri ayrı sarmal tutamlardır. Altı ırkta ortak kemik hiyerarşisi vardır. Ekipman ve benzer materyaller eklemler içinde gruplanır. Yaya dinamik kiriş, iki elli silahlara kavrama hedefi eklenir. Farklı silah ailesi için ahşap, dövme metal ve kaynak dokusu proje kodundan gelir.

Yeni biyom süsleri taş, ray, ahşap tahkimat, buz ve kristal geometrisini oda gruplarına böler. Web Audio dijital sentezdir. Dosyaya kaydedilen PNG ve WebM yalnızca otomasyon kanıtıdır ve oyuna asset olarak yüklenmez.

## Alpha.8 · Ortak kemik ağırlıkları

Kumaş geometrileri aynı shared Skeleton’a bind edilir. Ağırlıklar omuz, dirsek, bilek, kalça, diz ve ayak bileği çevresinde bantlar halinde karışır. Sürüngen kuyruğu iki yeni yön eklemi kullanır. Eldiven/ayakkabı ve sert zırh bileşenleri ayrı ekipman bağlantılarındadır. Eski rijit uzuv ve eklem köprüsü geliştirme fallback’i korunur. Biyom köprüsü ve taş engelleri prosedürel geometridir. [Karakter kanıtı](../reports/ALPHA8-CHARACTER-ART.md)

## Alpha.9

Alpha.9 ikon ve rota çizgileri kod tabanlı SVG ile oluşturulur. Hazır oyun görseli veya ikon paketi eklenmedi. Sahnedeki ganimet ve bırakılan kılıçlar paylaşılan instance gruplarını kullanır. Meşale şekli düşük çözünürlüklü ortak lathe geometrisidir.
