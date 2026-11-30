# Alpha.9 · Performans

## Tarayıcı A/B

Chromium 156.0.8078.79, ANGLE SwiftShader, 844×390 ve DPR 1. İki Node üretim derlemesi, aynı Kül Mahzeni doğuşu, Painted Fantasy B, duran simülasyon, 3,45 kamera mesafesi ve 0,53 omuz ofseti kullanıldı. Alpha.9 TPS takip geometrisi farklı olduğundan kamera konumu iki sürümde yaklaşık 0,28 dünya birimi ayrılır. FPS göz konumu aynı. Her satır en az 30 saniye `requestAnimationFrame` aralığı, çizim sayısı ve son HUD örneğini içerir. FPS medyan kare süresinden türetilir. Yazılım işleyicisinin CPU ve GPU maliyeti bu ölçümde ayrıştırılamaz. Fiziksel Android performansı açık. [Koşu ve kamera konumu](performance-alpha9.json) · [Ölçüm kodu](../tests/performance.mjs)

| Sürüm | Profil | Kamera | Kare | FPS | p50 ms | p95 ms | p99 ms | Çizim | Üçgen | Işık | Heap | Geometri / doku |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Alpha.8 | Düşük | TPS | 171 | 6,67 | 149,90 | 366,60 | 633,30 | 168 | 159.344 | 5 | 42.9 MiB | 165 / 19 |
| Alpha.8 | Düşük | FPS | 107 | 3,53 | 283,30 | 500,10 | 566,60 | 134 | 147.508 | 5 | 28.8 MiB | 178 / 22 |
| Alpha.8 | Orta | TPS | 82 | 3,00 | 333,30 | 900,00 | 1316,50 | 293 | 213.562 | 7 | 47.2 MiB | 177 / 20 |
| Alpha.8 | Orta | FPS | 108 | 3,53 | 283,30 | 550,10 | 733,30 | 204 | 185.152 | 7 | 29.2 MiB | 194 / 23 |
| Alpha.8 | Yüksek | TPS | 72 | 2,40 | 416,60 | 783,30 | 1200,00 | 307 | 213.576 | 8 | 44.2 MiB | 182 / 33 |
| Alpha.8 | Yüksek | FPS | 72 | 2,50 | 400,10 | 866,60 | 1200,10 | 218 | 185.166 | 9 | 29.4 MiB | 195 / 35 |
| Alpha.8 | Ultra | TPS | 52 | 1,76 | 566,60 | 1083,30 | 1116,70 | 307 | 213.576 | 8 | 27.4 MiB | 182 / 33 |
| Alpha.8 | Ultra | FPS | 49 | 1,71 | 583,40 | 1233,20 | 1399,90 | 218 | 185.166 | 10 | 30.1 MiB | 195 / 36 |
| Alpha.9 | Düşük | TPS | 203 | 7,50 | 133,40 | 300,00 | 366,70 | 168 | 159.344 | 5 | 42.8 MiB | 168 / 19 |
| Alpha.9 | Düşük | FPS | 210 | 7,50 | 133,40 | 283,40 | 350,00 | 134 | 147.508 | 5 | 45.1 MiB | 134 / 18 |
| Alpha.9 | Orta | TPS | 104 | 3,53 | 283,30 | 516,60 | 833,30 | 293 | 213.562 | 7 | 27.2 MiB | 184 / 20 |
| Alpha.9 | Orta | FPS | 106 | 3,75 | 266,70 | 583,40 | 733,30 | 204 | 185.152 | 7 | 29.3 MiB | 142 / 19 |
| Alpha.9 | Yüksek | TPS | 68 | 2,31 | 433,30 | 583,40 | 1066,60 | 307 | 213.576 | 8 | 43.8 MiB | 185 / 33 |
| Alpha.9 | Yüksek | FPS | 68 | 2,31 | 433,30 | 783,30 | 949,90 | 218 | 185.166 | 9 | 29.3 MiB | 198 / 36 |
| Alpha.9 | Ultra | TPS | 51 | 1,71 | 583,30 | 1149,90 | 1800,00 | 307 | 213.576 | 8 | 27.4 MiB | 185 / 33 |
| Alpha.9 | Ultra | FPS | 49 | 1,67 | 600,10 | 1266,70 | 1699,90 | 218 | 185.166 | 10 | 28.6 MiB | 143 / 32 |

Düşük profilde Kül Mahzeni geometri yükü iki sürümde TPS 159.344 ve FPS 147.508 üçgen. İlk koşuda Düşük TPS p95 366,6 → 300,0 ms ve FPS p95 500,1 → 283,4 ms ölçüldü. Orta ve Yüksek profilde medyan ve kuyruk uçları aynı yönde hareket etmedi. Ultra ve diğer profillerin tek örneği ortam dalgalanmasına açık. Kullanıcı arayüzü için paylaşılan vektörler ve seyrek önizleme, sabit sahne ölçümündeki FPS değişiminin nedenini tek başına açıklamaz.

### Düşük profil tekrarları

