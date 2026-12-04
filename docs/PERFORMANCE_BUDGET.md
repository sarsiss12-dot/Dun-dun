# Performans bütçesi

| Profil | Taban çözünürlük | FPS tavanı | Gölge (px) | Dinamik ışık | Efekt üst sınırı | İz üst sınırı |
| --- | --- | --- | --- | --- | --- | --- |
| Düşük | .64× | 30 | 0 | 2 | 28 | 8 |
| Orta | .86× | 60 | 512 | 4 | 56 | 16 |
| Yüksek | 1× | 60 | 1024 | 6 | 88 | 24 |
| Ultra | 1.25× | 60 | 2048 | 9 | 128 | 36 |

Android önceliği sürdürülebilir 30 FPS (33.3 ms), güçlü cihazlarda 60 FPS (16.7 ms). Profil oranı cihaz piksel oranıyla çarpılır ve sınırlandırılır. Render çağrısı süresinden yumuşak çözünürlük katsayısı ayarlanır. Bu ölçüm asenkron GPU tamamlama süresiyle eşdeğer değildir. İleride timer query ve gerçek cihaz ölçümleri kullanılmalı.

Zemin instancing, statik mesh batching, dinamik ışık kotası, uzak yüz detayı kısma, frustum culling, parçacık havuzu ve iz kotası var. Çizim/üçgen sayısı Three.js render bilgisidir ve gölge/post işlem geçişlerini kapsayabilir. Fizik sayacı collider, avatar ve aktif parça sayısıdır. JS heap, Chromium sağlayabilirse gözlem amaçlıdır ve GC döngüsüyle dalgalanır. Geometry/texture sayacı yalnız renderer’a yüklenen kaynakları sayar.

Kullanıcının alpha.1 Android saha referansı Ultra’da yaklaşık 35 FPS. Model, çözünürlük, termal durum ve cihaz süresi ayrıntıları paylaşılmadı. Alpha.2 için fiziksel Android doğrulaması açık. SwiftShader, yazılım kare maliyeti ve iş yükü karşılaştırması sağlar. [P2 ölçümleri](../reports/P2-RESULT.md).

P2 sabit ışık sayısını ve aynı mobil profil çözünürlüğünü korur. Meşale farkı yoğunluk ve renk üzerinden sağlanır. Grimdark çevre işaretleri malzemeye göre birleştirilir, dövüş parçaları havuzdan ve dekoratif toz profil bütçesinden beslenir. Yerel kıyaslamada iki production derleme aynı Chromium, çözünürlük ve grafik profiliyle çalışır.


Alpha.3 yakın düzlemli kamera için fizik katıları paylaşılır; segment sorguları XZ geniş fazıyla ilgisiz katıları eler. 10 m’den uzaktaki aktörlerde görsel poz üç karede bir güncellenir. Prosedürel odalar yaklaşık 21 m dışında gizlenir, koridor/oda geometrisi malzemeye göre gruplanır ve dört havuz ışığı en yakın meşalelere atanır. Düşük profilde dinamik meşaleler iki adettir. HUD stamina değeri değiştikçe yazılır. İsteğe bağlı dinamik çözünürlük 80 karelik pencere kullanır ve DOM boyutlarını etkilemez.

P11 fiziksel cihaz hedefleri Düşük 50–60, Orta 45–60, Yüksek 35–50 ve Ultra 30–45 FPS. Mevcut Düşük varsayılan 30 FPS tavanını korur; Ayarlar’dan 60 seçilebilir. Alpha.3 karşılaştırması 844×390, DPR 1, aynı Kül Mahzeni doğuşu ve B stiliyle yapılır. Sabit sahne ölçümü CPU/GPU karışık yazılım kare süresidir. [Alpha.3 sonuçları](../reports/ALPHA3-SUMMARY.md)


