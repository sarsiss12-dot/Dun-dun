# Alpha.11 · Solo, grup ve Serseri

**Bot ölçümüdür, insan başarı oranı değildir.** Bütün kollar aynı bot sürümü (tecrübeli bot v3) ve aynı seed'lerle koşuldu. Bot değişikliği oyun değişikliğinden ayrı tutuldu. Ham veri [alpha11-raw](alpha11-raw/), önceki bot sürümüyle koşulan kollar [alpha11-raw/v1](alpha11-raw/v1/).

## Değişiklikler (`alpha11` profili)

1. Derinlik eğrisi ([derinlik raporu](ALPHA11-DEPTH-PROGRESSION.md)). Derinlik 1 Alpha.10 ile aynı.
2. **Serseri kimliği · Gölge Adımı:** Serseri kökü, dodge ile gerçek bir vuruşu atlattığında 50 tick'lik karşı saldırı penceresi açar (sonraki vuruş combo-3 karşı saldırı) ve pencere başına bir kez 10 stamina geri alır. Hasar şişirme veya şifa yok, yalnız gerçek atlatmada. Okçu/Haydut/Korucu dalları aynı kök kuralını alır, ek güç vermez.
3. **Çürümenin Efendisi:** faz 2 minyon kotası solo'da 1, partide 2.
4. **AI saldırı slotları** ([AI raporu](ALPHA11-AI.md)).

## Sonuçlar (terminal seferler, zaman aşımı hariç)

| Kol | Solo | İkili | Üçlü | Dörtlü | Ölüm/sefer 3 / 4 kişi |
| --- | ---: | ---: | ---: | ---: | --- |
| Alpha.10, referans seed | 28% (22/78) | 56% (20/36) | 91% (29/32) | 93% (26/28) | 1,84 / 1,82 |
| Alpha.11, AI slotları kapalı | 42% (38/90) | 64% (16/25) | 77% (20/26) | 84% (27/32) | 2,62 / 2,47 |
| Alpha.11, referans | 42% (38/90) | 64% (16/25) | 67% (16/24) | 77% (26/34) | 2,38 / 2,76 |
| Alpha.11, doğrulama seed 7/58/211 | 35% (31/89) | 65% (13/20) | 67% (12/18) | 75% (9/12) | 2,67 / 2,17 |
| Alpha.11, acemi bot | 16% (17/108) | 28% (10/36) | 19% (7/36) | 21% (6/29) | 2,75 / 3,79 |

- Solo %28 → %42 (aynı bot). Ana katkı Çürümenin Efendisi'nin solo minyon kotası: solo Efendi öldürme 3/17'den 11/12'ye çıktı.
- Grupta AI slotları üçlü ve dörtlüyü zorlaştırdı (%77/84 → %67/77). Dört kişinin koordinasyon avantajı duruyor (dörtlü en yüksek grup başarısı). Acemi dörtlü %21.

## Serseri

| Kol | Serseri solo | Çiftçi solo | Öğrenci solo |
| --- | ---: | ---: | ---: |
| Alpha.10 tecrübeli bot v1 (ref / doğrulama) | 0/25 · 0/34 | 8/36 · 7/26 | 20/25 · 21/26 |
| Alpha.10 tecrübeli bot v3 | 2/26 | 9/36 | 11/16 |
| Alpha.11 tecrübeli bot v3 (ref / doğrulama) | 3/26 · 3/36 | 9/28 · 16/36 | 26/36 · 12/17 |
| Alpha.11 acemi bot | **9/36** | 4/36 | 4/36 |

Saniyede verilen hasar (Alpha.11 ref): tecrübeli Serseri 2,9, acemi Serseri 7,2. Acemi bot savunmasız sürekli saldırırken en başarılı acemi kök Serseri oldu. Tecrübeli botun temkinli savunması (geri çekilme, bekleme) kısa menzilli hançerle hasar fırsatlarını kaçırıyordu.

Bot v3 düzeltmeleri, gerçek kurallarla:

- karşı saldırı penceresini hemen kullanır,
- düşman saldırı hazırlığının başında araya girer; muhafız hazırlık sırasında blok yapamaz, daha hızlı vuruş onun saldırısını keser,
- kısa silahla geri çekilmek yerine yerinde dodge eder.

Bunlar Serseri'yi 0'dan 2–3 başarıya çıkardı. Kalan zorluk: muhafız önden blok yapıyor ve anında dönüyor, kemik canavarı hızlı. Sonuç: Serseri'nin solo sorunu oyun ile bot politikasının birleşimi. İnsan oyuncunun hançer hızını, dodge cezasını ve Gölge Adımı'nı nasıl kullandığı saha sorusu. Bot verisi tek başına daha büyük bir güçlendirmeyi haklı çıkarmıyor.

## Kural ve kilitler

Parti, derinlik, rota ve profil sefer başında kilitlenir. Ölüm, kopma ve çağırma ölçeği değiştirmez. AFK üye partide kalırsa ölçek düşmez (ödül deneyinde 2 kişi + AFK: 1/36). Solo boss zırhı yok, parti zırhı ve duruş kırma korunur.
