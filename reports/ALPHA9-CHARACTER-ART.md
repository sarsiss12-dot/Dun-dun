# Alpha.9 · Anatomi ve ölçek

Cücenin kafası enine daraltılıp düşey yönde açıldı. Kalça, derin gövde ve el hacmi genişledi. Orkta toprak tonu, daha ağır boyun, geniş omuz, dolgun çene ve kıvrımlı dişler kullanıldı. Yeni oranlar aktör çarpışma hacimlerini ve saldırı erişimini değiştirmez. Ekipman şeması, anatomik sağ ana el ve sol kalkan korunur.

Creator yerel ve çevrimiçi akışta eş ölçek ve yalnız önizlemede silah gizleme sunar. Yüz kadrajında uzun silah çizilmez. Mobil önizleme 64 ms aralıklı animasyon ve kenar yumuşatmasız kendi küçük bağlamıyla çalışır. Ekipman ve stat ekranları bu bağlamı kurmaz.

Çiftçi başlangıç kıyafeti ve sabit bind pozu ölçüleri dünya birimindedir. Omuz sütunu klavikula pivotlarının, kalça sütunu üst bacak pivotlarının arasıdır. Baş kutusu görünür saç ve sakalı kapsar.

| Irk | Tam boy | Baş | Göz | Omuz pivotu | Kalça | Kol | Bacak |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| İnsan | 1,798 | 0,301 | 1,66 | 0,180 | 0,232 | 0,564 | 0,750 |
| Elf | 1,933 | 0,324 | 1,78 | 0,160 | 0,190 | 0,607 | 0,806 |
| Cüce | 1,498 | 0,339 | 1,35 | 0,209 | 0,318 | 0,458 | 0,608 |
| Ork | 1,954 | 0,322 | 1,81 | 0,220 | 0,329 | 0,615 | 0,818 |
| Külsoylu | 1,834 | 0,307 | 1,69 | 0,169 | 0,212 | 0,576 | 0,765 |
| Sürüngen | 1,728 | 0,291 | 1,59 | 0,187 | 0,235 | 0,542 | 0,720 |

Üretim Chromium'unda iki sürüm için altı ırkın ön, arka ve yüz kadrajı çekildi. Node üzerinde gerçek Three.js rig ile 40 aktör ve 260 örnekte idle kemik güncellemesi medyan 0,310 ms, p95 1,119 ms. Doku Canvas invokasyonları hafif taklitle geçildi. Ölçüm GPU çizimini kapsamaz. [36 karşılaştırma görüntüsü](screenshots-alpha9/) · [Creator videosu](alpha9-creator-idle.webm) · [Rig ölçümü](alpha9-rig-measure.json)

Tam esnek kıyafet ve retarget kombinasyonları, bütün ırk ve silahlarda FPS clipping, ırksal bacak merdiven IK'si ve mevcut karakterin kozmetik düzenlemesi açık. Cüce boyu önceki basık silüeti iyileştirmek için öneri aralığının biraz üzerinde seçildi.

Üretim tarayıcısında altı ırkı döndüren 20 Creator/ekipman turu, ana el silahını değiştirirken 40 önizleme WebGL bağlamını kapattı. [Kaynak yaşam döngüsü](alpha9-resource-browser.json)
