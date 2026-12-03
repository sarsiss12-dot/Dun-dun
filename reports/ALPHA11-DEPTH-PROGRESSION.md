# Alpha.11 · Derinlik eğrisi ve uzun ilerleme

**Bot ölçümüdür, insan başarı oranı değildir.** Rakamlar tasarım adayıdır.

## Denetim

Alpha.10'da derinlik yalnız rota zorluğu üzerinden tuzak hasarını değiştiriyordu. Düşman canı, hasarı, sayısı, XP'si ve altını derinlikten bağımsızdı. Seviye 51 Öğrenci 150 seferde 145 başarıyla derinlik 145'e indi. Kodda derinlikle bağlantılı tek ödül, ganimet nadirliğinin `rollQuality` içinde derinliği kullanmasıydı.

## Uygulama

Yeni varsayılan profil `alpha11` = `alpha10` + derinlik eğrisi (`shared/combat/tuning.ts`, `depthScale`). Derinlik 1 birebir Alpha.10'dur (birim testi). Eğri sefer başında, parti ölçeğinin ardından bir kez uygulanır: sunucu odası `Room.start`, yerel solo `reset()`. Değerler aktörlerde (`maxHp`, `damageScale`, `rewardScale`, `tempo`, boss `postureLimit`) ve simülasyonun `hazardScale` alanında taşınır. Checkpoint ve geri yükleme eğriyi yeniden uygulamaz. Eski veya sığ bir journal, bu build'in eklediği ama kaydın hiç görmediği takviyeleri atarak birebir açılır (birim testi). Dungeon grafiği, jeneratör 6 ve checksum değişmez. `alpha9`/`alpha10` profilleri derinliği yok sayar.

Eğim derinlikle azalır (1–10, 10–30, 30–50, 50–100 bantları) ve derinlik 100'de durur. Taşma veya üstel büyüme yoktur. Oyuncu seviyesine göre otomatik eşitleme yapılmaz.

| Derinlik | Düşman canı | Düşman hasarı | Altın/XP ödülü | Tuzak | Saldırı aralığı | Elit odada ek düşman | Boss sendeleme eşiği |
| ---: | ---: | ---: | ---: | ---: | ---: | --- | ---: |
| 1 | ×1 | ×1 | ×1 | ×1 | ×1 | – | 55 |
| 5 | ×1,16 | ×1,08 | ×1,20 | ×1,12 | ×1 | – | 55 |
| 6 | ×1,20 | ×1,10 | ×1,25 | ×1,15 | ×1 | evet | 55 |
| 10 | ×1,36 | ×1,18 | ×1,45 | ×1,27 | ×1 | evet | 55 |
| 11 | ×1,38 | ×1,19 | ×1,47 | ×1,29 | ×0,94 | evet | 55 |
| 20 | ×1,58 | ×1,30 | ×1,65 | ×1,42 | ×0,94 | evet | 55 |
| 21 | ×1,60 | ×1,31 | ×1,67 | ×1,44 | ×0,90 | evet | 70 |
| 30 | ×1,80 | ×1,42 | ×1,85 | ×1,57 | ×0,90 | evet | 70 |
| 31 | ×1,81 | ×1,43 | ×1,86 | ×1,58 | ×0,86 | evet | 70 |
| 50 | ×2,04 | ×1,56 | ×2,05 | ×1,73 | ×0,86 | evet | 70 |
| 100+ | ×2,29 | ×1,71 | ×2,30 | ×1,93 | ×0,86 | evet | 70 |

Salt can süngeri olmaması için ayrı eğriler: can, hasar, ödül ve tuzak bağımsızdır. Kademe eşiklerinde davranış değişir: 6+ elit odada ek düşman, 11/21/31+ daha sık saldırı, 21+ boss'u duruş kırmaya daha dayanıklı. Ödül düşman altın düşüşüne ve öldürme XP'sine uygulanır. Sandık altını sabittir. Nadirlik mevcut derinlik kuralıyla gelir.

**Rota kartı:** Yerel kart ve çevrimiçi önizleme "Derinlik 15: düşman canı ×1,4, hasarı ×1,2, ödül ×1,5, elit odada ek düşman, daha sık saldırı" gibi dürüst bir satır gösterir. Değerler aşağı yuvarlanır, ödül asla abartılmaz.

## Ölçüm

Tecrübeli bot v3. Solo, seed 23 ve 91, üç kök, 150 sefer, derinlik sınırı 200. Ham veri: Alpha.10 [p-long-progression](alpha10-raw/p-long-progression.json), Alpha.11 [u-alpha11-deep-solo](alpha11-raw/u-alpha11-deep-solo.json).

| Zincir | Alpha.10: derinlik / seviye / L30 seferi | Alpha.11: derinlik / seviye / L30 seferi |
| --- | --- | --- |
| Öğrenci, seed 23 | 145 / 51 / 52 | 24 / 46 / 50 |
| Öğrenci, seed 91 | 1 / 5 / – (3 sefer, zaman aşımı) | 10 / 53 / 46 |
| Çiftçi, seed 23 | 16 / 42 / 74 | 5 / 39 / 85 |
| Çiftçi, seed 91 | 8 / 36 / 99 | 4 / 8 / – (5 sefer, zaman aşımı) |
| Serseri, seed 23 / 91 | 0 / 2–10 | 1 / 10–22 |

- Derinlik yeniden anlam taşıyor. Öğrenci derinlik 145 yerine 24'te, Çiftçi 5'te duvara çarptı. Derinlik 10'a ulaşım 11–16 seferde kaldı.
- Seviye 30'a doğal ulaşım üç zincirde 46/50/85. sefer (Alpha.10: 52/74/99). Derinlik ödül çarpanı XP'yi biraz hızlandırdı.
- **Bot sınırı:** Bot biriken altını ekipman, demirci yükseltmesi veya stat eğitimine harcamıyor. Duvardaki Öğrenci'nin 11.129 g'ı kullanılmadan kaldı. İnsan oyuncu bu altınla güçlenecektir. Eğrinin 20–30 bandı ekipmanla birlikte yeniden ölçülmeli. Çanta erişimi korunuyor (Öğrenci 24–30 yuva).
- Ödül çoğaltma, derinlik sıfırlama, eski kayıt ve taşma negatif testleri: `tests/alpha11-depth.test.ts`.

## Açık

Boss varyantları (yeni saldırı karışımı, faz davranışı) yazılmadı. Derinlik bu fazda yalnız sayı, tempo ve duruş ile etkiliyor. Derinlik 20/30/50 için ekipman satın alan bot veya ayrı fixture karşılaşma matrisi, derin kat oda kombinasyonları ve insan sahası açık.
