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

## P2 yön ve hareket

PC hareket tuşları ve mobil joystick kamera yönündeki hareketi dünya eksenlerine çevirir. Serbestken hareket varsa karakter o yöne döner. Saldırı başında karakter yönü `attackYaw` değerine alınır. Hareket ve kamera girdileri aktif saldırı boyunca bu yönü değiştiremez. Hedef kilidi rakibin yönünü ayrı verir; karakter o yöne bakarken yana hareket edebilir. Dodge hareket vektörünü veya yön girdisi yoksa facing’e göre geri kaçışı başlangıçta kaydeder.

Adım evresi gerçek yer değiştirme ile ilerler. PC’de C yürüyüş, Shift sprint. Analog girdi yürüyüşten koşuya geçer. Kilitte strafe, blokta savunma yürüyüşü. Düz zemin hedefiyle iki parçalı bacak çözümü ve ayak bileği telafisi kullanılır. Görsel silah yönü aktif aşamada simülasyonun açısal taramasına yaklaşır.

Mobil saldırıya kısa dokunuş hafif, 320 ms tutuş ağır saldırıdır. Savunmada tutuş blok, 190 ms altında bırakma parry verir. Kök sınıf dirgen, paslı hançer ve asası bu fazda görünüm prototipleridir. İleride silah menzili ve hareket setleri sınıf rolüyle beraber tasarlanacak.
