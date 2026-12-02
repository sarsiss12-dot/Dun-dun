# Alpha.10 · Solo, ikili, üçlü ve dörtlü zorluk ölçeği

**Bu sayılar bot ölçümüdür, insan başarı oranı değildir.** Öneri hedefleri saha testiyle doğrulanmalıdır.

## Gerçek koddan doğrulanan Alpha.9 kuralı

`server/sessions/room.ts` sefer başında yalnız boss canını `1 + (üye − 1) × 0,16` ile çarpıyordu. Normal düşmanların canı, hasarı, sayısı, saldırı sırası ve boss hasarı parti boyutundan bağımsızdı. Yerel solo sefer (istemci simülasyonu) hiç ölçek uygulamıyordu.

## Alpha.10 profili

Ayarlar `shared/combat/tuning.ts` içinde iki profil olarak durur. `alpha9` eski kuralı birebir üretir (birim testi). `alpha10` varsayılandır. Üretim kodu profili değiştirmez. `setBalanceProfile` yalnız test ve deney koşucusu içindir. Geri dönmek için `DEFAULT_BALANCE` değerini `alpha9` yapmak yeterlidir.

| Parti | Normal düşman can / hasar | Boss can / hasar | Takviye (yakın dövüşçü) | Boss zırhı |
| ---: | --- | --- | --- | --- |
| 1 | 1 / 1 → **0,86 / 0,86** | 1 / 1 → **0,80 / 0,84** | yok | yok |
| 2 | 1 / 1 → **1,04 / 0,95** | 1,16 / 1 → **1,15 / 0,94** | yok | var |
| 3 | 1 / 1 → **1,28 / 1,02** | 1,32 / 1 → **1,55 / 1,02** | savaş/elit odalarının 2/3'üne +1 | var |
| 4 | 1 / 1 → **1,50 / 1,14** | 1,48 / 1 → **2,05 / 1,12** | her savaş/elit odasına +1 | var |