## Alpha.4 saha ve tezgâh verisi
Kullanıcının ayrı koşullardaki Android referansları Alpha.1 Ultra yaklaşık 35 FPS ve Alpha.2 Düşük savaş sonrası 29,4–31 FPS, 32,2–34 ms, 74–75 draw call, yaklaşık 120.350 üçgen, 5 ışık, 0,16–0,24 ms simülasyon ve yaklaşık 42,6 MiB heap. Bunlar aynı grafik profili ve konumda alınmadı.
Uygulandı. Düşük profilde meşale kotası büyütülmeden alevler ve batched zemin lekesi korunur. Ağda V3 delta ve periyodik tam görüntü kullanılır.
Kısmen uygulandı. Yeni skinning bölgesi üretimde var. Sürekli cihaz heap trendi ve termal test bekliyor. [Alpha.4 performans raporu](../reports/ALPHA4-PERFORMANCE.md)

## Alpha.5 ölçüm güvencesi

**Uygulandı.** Çarpışma slab hesabında eksen başına geçici dizi kaldırıldı. Geçit takibi yalnızca görüşünü kaybetmiş aktif düşmanlarda ve yeniden hesaplama aralığıyla çalışır. Ses için iki sürekli osilatör ve bir paylaşılan gürültü tamponu kullanılır.

**Kısmen uygulandı veya planlandı.** Ölçüm ayrıntıları [Alpha.5 performans raporunda](../reports/ALPHA5-PERFORMANCE.md). Termal, Android GPU ve fiziksel WAN hedefleri saha ölçümü bekler.

## Alpha.6

Oda mermileri 48 ile sınırlıdır ve istemcide paylaşılan tek çizim nesnesi kullanır. AI köşe adaylarını kısa mesafeli bir sorgu ve 14 tick cache ile değerlendirir. Kat görünürlüğü kamera yüksekliğini hesaba katar. Render Low profilinin meşale asgari parıltısı korunur. Üretim ekranları ve aynı koşullu yazılım ölçümleri [performans raporunda](../reports/ALPHA6-PERFORMANCE.md).

## Alpha.7 kapsamı

Dört oyuncu ve 10/20/40 düşman için aynı 1.200 tick komutu ve seed 31 kıyaslandı. Yazılım raster sonuçları fiziksel Android GPU sonucu olarak yorumlanmaz. Menü ve modallar arka plan FPS limitine sahiptir. Karakter önizlemesi yaklaşık 20 Hz, uzaktaki aktörler seyrek poz güncellemesi kullanır. Ayrılan uzuv havuzu altı görsel parçayla sınırlı. Özgün dokular ve birleşik geometriler kullanılır. [Ölçüm dosyaları](../reports/ALPHA7-PERFORMANCE.md)

## Alpha.8 · Ölçüm koşulları

Eş koşullu Alpha.7 ve Alpha.8 karşılaştırması dört oyuncu, seed 31, jeneratör 5, 1.200 tick, 20 Hz ve 10/20/40/80 düşman senaryolarını kapsar. Chromium SwiftShader ile 844×390, dört profil ve FPS/TPS ayrıca ölçülür. Sahne başlangıcında tarayıcı WebGL ve sahne hazırlığı ayrı zamanlanır. Fiziksel Android ölçümü gerekir. [Ham ve özet ölçümler](../reports/ALPHA8-PERFORMANCE.md)

## Alpha.9

İkonlar aynı vektör tanımlarını kullanır ve envanter hücreleri için sürekli WebGL açmaz. Ekipman, rota, depo ve eğitimde sürekli 3D gezgin önizlemesi kaldırıldı. Aktör model temizliği kimlik kümesi kullanır. Yerleşmiş NPC ölümü tekrar poz hesaplamaz ve sonunda Three.js kaynakları serbest kalır.

Alpha.9 kıyasında Kül Mahzeni sabit durumu 844×390 DPR 1 ile her profil ve kamera için 30 saniye örneklendi. Düşük profilde ek tekrarlar var. Sunucu tezgâhında 48 eş koşullu senaryo kaydedildi. Ölçümler gerçek Android GPU hedeflerinden ayrı izlenir. [Ölçüm koşulları ve ham kare süreleri](../reports/ALPHA9-PERFORMANCE.md)

## Alpha.13

Rastgele Görünüş mevcut tek Creator WebGL bağlamında çalışır. Önceki önizleme modeli ve malzemeleri değişim sırasında serbest bırakılır. Alpha.13 ağ, görsel ve ölçüm sınırları teslimat raporunda. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
