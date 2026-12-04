# Alpha.12 · Boss derinlik varyantları

Durum: **tamamlandı (simülasyon + telegraph + birim)**. Video yok, gerçek oyuncu testi yok.

Derinlik 11/21/31 kademeleri (1/2/3) sefer başında `applyDepthScale` ile kilitlenir. Varyant `actor.variant` olarak checkpoint'e girer. Derinlik 1–10 ve `alpha11` profilinde varyant yoktur.

| Boss | Saldırı | Telegraph (commit anında `omen`) | Karşı oyun | Kademe 3 |
|---|---|---|---|---|
| Muhafız | **Mezar çatlağı**: 5,6 m çizgi, 40 hasar, LOS | Yer çizgisi, açı commit'te kilitli | Çizgiden çık, dodge i-frame, blok | ±0,45 yelpaze |
| Çürük Kral (Efendi) | **Çürüme gölü**: hedefin commit anındaki yerine havuz, 18 hasar + zehir | Daire işareti | İşaretten çık | Arkasına 2,6 m ikinci havuz |
| Başrahip | **Kara mühür**: 9 m ve LOS içindeki herkese zayıflık + yavaşlık | Boss çevresinde halka | Cast sırasında 30 hasar ile kır (stagger) | Daha erken yanıp söner |

- Özel saldırı sıklığı: kademe 1'de her 4. vuruş, kademe 2–3'te her 3. vuruş (ilk vuruş hariç). Özel saldırı süper zırhlıdır.
- Mühür kırılınca boss sendeler ve kimse lanetlenmez.
- Protokol 7 değişmedi. `omen` mevcut olay kanalından gider. İstemci telegraph instanced mesh'te 1,2 sn çizer, ses `omen` katmanını kullanır.

## Kanıt
- `tests/alpha12-bosses.test.ts` (6 test): kademe kilidi, derinlik 1'de yok, çizgi üstü/yanı/dodge, havuz kal/çık, kademe 3 ikinci havuz, mühür lanetler/yarı hasar yetmez/kırılır, checkpoint doğrulaması ve eski günlük.
- `node tests/alpha12-boss-log.mjs` → [boss-variants.json](alpha12-raw/boss-variants.json). Senaryolu tek oyuncu, boss HP ×30, 60 sn, tohum 3 ve 7. **Bot davranışıdır**:

| Boss | Derinlik | Özel | Tepkisiz isabet | Tepkili isabet | Kırılan mühür |
|---|---|---|---|---|---|
| Muhafız | 1 | 0 | – | – | – |
| Muhafız | 11 / 21 / 31 | 5–8 | tümü | 0 | – |
| Çürük Kral | 11 / 21 / 31 | 5–8 | 14–19 tick* | 2–5 tick* | – |
| Başrahip | 11 / 21 / 31 | 5–8 | 5–9 | 1–4 | 2–6 |

\* Havuz zehri tick başına sayıldığı için isabet sayısı özel saldırı sayısından büyük.

## Açık
- Boss özel modeli/silüeti ve video kaydı yok.
- Kademe 3 gerçek oyuncu zorluk ölçümü yok. Botlar doğal ilerlemede derinlik 11'e nadiren ulaşıyor ([ALPHA12-BALANCE.md](ALPHA12-BALANCE.md)).
