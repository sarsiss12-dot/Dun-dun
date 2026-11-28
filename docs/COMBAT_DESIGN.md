# Savaş

Simülasyon zamanı 60 Hz’dir. Tablodaki vuruş aralıkları, tetikleme anındaki 0 tick’e göre alt sınır dahil, üst sınır hariç ölçülür.

| Eylem | Hazırlık / aktif / toparlanma (tick) | Stamina | Hasar / duruş |
| --- | --- | --- | --- |
| Hafif | 14 / 9 / 20 | 19 | 29 / 32 |
| Ağır | 25 / 12 / 26 | 33 | 47 / 57 |
| İskelet | 33 / 10 / 34 | AI | 23 / 28 |

Her aktif tick ileri açının bir dilimini tarar. Menzil, hedef yarıçapı, açısal örtüşme ve katı geometri kontrol edilir. Her saldırı hedefi bir kez işler. Müşterek simülasyon gerçek görsel kılıç ucundan bağımsızdır. Animasyon hazırlık ve aktif pozlarını aynı tick pencerelerinden alır.

Dodge 26 stamina ve 33 tick, dokunulmazlık `[4,20)`. R ile parry 11 stamina ve 31 tick, pencere `[3,13)`. Blok gelen yönü ve stamina’yı kontrol eder. Başarılı parry saldıranı stagger eder. Stamina yenilenmesi son harcamadan sonra 52 tick bekler. Duruş yavaşça düşer ve eşikte stagger başlar. İsabet durumu gövde ve kollarla sınırlı bir bölge eşlemesi kullanır. Baş ve bacakların veri yuvaları hazırdır.

İskelet yakında görüş sorgusu yapar, yaklaşır, hazırlık işaretini gösterir ve toparlanır. Kalkanlı muhafız bekleme aralığında bloklayabilir. Art arda darbeler iskelet veya oyuncuyu düşürebilir. İşitme, araştırma, gezinme grafiği, takım taktiği ve sınıf kaynakları sonraki fazlarda.

Kap kırılınca kalıcı sahne kimliği oturum içinde kırıldı olarak işaretlenir. Bir altın düşüşü eklenir. Etkileşimde ödül yalnız bir kez alınır. Efekt bütçesine bağlı geçici parçalar, yönlü izler ve kırılma sesi ayrı görsel/işitsel olaylardır.
