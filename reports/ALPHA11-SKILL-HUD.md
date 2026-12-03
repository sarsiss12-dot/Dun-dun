# Alpha.11 · P0 saha hatası: öğrenilmiş yetenek için buton yok

Saha bildirimi: "Bir tane skill almama rağmen onu kullanılacak şekilde bir buton görememiştim." Yeteneğin adı, sürüm, aktif/pasif türü ve solo/online durumu bilinmiyordu. Aşağıdaki nedenler gerçek üretim arayüzünde yeniden üretildi, varsayılmadı.

## Yeniden üretim (düzeltmeden önce)

`node tests/alpha11-skill-hud.mjs`, Alpha.10 kodu (`609e319`) üzerinde production build ile çalıştırıldı. Fixture: yerel IndexedDB cüce Çiftçi, seviye 15, 12 SP, sınıf Savaşçı, hiç yeteneği yok. Öğrenme, bağlama ve kullanım normal arayüzle yapıldı. Ulaşılabilen 17 kontrolden 14'ü başarısız oldu. Z düğmesi olmadığı için dokunarak kullanma, bekleme etiketi ve paletin açık kalması adımlarına hiç ulaşılamadı. Masaüstünde klavye G çalışıyordu: sorun dokunmatik erişim ve keşfedilebilirlikti ([sonuç](screenshots-alpha11/skill-hud-before/result.json), [ekran](screenshots-alpha11/skill-hud-before/03-dungeon-hud.png), [video](screenshots-alpha11/skill-hud-before/skill-hud.webm)).

| Olasılık (görev §4) | Sonuç | Kanıt |
| --- | --- | --- |
| Pasif öğrenildi, buton gerekmiyor ama arayüz açıklamıyor | **Doğrulandı, birincil neden.** Her kökün öğrenilebilen ilk yeteneği pasif (Bedensel Emek, Sokak İçgüdüsü, Meraklı Zihin), çünkü aktif onu ön koşul ister. Öğretmen "Yetenek düzeni güncellendi" diyordu, türü ve butonu söylemiyordu. | Öğrenme mesajı kontrolü başarısız |
| Kök aktif G, ırk B veya Z/X butonu görünmüyor | **Doğrulandı.** Bütün yetenek butonları sol üst kutudaki katlanmış "Yetenekler" listesinin içindeydi. Varsayılan kapalıydı ve her kullanımdan sonra yeniden kapanıyordu. Savaş tuşlarının yanında hiçbir yetenek butonu yoktu. | G/Z/X/B 'hidden', 740/844/915/1280 genişlikte görünür değil |
| Aktif öğrenildi ama atanmadı / boş yuvaya otomatik bağlama yok | **Doğrulandı, kısmi.** Varsayılan yuvalar yalnız temel sınıf (seviye 5) aktiflerini içeriyordu. Uzmanlık (15) ve ileri dal (30) aktifleri hiçbir zaman otomatik atanmıyordu. Oyuncu bir kez elle bağlama yaptıysa sonra öğrenilen aktifler de atanmıyordu. | Birim testi `alpha11-skills` |
| Dolu yuva sessizce değişiyor | **Doğrulandı.** "Yuvaya ata" mevcut yeteneği onaysız çıkarıyordu. | Kod incelemesi |
| Yanlış skill id / duplicate | Görülmedi. `bindSkill` aynı yeteneği iki yuvada tutmuyor. Kök aktif Z'ye konursa aynı G bekleme süresini kullanıyor, bypass yok. | Birim testi |
| HUD tercih migration, fullscreen/katman | Görülmedi. Palet kapalı olduğu için buton hiç çizilmiyordu, katman sorunu yoktu. | Tarayıcı testi |
| Sefer/restore sonrası yuva kaybı | Görülmedi. Yuvalar karakterde saklanıyor ve sefer başında `activeSlots` ile kuruluyor. | Çevrimiçi test |
| Online ACK / yenileme | Görülmedi. Sunucu aynı paylaşılan kuralları uyguluyor ve snapshot yuvaları yayınlıyor. | `alpha11-skill-online` |
| Gerçek kullanım reddi (mana, bekleme, silah, kalkan) | Sessizdi: basış hiçbir şey yapmıyor ve neden söylenmiyordu. | Birim testi `techniqueBlock` |

## Düzeltme