Rol ayarı: warlock hasarı ×0,88 (her parti boyutunda oyuncu hasarının %30–55'i warlock'tan geliyordu). Çürümenin Efendisi canı ×0,90, hasarı ×0,92 (solo'da en çok karakter öldüren boss).

Tek katsayıya bağlanmadı: can, hasar, düşman sayısı ve boss zırhı ayrı eğrilerdir.

**Takviye:** Odanın ilk düşmanıyla aynı türde, ama okçu/büyücü/warlock ve elit (brute/knight) yerine yakın dövüşçü iskelet. Oda merkezinde belirlenimci konum (`x − 1,2`, `z + 0,4`). Dungeon grafiği, oda yerleşimi ve checksum değişmez. Jeneratör 6 aynı kalır. İlk denemede menzilli takviyeler dörtlüde sefer başına 3,5 ölüm üretti ve geri alındı.

**Boss zırhı:** Alpha.9'da her isabet boss'un hazırlığını `hit` ile kesiyordu. Kalabalık parti boss'u sürekli sendeletip eritebiliyordu. Partide (2+) boss başladığı vuruşu bir sendelemeyle bırakmaz. Duruş kırıldığında yine sendeler. Solo'da zırh denendi, Başrahip öldürme oranını 6/7'den 3/10'a düşürdüğü için solo'dan çıkarıldı.

## Ölçeğin kilitlendiği an ve istismar kontrolü

- Ölçek `Room.start()` içinde, o an odadaki üye sayısıyla bir kez uygulanır. Değerler aktörlerin kendisinde (`maxHp`, `damageScale`, `steady`) taşındığı için checkpoint, yeniden bağlanma ve sunucu yeniden başlatması ölçeği korur.
- Sefer sürerken odaya katılım sunucuda reddedilir (`stage === 'playing'`). Geç katılım ölçeği değiştiremez.
- Kopma veya ölüm sayımı değiştirmez. Çağrılan yoldaşlar (`summon`) oyuncu sayılmaz ve ölçeklenmez.
- Yerel solo sefer aynı tek kişilik ölçeği alır.
- Geri yükleme: takviyeler (`bone-r*`) checkpoint'ten aynı sırayla yeniden oluşturulur. Takviyesiz eski journal değişmeden açılır (birim testi).
- Oda değişiminde can sıfırlama yok, ödül kuralı değişmedi.

## Sonuçlar

Referans seed'ler 23, 91, 134. Bağımsız doğrulama seed'leri 7, 58, 211. Sefer başına 240 sn sınır, zincir başına 12 deneme, derinlik 10'da durur. Solo'da her seed'de üç kök ayrı zincir.

| Kol | Grup | Deneme | Başarı | Yenilgi | Zaman aşımı | Başarı | Ölüm/sefer | Boss sn | En derin |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| C yeni bot, eski oyun | 1 | 108 | 31 | 77 | 0 | 29% | 0,71 | 18,5 | 8 |
| | 2 | 20 | 14 | 4 | 2 | 78% | 0,78 | 13,2 | 10 |
| | 3 | 30 | 30 | 0 | 0 | 100% | 0 | 11,3 | 10 |
| | 4 | 23 | 22 | 0 | 1 | 100% | 0,09 | 10,8 | 10 |
| D yeni bot, yeni oyun | 1 | 88 | 28 | 58 | 2 | 33% | 0,67 | 10,8 | 10 |
| | 2 | 34 | 19 | 14 | 1 | 58% | 1,18 | 16,7 | 10 |
| | 3 | 29 | 20 | 8 | 1 | 71% | 1,50 | 14,7 | 9 |
| | 4 | 29 | 26 | 2 | 1 | 93% | 1,71 | 15,4 | 10 |
| E doğrulama, eski oyun | 1 | 78 | 25 | 49 | 4 | 34% | 0,66 | 12,9 | 8 |
| | 2 | 27 | 21 | 5 | 1 | 81% | 0,62 | 15,5 | 10 |
| | 3 | 31 | 30 | 1 | 0 | 97% | 0,13 | 11,4 | 10 |
| | 4 | 30 | 30 | 0 | 0 | 100% | 0,03 | 8,3 | 10 |
| F doğrulama, yeni oyun | 1 | 89 | 28 | 58 | 3 | 33% | 0,67 | 10,3 | 10 |
| | 2 | 16 | 12 | 2 | 2 | 86% | 0,36 | 14,5 | 10 |
| | 3 | 27 | 19 | 7 | 1 | 73% | 2,65 | 15,3 | 10 |
| | 4 | 12 | 8 | 1 | 3 | 89% | 1,67 | 13,9 | 4 |

Beceri profilleri, yeni oyun, referans seed'ler:

| Politika | Solo | İkili | Üçlü | Dörtlü |
| --- | ---: | ---: | ---: | ---: |
| Acemi | 7% | 36% | 28% | 17% |
| Savunmacı | 23% | 23% | 64% | 63% |
| Tecrübeli | 33% | 58% | 71% | 93% |

Yorum:

- Eski oyunda 3–4 kişi otomatik farm'dı: iki seed setinde 112 denemede 112 başarı, sefer başına 0–0,13 ölüm. Yeni oyunda üçlü %71–73, dörtlü %89–93 başarı ve sefer başına 1,5–2,7 ölüm. Diriltme ve rol ihtiyacı geri geldi.
- Solo ortalaması değişmedi (%29–34 → %33). Solo sonucu parti ölçeğinden çok köke bağlı (aşağıda).
- Acemi dörtlü (%17) acemi ikiliden (%36) zor. Takviyeli dörtlü zayıf bir grubu cezalandırıyor. Tecrübeli dörtlü ise ikiliden kolay kalıyor. Kalabalık grubun koordinasyon avantajı korunuyor.

## Kökler arası adaletsizlik

| Solo, tecrübeli bot | Çiftçi | Serseri | Öğrenci |
| --- | ---: | ---: | ---: |
| Eski oyun, referans | 8/36 | 0/36 | 23/36 |
| Yeni oyun, referans | 8/36 | 0/25 | 20/25 |
| Yeni oyun, doğrulama | 7/26 | 0/34 | 21/26 |
| Hasar/sn (yeni oyun) | 6,6–7,8 | 3,8–5,2 | 7,7–7,9 |
| Sefer başına alınan hasar | 132–146 | 165–183 | 79–101 |

Serseri için hançer 15 → 18 hasar ve 0,99 → 1,22 menzil (ağır 24 → 30, 1,14 → 1,36) uygulandı. Bot ölçümünde Serseri hâlâ solo sefer bitiremiyor. **Bu açık bir sorun.** Olası yönler: başlangıçta ucuz menzilli silah, Kirli Numara'nın açılış penceresi, dodge sonrası ilk vuruş. İnsan oyuncunun hançerle dodge-cezalandırma oyunu botun ölçemeyeceği bir beceri olabilir. Karar saha testiyle verilmeli. Öğrenci menzilli Arkan Kıvılcım ile en güçlü solo kök. Şifacı/okültist solo oynanabilir görünüyor.

## Kalan saha doğrulaması

1. Aynı seed ile solo Çiftçi/Serseri/Öğrenci ilk derinlik: kaç denemede geçiliyor?
2. Üç ve dört kişide takviyeli odalar ve boss zırhı: okunur mu, haksız mı?
3. Dört kişide bir kişi koparsa kalan üç kişi için dörtlü ölçek ağır mı?
