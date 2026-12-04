# Sınıf ilerlemesi ve yetenekler

## Uygulandı

66 düğüm tasarımda olduğu gibi korunur. Yerel ve doğrulanmış çevrimiçi Abyss eğitiminde oyuncu bir sonraki dalı inceler ve ikinci düğmeyle onaylar. Sunulan geçişin doğrudan üst düğümü ve 5/15/30 eşiği denetlenir. Öğrenilmiş kök yetenekler korunur. Altı kök yeteneğinde ilk özellik seviye 2 ve 1 SP gerektirir. Aktif yetenek aynı kökün pasifini ön koşul olarak ister. SP ve sınıf işlemi tek yerel kayıt içindedir.

| Kök | Pasif | Aktif |
| --- | --- | --- |
| Çiftçi | Bedensel Emek, stamina ve toparlanma | Güçlü Savuruş, güçlendirilmiş ağır vuruş |
| Serseri | Sokak İçgüdüsü, daha uzun dodge | Kirli Numara, yakında duruş hasarı |
| Öğrenci | Meraklı Zihin, mana ve yenilenme | Arkan Kıvılcım, hazırlığı kesilebilir görüş hattı saldırısı |

G kök yeteneği, B ırk yeteneği, H sefer çantasını açar. Dokunmatik kısayol sol üst gruptadır. Mana, bekleme ve vuruş 60 Hz kurallarına bağlıdır. Kıvılcım altı metrelik fiziksel mermi çıkarır. İsabet geometrisi kamera efektlerinden bağımsızdır.

## Dokuz temel sınıf

Pasif için seviye 5 ve 1 SP gerekir. Aktifler aynı daldaki pasifi ve 2 SP ister. İki aktif Z/X ile kullanılır. Kaynak harcaması ve bekleme hazırlıkta başlar, hasar hazırlık bittiğinde veya mermi çarptığında oluşur. Aktifleri temel sınıfın alt dalları miras alır.

| Sınıf | Pasif | Aktif I | Aktif II |
| --- | --- | --- | --- |
| Savaşçı | Sağlam Duruş | Kalkan Darbesi | Karşı Saldırı |
| Barbar | Savaş Öfkesi | Yıkıcı Savuruş | Öfke Patlaması |
| Dövüşçü | Akıcı Hareket | Seri Yumruk | Sarsıcı Tekme |
| Haydut | Fırsatçı | Zehirli Bıçak | Gölge Hamlesi |
| Okçu | Dengeli Nişan | Güçlü Atış | Hızlı Atış |
| Korucu | Avcı Sezgisi | Av İşareti | Kapan Kur |
| Büyücü | Mana Disiplini | Ateş Mermisi | Buz Mızrağı |
| Ruhban | İnanç | Şifa | Kutsal Koruma |
| Okültist | Ruh Hasadı | Zayıflık Laneti | Ruh Mermisi |

## Kısmen uygulandı

Altı ırk aktifi çalışır. İnsan sarf kapasitesi, tek yabancı pasif ve lanet zayıflığı kullanır. Elf can cezası, tuzak/geçit sezgisi ve dokunulmazlıkla atlatma sonrası kısa hazırlık alır. Cüce kısa dodge, taş sezgisi ve seferde bir saha tamiri kullanır. Ork Kan Kokusu, duruş kırmada stamina ve yavaş mana yenilenmesi kullanır. Külsoylu öldürme veya lanetliyken geçerli isabetten ruh alır ve daha az iyileşir. Sürüngen Halkı durağan gizlilik, hafif yenilenme ve buz zayıflığı kullanır. Orka özel fiziksel kapı açma Alpha.7’de eklendi. Bütün ırk özelliklerinin uçtan uca saha matrisi açıktır.

## Planlandı veya bloke

Canlı çevrimiçi öğrenim yetkili kalıcı sunucuya bağlıdır. Özgün kombo animasyonları ve denge saha testleri açık.

## Alpha.7 · Ustalık

Mevcut 66 düğüm korunur. 18 uzmanlık × iki yetenek ve altı ileri dal × iki yetenek oyuna bağlandı. İleri dallar Muhafız, Kılıç Ustası, Zehir Ustası, Arbalet Ustası, Alev Ustası ve Ruh Şifacısı. Kalan otuz ileri dal için yetenek uygulaması açık.

