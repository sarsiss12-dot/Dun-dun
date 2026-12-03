# Alpha.11 · Grup altını ve XP: katkı penceresi deneyi

**Varsayılan değişmedi.** Üretimde altın hâlâ ilk alanındır (Alpha.10'daki görünür paylaşım bildirimiyle birlikte). Kill XP son vuruşa veya çağrılan yoldaşın sahibine gider. Eşya sahipliği, %100/%50 altın kuralı, ölümde XP/SP korunması ve tekil boss/scored ödülü aynıdır. Aşağıdaki kurallar yalnız deney bayrağıdır (`ABYSS_GOLD_RULE`, `ABYSS_XP_RULE`, `shared/combat/tuning.ts`). Kullanıcı onayından sonra küçük bir yapılandırma değişikliğiyle açılabilir. Oyunculara etkinmiş gibi gösterilmez.

## Kural

- **Katkı penceresi:** son 20 sn (1.200 tick). Katkı sayılanlar: düşmana gerçek hasar (çağrılan yoldaşınki sahibine yazılır), başka oyuncuya etkili şifa (yalnız artan can, kendine şifa ve tam canda şifa sayılmaz), başkasına koruma, düşman vuruşunu blok/parry, düşmana durum etkisi (debuff/CC), diriltme. Yakınlık, yürümek veya boşa tuşa basmak sayılmaz.
- **Altın (B):** yerdeki altını alan oyuncu ve penceredeki katkıcılar eşit pay alır. Tam sayı bölünür, kalan alan oyuncuya gider. Toplam korunur, kişi sayısıyla çarpılmaz.
- **XP (C):** bir öldürmenin XP'si öldüren ve penceredeki katkıcılar arasında aynı şekilde bölünür. Temizleme XP'si zaten herkese verilir.
- Pencere checkpoint'e yazılır ve geri yüklemede korunur. Ölen veya kısa kopan ama katkı vermiş oyuncu pencere içinde pay alır. Solo oyun etkilenmez. Çift öldürme/ödül `scored` ile engellenir.

## Sonuçlar

Yeni oyun (`alpha11`), tecrübeli bot, referans seed 23/91/134, 2–4 kişi. AFK kolunda son üye partiyi takip eder ama savaşmaz, şifa yapmaz, diriltmez, hiçbir şey almaz. Ham veri: [alpha11-raw](alpha11-raw/) `v-…`–`z2-…`, özet [rewards-summary.json](alpha11-raw/rewards-summary.json).

| Kural (altın/XP) | Grup | Altın p10/medyan/p90 | Sıfır altın | XP p10/medyan/p90 | AFK altın / XP payı |
| --- | ---: | --- | ---: | --- | --- |
| A ilk alan / son vuruş | 2 | 16 / 69 / 149 | 6% | 172 / 485 / 924 | – |
| | 3 | 7 / 59 / 111 | 8% | 140 / 437 / 727 | – |
| | 4 | 4 / 33 / 87 | 10% | 90 / 321 / 629 | – |
| B katkı altın | 2 | 39 / 73 / 116 | 0% | 172 / 460 / 924 | – |
| | 3 | 39 / 57 / 72 | 0% | 166 / 410 / 709 | – |
| | 4 | 36 / 47 / 66 | 0% | 164 / 382 / 668 | – |
| C katkı XP | 2 | 16 / 63 / 120 | 7% | 207 / 452 / 633 | – |
| | 3 | 0 / 55 / 111 | 12% | 351 / 442 / 562 | – |
| | 4 | 0 / 45 / 93 | 21% | 196 / 347 / 439 | – |
| D ikisi | 2 | 53 / 77 / 107 | 0% | 327 / 544 / 735 | – |
| | 3 | 39 / 57 / 75 | 0% | 336 / 429 / 662 | – |
| | 4 | 35 / 51 / 76 | 0% | 260 / 400 / 553 | – |
| A + AFK üye | 2 / 3 / 4 | – | – | – | 0% / 0–1% |
| D + AFK üye | 2 / 3 / 4 | – | – | – | 0% / 0–1% |

Öğrenci (şifacı/arka hat) medyan altını 4 kişide A'da 26, B/D'de 47–55 oldu. Alpha.10'da yakın-bölüşüm kuralı AFK takipçisine %21–46 pay veriyordu. Katkı penceresi bunu %0–1'e indirdi. Sefer başı toplam altın kollar arasında aynı aralıkta kaldı (149–208). Farklı sefer sayıları ve başarı oranları dışında kaynak çoğalmadı.

AFK kolunda başarı çok düşük (2 kişide 1/36). Parti ölçeği sefer başında kilitlendiği için oynamayan üye takımı zayıflatıyor. Bu kopma/AFK durumunda ölçeğin düşürülmediğinin bilinen bedeli.

## Karar için

| Seçenek | Sıfır altın (3–4 kişi) | AFK payı | Not |
| --- | --- | --- | --- |
| A (şimdiki) | %8–10 | %0 | Görünür paylaşım bildirimi var, kural basit |
| B katkı altın | %0 | %0 | Önerilen ilk adım |
| C katkı XP | XP p10 yükselir, altın aynı | %0–1 | Kill steal'i giderir |
| D ikisi | %0 ve XP p10 en yüksek | %0–1 | En adil, en çok kural |

Öneri: B veya D. Açma kararı kullanıcıdadır. Gerçek iki cihazlı oyunda şifacı/tank algısı ve "neden bu kadar aldım" açıklaması (UI) sahada değerlendirilmeli. Deney kuralları için oyun içi açıklama henüz yok.

Testler: `tests/alpha11-party.test.ts` (tam sayı bölüşüm ve toplamın korunması, katkıcı/AFK ayrımı, pencere süresi ve checkpoint'te korunma).