| Tekrar | TPS medyan FPS α8 / α9 | TPS p95 ms α8 / α9 | FPS medyan FPS α8 / α9 | FPS p95 ms α8 / α9 |
| ---: | ---: | ---: | ---: | ---: |
| 1 | 6,67 / 7,50 | 366,60 / 300,00 | 3,53 / 7,50 | 500,10 / 283,40 |
| 2 | 7,50 / 7,50 | 300,10 / 266,70 | 7,50 / 8,57 | 266,70 / 250,00 |
| 3 | 7,50 / 6,67 | 249,90 / 266,70 | 7,50 / 8,56 | 266,70 / 266,60 |

Düşük profilde üç tekrar tamamlandı. Yük dağılımı ve tekrarlar arası fark ham kare aralıklarıyla birlikte verildi. [Tekrar 2](performance-alpha9-low-2.json) · [Tekrar 3](performance-alpha9-low-3.json)

## Node sunucu A/B

Node 22.22.0, seed 31, jeneratör 5, ölçüm başına 1.200 tick ve 20 Hz snapshot. Kül Mahzeni ve prosedürel sahnede 1, 2 ve 4 oyuncu ile 10, 20, 40 ve 80 düşman ölçüldü. Aşağıda dört oyunculu ağır satırlar yer alır. Ağ boyutları JSON baytları ve tüm 48 koşul ham dosyadadır. Alpha.9 otoriter simülasyon kodunu değiştirmedi. Süre farkları bu tezgâh koşusunun ölçüm değişkenliğini gösterir. [48 koşul ve yöntem](alpha9-matched-server.json) · [Benchmark kodu](../tests/compare-server.mjs)

| Sürüm | Sahne | Düşman | Tick p50 ms | Tick p95 ms | Tick p99 ms | CPU p95 ms | Ortalama bayt | Tam bayt |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Alpha.8 | Kül Mahzeni | 40 | 0,144 | 0,226 | 0,433 | 0,225 | 3750 | 20311 |
| Alpha.8 | Kül Mahzeni | 80 | 0,396 | 0,551 | 0,727 | 0,542 | 7125 | 35423 |
| Alpha.8 | Prosedürel | 40 | 1,348 | 1,920 | 2,572 | 1,934 | 3686 | 20301 |
| Alpha.8 | Prosedürel | 80 | 4,016 | 4,820 | 6,962 | 5,016 | 7029 | 35337 |
| Alpha.9 | Kül Mahzeni | 40 | 0,141 | 0,191 | 0,410 | 0,194 | 3750 | 20311 |
| Alpha.9 | Kül Mahzeni | 80 | 0,387 | 0,487 | 0,718 | 0,496 | 7125 | 35424 |
| Alpha.9 | Prosedürel | 40 | 1,262 | 2,045 | 3,860 | 1,970 | 3686 | 20301 |
| Alpha.9 | Prosedürel | 80 | 3,881 | 4,818 | 6,229 | 5,267 | 7030 | 35338 |

## Kaynak ömrü

- 40 gerçek Three.js rig ve 260 idle örneğinde Node üzerinde medyan 0,310 ms ve p95 1,119 ms. Canvas doku bağlamı küçük bir test karşılığıyla verildi. [Rig ve yöntem](alpha9-rig-measure.json)
- Bir iskeletin üretim sahnesinde görsel temizliğinden sonra renderer geometri sayısı 313 → 293 oldu. Gerçek ganimet aynı kimlikle yerde kaldı ve etkileşimle alınabildi. [Ölüm ve ganimet](alpha9-death-loot.json)
- On dungeon kurulum ve kapanış çevrimi ile altı biyomun Chromium açılışı ölçüldü. Dört ağ istemcili 30:38 koşusu ayrı gerçekleştirildi. [Sahne sayacı](alpha9-dungeon-tests.json) · [Biyomlar](alpha9-world-browser.json) · [Ağ koşusu](alpha9-soak-final.json)

Genel üretim regresyonunda Kül Mahzeni yeniden başlatma döngüleri 66,9 saniye sürdü. Geometri/doku sayısı başta ve sonda 215/20, istemci kapatılınca 0/0 oldu. [Tarayıcı döngüsü ve sayaçlar](alpha9-browser-regression.json)

Altı ırkı döndüren 20 Creator/ekipman turu 40 önizleme WebGL bağlamının kapanmasını doğruladı. Kapanışta iki tuval kaldı. Beşinci turdan yirminciye renderer 163 geometri ve 19 doku, JS dinleyici sayısı 105 olarak kaldı. GC sonrası JS heap 9,95 → 10,50 MB ölçüldü. Bu kısa gözlemde fiziksel GPU belleği örneklenmedi. [Önizleme yaşam döngüsü](alpha9-resource-browser.json)

Saatlik heap, ses ve GPU zamanlayıcı ölçümü, yoğun mermi/savaş ve 80 görünür ceset matrisi açık. Fiziksel iki Android cihazda ısınma, PWA ve grafik profili kıyası gerekir. [Saha akışı](ALPHA9-FIELD-TEST.md)
