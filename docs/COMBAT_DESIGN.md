# Savaş

Simülasyon zamanı 60 Hz’dir. Tablodaki vuruş aralıkları, tetikleme anındaki 0 tick’e göre alt sınır dahil, üst sınır hariç ölçülür.

| Eylem | Hazırlık / aktif / toparlanma (tick) | Stamina | Hasar / duruş |
| --- | --- | --- | --- |
| Hafif | 14 / 9 / 20 | 19 | 29 / 32 |
| Ağır | 25 / 12 / 26 | 33 | 47 / 57 |
| İskelet | 33 / 10 / 34 | AI | 23 / 28 |

Tablo laboratuvarın zırhlı avatarı ve iskelet profilidir. Her aktif tick önceki ve güncel kılıç çizgileri arasındaki bölgeyi tarar. Hedef yarıçapı ve dünya geometrisi isabeti sınırlar. Her saldırı hedefi bir kez işler. Müşterek simülasyon gerçek görsel kılıç ucundan bağımsızdır. Animasyon hazırlık ve aktif pozlarını aynı tick pencerelerinden alır.

Dodge 26 stamina ve 33 tick, dokunulmazlık `[4,20)`. R ile parry 11 stamina ve 31 tick, pencere `[3,13)`. Blok gelen yönü ve stamina’yı kontrol eder. Başarılı parry saldıranı stagger eder. Stamina yenilenmesi son harcamadan sonra 52 tick bekler. Duruş yavaşça düşer ve eşikte stagger başlar. İsabet durumu gövde ve kollarla sınırlı bir bölge eşlemesi kullanır. Baş ve bacakların veri yuvaları hazırdır.

İskelet yakında görüş sorgusu yapar, yaklaşır, hazırlık işaretini gösterir ve toparlanır. Kalkanlı muhafız bekleme aralığında bloklayabilir. Art arda darbeler iskelet veya oyuncuyu düşürebilir. İşitme, araştırma, gezinme grafiği, takım taktiği ve sınıf kaynakları sonraki fazlarda.

Kap kırılınca kalıcı sahne kimliği oturum içinde kırıldı olarak işaretlenir. Bir altın düşüşü eklenir. Etkileşimde ödül yalnız bir kez alınır. Efekt bütçesine bağlı geçici parçalar, yönlü izler ve kırılma sesi ayrı görsel/işitsel olaylardır.

## P2 yön ve hareket

PC hareket tuşları ve mobil joystick kamera yönündeki hareketi dünya eksenlerine çevirir. Serbestken hareket varsa karakter o yöne döner. Saldırı başında karakter yönü `attackYaw` değerine alınır. Hareket ve kamera girdileri aktif saldırı boyunca bu yönü değiştiremez. Hedef kilidi rakibin yönünü ayrı verir; karakter o yöne bakarken yana hareket edebilir. Dodge hareket vektörünü veya yön girdisi yoksa facing’e göre geri kaçışı başlangıçta kaydeder.

Adım evresi gerçek yer değiştirme ile ilerler. PC’de C yürüyüş, Shift sprint. Analog girdi yürüyüşten koşuya geçer. Kilitte strafe, blokta savunma yürüyüşü. Düz zemin hedefiyle iki parçalı bacak çözümü ve ayak bileği telafisi kullanılır. Görsel silah yönü aktif aşamada simülasyonun açısal taramasına yaklaşır.

Mobil saldırıya kısa dokunuş hafif, 320 ms tutuş ağır saldırıdır. Savunmada tutuş blok, 190 ms altında bırakma parry verir. Kök silahları aktif oyun profillerine sahiptir. Aşağıdaki değerler hafif/ağır olarak verilir.


| Kök ve silah | Hazırlık (tick) | Menzil (m) | Hasar | Savuruşta hedef üst sınırı |
| --- | --- | --- | --- | --- |
| Çiftçi · Dirgen | 17 / 29 | 1.74 / 1.94 | 19 / 32 | 2 |
| Serseri · Hançer | 10 / 18 | .99 / 1.14 | 15 / 24 | 1 |
| Öğrenci · Asa | 16 / 26 | 1.54 / 1.68 | 13 / 23 | 2 |

FPS yatay yön niyetini komuta ekler. TPS kamera serbest bakışı komuttan ayrı kalır. Hedef kilidi iki modda da yüzü geçerli hedefe dönük tutar. Kamera pitch’i, viewmodel ve FOV menzili değiştirmez. Kapılar kapalıyken sweep görüş hattını engeller. Otoriter co-op simülasyonu can, düşman, duruş, kırılma, ganimet ve bölgesel hasarı tutar. Oyuncu öngörüsünde animasyon ve hareket erken başlayabilir; can ve ödül sunucu snapshot’ında kesinleşir.