Kök aktifler G’de kalır ve Z/X’e de takılabilir. Aynı etkin kimlik iki yuvada tutulamaz. Aktif rütbeleri 1–3. Rütbe 2 üç SP, rütbe 3 beş SP ve iki/dört ek seviye ister. Rütbe daha kısa hazırlık/bekleme ve daha kuvvetli hasar, etki veya koruma sağlar. Öğrenme, rütbe ve bağlama Abyss’te doğrulanır. Süreler istemci görsel tercihlerinden bağımsızdır.

## Alpha.8 · İleri dallar

66 sınıf düğümünde 6 kök, 27 temel, 36 uzmanlık ve 72 ileri dal yeteneği var. Toplam 141 sınıf yeteneği ve altı ayrı ırk aktifi. Yeni 30 ileri dalın her birinde aktif ve tetik koşullu pasif bulunur. Pasifler doğrulanmış isabet, parry, blok, dodge, durum, şifa, alınan darbe, öldürme veya çağırma olayına bağlanır. Denge sayıları ilk aday değerleridir.

Kök aktifler de rütbe 1–3. Yükseltme eşiği, SP bedeli ve Abyss koşulu aynıdır. Rütbe beklemeyi kısaltır. Güçlü Savuruş ağırlığı, Kirli Numara duruş hasarı ve Arkan Kıvılcım hazırlık/hasar değerleri rütbeyle değişir. `Yetenekler` paleti savaş alanında dört kısayolu katlar. Serbest yuva ataması ve rütbe yönetimi Abyss’te yapılır. Yerel palet bekleme ve mana durumunu verir. Çevrimiçi palet süre göstergeleri ve özelleştirilebilir konum açık. [Sınıf kanıtı](../reports/ALPHA8-CLASS-MASTERY.md)

## Alpha.9

Üç kök sekmesi, dört seviye katmanı ve 66 düğüm oyuncunun mevcut ve ilerleyen dalını gösterir. Seviye ile Abyss koşulu sağlanınca ayrı onay sunulur. Eğitim ekranındaki öğrenme ve slot atama gerçek `skillsFor` verisini ve mevcut otoriter işlemleri kullanır.

## Alpha.11 · Yetenek erişimi

Saha hatası düzeltildi: öğrenilen yeteneklerin butonu artık her zaman görünür. [Kök neden ve kanıt](../reports/ALPHA11-SKILL-HUD.md)

- **Pasif ve aktif:** Her kökün ilk öğrenilebilen yeteneği pasiftir ve butonu yoktur. Öğretmen ekranı her satırda "Pasif · otomatik çalışır, buton gerekmez" veya aktifin bağlı olduğu tuşu (G, Z, X ya da "atanmadı") yazar. Öğrenme mesajı yeteneğin nasıl kullanılacağını söyler.
- **Yetenek çubuğu:** Savaşta, saldırı tuşlarının yanında Teknik (G), Z, X ve Irk (B) butonları her zaman görünür. Çubuk HUD düzenleyicisinde "Yetenek çubuğu" olarak taşınır, boyutu ve opaklığı ayarlanır. Kendi katlama düğmesi (✦) hiçbir durumda kaybolmaz. Butonda bekleme süresi veya eksik mana/stamina yazar.
- **Otomatik atama:** Öğrenilen sınıf aktifi ilk boş uyumlu Z/X yuvasına girer. Mevcut seçim ezilmez. İki yuva doluysa "Değiştir" ikinci dokunuşla onay ister ve çıkacak yeteneği gösterir. Kök aktif yalnız G'dedir. Hiç bağlama yapılmamış eski kayıtlarda boş yuva öğrenilmiş uyumlu aktifle dolar.
- **Reddedilen basış:** Yerel oyunda ortak kuraldan gerçek neden bildirilir (kalkan gerekir, silah uymuyor, blok/parry sonrası açılır, bekleme, kaynak, yuva boş). Çevrimiçi kararı sunucu verir.

## Alpha.12 · İki tarayıcı regresyonu
İki Chromium ve gerçek doğrulanmış SQLite ile uçtan uca test yapıldı. Kapsam:
- öğrenme, SP'nin bir kez düşmesi, Z/X otomatik bağlama;
- dolu yuvada onaylı değiştirme;
- portal sonrası dokunuş ve sunucu cooldown'u;
- yeniden bağlanma;
- 740/844/915 tam ekran ve üç parmak.

Düzeltilen hata: Z/X'e bağlanan kök teknik artık G ile aynı sınıf cooldown'unu yayınlar ve gösterir. Öğretmen Mira'nın ipucu kartı otomatik yuva davranışını anlatır. [Rapor](../reports/ALPHA12-SKILL-REGRESSION.md)

