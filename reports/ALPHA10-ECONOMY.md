# Alpha.10 · Altın geliri, ganimet adaleti, çanta ve sarf

Onaylı kurallar değişmedi: ilk alan ganimetin sahibi olur, başarıda yeni altının %100'ü, başarısızlıkta %50'si (aşağı yuvarlama) korunur, harcanan sarf iade edilmez, yerdeki ganimet sefer sonunda kaybolur. Matristeki her terminal denemede kalan altın bu kuralla doğrulandı ve aynı sonucun ikinci yazımı reddedildi.

## Altının kaynağı ve harcaması

Her toplama olayı kaynağıyla (düşman, sandık, diğer) izlendi. Kaynak payı bütün kollarda benzer: düşman %77–92, sandık %8–22, kırılan nesne ve takviyeler %0–8. Sefer başı toplam altın medyanı (yeni oyun, tecrübeli bot): solo 74, ikili 105, üçlü 153, dörtlü 187. Takviyeler 3–4 kişide toplamı Alpha.9'a göre artırdı (127 → 153–187), kişi başı pay ise solo'nun altında kaldı.

Hazırlıkta sefer başına ortalama harcama (yeni oyun): sarf 22 g, tamir 2,9 g. Kullanılmayan ekipman satışı sefer başına 25 g getirdi. Satış kalan altınla aynı büyüklükte bir gelir kaynağı.

## Neden bazı üyeler sıfır altın alıyor

İlk alan kuralında 3–4 kişide oyuncuların %14–27'si seferi sıfır altınla bitirdi. Kök başına medyan gelir en düşük Öğrenci'de (3–4 kişide 20–23 g, diğerleri 36–60 g). Şifacı/arka hat rolü ganimete en geç varan rol. Bot erişimi kontrol edildi: her bot görünür altına aynı kurallarla gidebiliyor. Fark konumdan ve roldan kaynaklanıyor.

## Deney: aynı derinlik, aynı seed, yeni oyun, tecrübeli bot

| Kural | Grup | Kişi başı p10 / medyan / p90 | Sıfır gelir | Sefer başı toplam | AFK üyenin payı |
| --- | ---: | --- | ---: | ---: | ---: |
| İlk alan (varsayılan) | 2 | 15 / 45 / 100 | 6% | 105 | – |
| | 3 | 0 / 48 / 101 | 18% | 153 | – |
| | 4 | 0 / 41 / 92 | 14% | 188 | – |
| Parti bölüşümü | 2 | 53 / 64 / 87 | 0% | 127 | – |
| | 3 | 37 / 54 / 65 | 0% | 162 | – |
| | 4 | 32 / 44 / 58 | 0% | 191 | – |
| Yakındakilere bölüşüm (14 m) | 3 | 38 / 54 / 71 | 0% | 165 | – |
| | 4 | 30 / 44 / 59 | 0% | 187 | – |
| İlk alan + paylaşım görgüsü* | 2 | 27 / 60 / 100 | 0% | 125 | – |
| | 3 | 35 / 46 / 79 | 0% | 152 | – |
| | 4 | 24 / 42 / 83 | 0% | 196 | – |
| İlk alan, bir üye AFK | 2 / 3 / 4 | – | 50% / 36% / 29% | 74 / 109 / 142 | 0% |
| Parti bölüşümü, bir üye AFK | 2 / 3 / 4 | – | 0% | 74 / 113 / 153 | 46% / 30% / 21% |
| Yakındakilere bölüşüm, bir üye AFK | 2 / 3 / 4 | – | 0% | 74 / 111 / 154 | 43% / 29% / 21% |

\* Paylaşım görgüsü kural değiştirmez. Bot, takım arkadaşının seferdeki altınını görünce en az altını olana yerdeki altını bırakır.

AFK üye bu deneyde partiyi takip eder ama savaşmaz, diriltmez, almaz. Otomatik bölüşüm toplamı artırmadan sıfır geliri yok ediyor, ama AFK üye adil payın neredeyse tamamını alıyor. 14 m yakınlık şartı bunu engellemiyor, çünkü takip eden AFK zaten yakında. Tekrarlanan sefer, ölüm, yeniden bağlanma ve çağırma istismarı için her deneyde toplam altın aynı kaldı ve çift sonuç yazımı reddedildi.