## Alpha.4
Uygulandı. Ana silah anatomik sağ, kalkan sol. Grip profilleri ileri yönelim, bilek yükselişi ve dirsek açısı sağlar. Hasar sweep’i hâlâ sunucu tick’iyle sınırlı. Okçu mesafe korur, ağır iskelet yavaş saldırır, lanetçi menzilli çizgi kullanır. Mezar Muhafızı savuruş, alan darbesi ve ileri hamle döngüsüne sahip. İkinci faz saldırı zamanlamasını değiştirir.
Kısmen uygulandı. Boss grupta %16/ek oyuncu can alır. Gelişmiş çok oyunculu davranış ölçekleme, fiziksel ok mermisi, zombiler, oda yol bulma ve ırksal aktiflerin etkileri planlandı.

## Alpha.5 yetenek ve savunma

**Uygulandı.** Üç kök aktifi, altı ırkın prototip aktifleri, mana, cast interruption ve sarf süresi ortak kuralda. Kıvılcım görüş hattı ister. Sarf kesilirse harcanmış kalır. Ağırlık hareket ve dodge’a yansır.

**Kısmen uygulandı veya planlandı.** Yay/arbalet, tam fiziğe sahip mermiler, sınıfa özel büyü aileleri, kombo ve silah ustalığı sonraki aşamadır. Düşman bölgesel tepkisi ve gore ayarları korunur.

## Alpha.6 savaş motoru

Fiziksel mermi ve trap aktörleri oda başına 48 ile sınırlıdır. Önceki ve sonraki konumu birleştiren segment kapı, duvar, tavan ve hedef hacmini sınar. İnsan ve düşmanlar aynı 60 Hz simülasyonu kullanır. Dost ateşi kapalıdır. Kaynak ve bekleme otoritede tutulur ve hazırlık darbe ya da uygun dodge ile kesilebilir. Yaralanma, geçici efektler, mermiler ve kombo pencereleri kayda dahil edilir.

Yakın vuruşlar yatay sweep ve temas yüksekliğini altı bölge hacmine bağlar. Mermi tam üç boyutlu hacmi kullanır. Silah, kalkan ve hareket bölgesel kayıptan etkilenir. Ruhban Şifa’sı bir kayıp uzvu yaralı seviyeye getirir. Abyss dönüşü yeni sağlıklı aktör oluşturur. İstemcide kan ayarı yalnızca görsel etkiyi değiştirir. Ayrılan bağımsız uzuv geometrisi, diriltme ve ayrıntılı yaralanma seviyeleri açık.

## Alpha.7

Analog yay sekiz tick altı germe sonrası ok bırakmaz. Güç, hız ve erişim 44 tick’e kadar artar. Germe dayanıklılık tüketir. Dodge, darbe, kesilen giriş veya pencere odağı kaybı atışı iptal edebilir. Arbalet ayrı yükleme ve ateşleme eylemleri kullanır. Yay gövdesi sol elde, ok çekişi sağ elde. Yakın dövüş ana silahı sağ, kalkan soldadır. Çift elli modellerde ikinci el görsel IK hedefini izler.

Bölgesel sonuçlar aynıdır. Orta/yüksek kan profilinde kopan uzuv havuzdan kısa süreli görsel nesne alır. Rejenerasyon bir uzvu yaralı duruma getirir. Diriltme 1,75 m içinde görüş hattı ve mana ister. Normal 82 tick ve 34 mana, İnanç ile 20 mana, Ruh Bağı ile 62 tick ve 14 mana. Diriltmede hedef tek yardımcıya ayrılır. Ağır bir darbe hazırlığı keser.

## Alpha.8 · Etki ve çağırma

Yeni pasifler gerçek savaş olayında çalışır. Etki süresi ve yoğunluğu ortak durum motorunda sınırlandırılır. Çift etkili rünler önceki fiziki mermi ve swept collision yolunu kullanır. Üçlü Yaylım üç ok harcar. İtme ve kısa sıçrama güvenli zemin/çarpışma sorgusu kullanır. Takım destek ve arındırma aynı kat/görüş aralığındaki yaşayan üyeleri etkiler. Faz ve çağırma olayları ağda ve sefer kontrol noktasında taşınır. [Çağırma](../reports/ALPHA8-SUMMONS.md)

## Alpha.9

Kamera geçişi 220 ms çizgisel blend ve yumuşatılmış lens ile görsel katmanda çalışır. Serbest TPS facing ile kamera yaw ayrıdır. NPC ölümü 60 Hz otoriter elapsed alanından belirlenir. Oyuncu cesedi diriltme için kalır. NPC görselinin kaldırılması ganimet veya XP sonucu üretmez.

## Alpha.10 · Parti ölçeği ve boss zırhı

Sefer başında üye sayısına göre normal düşman ve boss canı/hasarı ayrı eğrilerle ölçeklenir. Üç ve dört kişide odalara yakın dövüşçü takviye eklenir. Partide (2+) boss başladığı saldırıyı bir sendelemeyle bırakmaz, duruş kırılınca sendeler. Solo'da eski davranış korunur. Oyuncunun sendeleme eşiği Dayanıklılık'tan gelir (45 + 2 × Dayanıklılık, tabanda 55). Çeviklik dodge mesafesini ve bedelini, Algı yay/arbalet hasarını ve tuzak hasarını etkiler. [Solo/co-op](../reports/ALPHA10-SOLO-COOP.md) · [Statlar](../reports/ALPHA10-STAT-EFFECTS.md)