1. **Yetenek çubuğu.** Savaş tuşlarının yanında her zaman görünen çubuk: Teknik (G), Z, X ve Irk (B). Butonlar gerçek ikon, tuş harfi ve yetenek adıyla gösteriliyor (aria-label/title). Dokunmatik ve masaüstünde görünür. HUD düzenleyicisinde "Yetenek çubuğu" olarak taşınabilir, boyutu ve opaklığı ayarlanabilir, varsayılana dönebilir. Eski düzenler varsayılan konumu alır, tercih şeması 5 değişmedi. Çubuğun kendi "✦" katlama düğmesi hiçbir durumda kaybolmaz. Varsayılan açık ve kullanım sonrası kapanmaz. Dokunuş, G/Z/X/B tuşlarıyla aynı simülasyon nabzını kullanır.
2. **Durum ve gerekçe.** Buton üstünde kalan bekleme ("3 sn"), eksik mana veya stamina yazar, kullanılamazken soluklaşır. Reddedilen basış (yerel) ortak kuraldan gerçek nedeni bildirir: kalkan gerekir, silah uymuyor, blok/parry sonrası açılır, yuvada yetenek yok, bekleme, kaynak (`shared/combat/technique-reason.ts`). Çevrimiçi kararı sunucu verir.
3. **Otomatik atama.** Öğrenilen sınıf aktifi ilk boş uyumlu Z/X yuvasına girer, önce katalog yuvası. Mevcut seçim asla ezilmez. İki yuva doluysa yetenek atanmamış kalır ve oyuncuya "Değiştir" ile seçmesi söylenir. Kök aktif G'ye özeldir ve Z/X'e kopyalanmaz. Eski kayıtta (hiç bağlama yapılmamış) boş türetilmiş yuva öğrenilmiş uyumlu aktifle dolar, açık seçim (boşaltılmış yuva) korunur. Öğrenme ve bağlama tek kayıt işleminde yapılır, SP bir kez düşer. Abyss koşulu aynı.
4. **Öğretmen ekranı (yerel ve çevrimiçi).** Her satır "Pasif · otomatik çalışır, buton gerekmez" veya "Aktif · G / Teknik düğmesi", "Aktif · Z yuvasında", "Aktif · atanmadı" der. Öğrenme sonrası mesaj nasıl kullanılacağını söyler. Dolu yuvayı değiştirmek "Değiştirmeyi onayla" ile ikinci dokunuş ister ve hangi yeteneğin çıkacağını gösterir.

## Doğrulama (düzeltmeden sonra)

- `node tests/alpha11-skill-hud.mjs`, production build, 844×390 dokunmatik: 20/20 geçti ([sonuç](screenshots-alpha11/skill-hud/result.json), [video](screenshots-alpha11/skill-hud/skill-hud.webm)). Pasif ve aktif öğrenme mesajları doğru. SP 12 → 5 (1+1+1+2+2), her öğrenmede bir kez düştü. Öğretmen satırları: Bedensel Emek pasif, Güçlü Savuruş G, Kalkan Darbesi Z, Karşı Saldırı X. Dungeon'da G/Z/X/B ve katlama düğmesi görünür ve `elementFromPoint` ile dokunulabilir. Z'ye gerçek dokunuş Kalkan Darbesi'ni başlattı, butonda bekleme süresi göründü, palet açık kaldı. Klavye G Güçlü Savuruş'u başlattı. 740×360, 915×412 ve 1280×720'de bütün butonlar görünür.
- `node tests/alpha11-skill-online.mjs`: gerçek SQLite worker ile öğrenme, aynı istek kimliğiyle tekrar (SP bir kez), sınıf aktiflerinin yuvaları, oda snapshot'ında yuvalar, sunucuda G girişiyle gerçek kullanım ve bekleme süresinin ikinci basışla sıfırlanmaması ([sonuç](alpha11-skill-online.json)).
- Birim testleri `tests/alpha11-skills.test.ts`: ilk kök yeteneği pasif, kök aktif G'de, otomatik atama ve dolu yuvada ezmeme, eski kayıt, duplicate yok, kullanım reddi gerekçesi.
- `node tests/alpha9-touch-browser.mjs` (hibrit joystick, üç eşzamanlı pointer, HUD düzenleyicisi) yeni çubukla geçti. Palet girdiyi kaçırmıyor.
- Görüntüler: önce [HUD](screenshots-alpha11/skill-hud-before/03-dungeon-hud.png), sonra [HUD](screenshots-alpha11/skill-hud/03-dungeon-hud.png), [kullanım sonrası](screenshots-alpha11/skill-hud/04-after-cast.png), [740×360](screenshots-alpha11/skill-hud/05-740x360.png), [öğretmen](screenshots-alpha11/skill-hud/02-teacher-after.png).

## Açık

- 141 + 6 yeteneğin tamamı için uçtan uca dokunuş testi yapılmadı. Testte kök aktif, iki temel sınıf aktifi ve ırk butonu var. Diğerleri aynı yuva ve kullanım yolunu kullanıyor.
- İki tarayıcılı host/guest çevrimiçi öğrenim ekranı ve videosu yok (yerel akışın önce/sonra videosu var). Çevrimiçi yol sunucu testiyle doğrulandı.
- Z ve X için bazı aktifler aynı genel ikonu kullanıyor. Yeteneğe özgü ikonlar §13 kapsamında açık.
- Fiziksel telefonda doğrulama kullanıcı sahasına kaldı.