## Uygulanan, kurala dokunmayan iyileştirme

Çevrimiçi partide bir üye altın aldığında diğerleri "Ad · +N altın" görür. Altını alan oyuncu kendi sefer toplamını ve henüz altın almamış takım arkadaşlarını görür ("+12 altın · Seferde 40 · Henüz altın almayan: Ece"). Paylaşım görgüsü deneyi bu bilginin sıfır geliri tek başına kaldırabileceğini gösteriyor. İnsan oyuncunun bunu kullanıp kullanmadığı saha sorusudur.

## Onay bekleyen politika seçenekleri

| Seçenek | Artı | Eksi |
| --- | --- | --- |
| A. İlk alan + görünür paylaşım (şimdiki) | Onaylı kural, toplam değişmez, AFK pay alamaz | Sıfır gelir oyuncu davranışına bağlı |
| B. Katkı penceresi ile bölüşüm (son 20 sn'de hasar, şifa veya diriltme yapan üyeler) | AFK'yı dışlar, sıfır geliri kaldırır | Yeni ağ/sim kuralı, ölçülmedi |
| C. Parti/yakın bölüşüm | En basit, sıfır gelir %0 | AFK %21–46 pay alır |
| D. Kişisel düşüş | Yarış yok | Toplamı parti boyutuyla çarpar, ekonomiyi şişirir |

Öneri: A'yı koru, B'yi ayrı bayrakla prototiple ve ölç. Yeni kalıcı politika kullanıcı onayı gerektirir. Deney anahtarları (`ABYSS_GOLD_RULE`) üretimde kapalıdır.

## Çanta

| Çanta | Kapasite | Alpha.9 | Alpha.10 |
| --- | ---: | ---: | ---: |
| Yıpranmış | 6 | 0 | 0 |
| Gezgin | 10 | 400 | **320** |
| Maceracı | 14 | 1.200 | 1.200 |
| Sefer | 18 | 3.000 | 3.000 |
| Uçurum | 24 | 7.500 | 7.500 |
| Boyutsal | 30 | 15.000 | 15.000 |

Ölçüm (tecrübeli bot, sarf ve tamir harcamaları dahil): ilk çantayı alan zincirler medyan 7. denemede, öncesinde medyan 3–4 başarıyla aldı. 36 zincirin 22–23'ü 12 denemede hiç alamadı, çoğu grup üyesi. Uzun solo zincirlerde (150 deneme) ilk çanta medyan 6. denemede alındı ve Öğrenci 30 yuvaya ulaştı. Tasarım hedefi "birkaç başarılı rotadan sonra ilk yükseltme" için 400 → 320 küçük ayar yapıldı. İleri çantalar değişmedi. Fiyat `tuning.ts` içindeki `prices` alanında. `alpha9` profili 400'ü geri getirir.

## Sarf, mühimmat, tamir

Gerçek sınırlar koddan doğrulandı: sefere sarf 3, İnsan 4 birim. Ok 25, arbalet oku 20 yığın ve ayrı sayılır. Sınır yığınla delinmez (sefer başlatma reddi). Kuşanılan eşya çanta yuvası kullanmaz. Can iksiri 30 g / 34 can / 49 tick, sargı 12 g / 18 can / 75 tick. Darbe ile kesilen kullanımda sarf geri gelmez. Yeni karakter 0 altın ve 0 sarfla başlar. Bu kalıcı softlock değil: ölümde altının yarısı korunur, satış ve sandık geliri var, tamir maliyeti aşınma/6 g (sefer başına ortalama 2,9 g). Tamirsiz kalan silahla bloke olan örnek görülmedi.

## Nadirlik

Yeni oyun matrisinde çantaya giren ekipman: sıradan 199, nadir olmayan 205, nadir 47, epik 8, efsanevi 2. Uzun ilerleme zincirlerinde derinlik 10 sonrası efsanevi oranı arttı (55/2.371). Boss düşüşünün nadirlik garantisi yok ve arayüz bunu garanti olarak göstermiyor. Fiyat veya ganimet tablosu değiştirilmedi.

Ham veri: [alpha10-raw](alpha10-raw/) (`d-…`, `i-…`–`n-…`, `p-long-progression`).
