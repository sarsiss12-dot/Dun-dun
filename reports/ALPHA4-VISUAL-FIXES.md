# Alpha.4 · Saha görsel düzeltmeleri

## Uygulandı

Rig +Z’ye bakıyor. Anatomik sağ -X, sol +X. Eski kılıç bağlantısı +X kullandığı için arka görünümde sol elde kalıyordu. Yeni ana el `rightHand`, yan el `leftHand`. Aynı üretici dünya rig’i, co-op avatarları ve FPS ön kollarını kurar. Ön ve arka görünüm ile FPS socket zinciri production Chromium’da denetlendi.

Kılıç, dirgen, hançer ve asa için dirsek, omuz, ileri yönelim ve yükseliş katsayıları var. Kalkan için ayrı bekleme ve blok pozu. Aktif vuruştaki tarama sunucunun commit açısına bağlı. Hafif/ağır saldırı, blok, parry, dodge, darbe ve ölüm mevcut state’leri kullanır.

Önceki düşük profilde her kare yeniden sıralanan yakın meşaleler `visible` ile kesiliyordu. Her alev için tek batch sıcak taban lekesi eklendi. Sınırlı gerçek ışık havuzu 1,3 m hysteresis ve yaklaşık 0,31 saniyelik fade kuyruklarıyla devrediliyor. Sol üst yaşamsal alan, sağ üst düğmeler ve üst orta mesaj bölgesi ayrı konumlarda. Mesajlar pointer yakalamaz, tekrarlar birleşir, öncelikli ağ mesajları beklemeden görünür.

## Kısmen uygulandı

Dirsek ve dizlerde etkin ikişer kemikli ağırlıklı deri/kumaş geçişi var. Gövde, omuz ve kalça kalan eski parçalı rig’i korur. Eğimde ayağın ayrı yükseklik/sapma sorgusu var. Tam humanoid skinning, ekipman çarpışmasının otomatik ölçümü, ayrı çift elli IK ve cihazda duruş ayarı açık.

[Ön görünüm](screenshots-alpha4/rpg/12-right-sword-left-shield-front.png) · [Arka görünüm](screenshots-alpha4/rpg/13-right-sword-left-shield-back.png) · [Yüz](screenshots-alpha4/rpg/16-face.png) · [Düşük profilde meşaleler](screenshots-alpha4/rpg/14-low-torch-hall.png) · [FPS elleri](screenshots-alpha4/rpg/08-upper-fps.png)
