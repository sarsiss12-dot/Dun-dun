# Alpha.12 · Dungeon mimarisi ve çevre (WORLD-007)

Durum: **küçük görsel dilim tamamlandı. Kat, merdiven, düşme ve yeni tehlikeler açık.**

## Yapılan: biyoma özgü koridor motifleri (yalnız render)
`client/rendering/dungeon-view.ts` `corridorMotif()` ve `timberFrame()`. Koridor indeksi kombinasyonu değiştirir: konum, yan ve varyant.

| Biyom | Motif |
|---|---|
| Kül Mahzeni | Duvara yaslı alçak lahit, kapak, kafatası. Kemerin üstünde çatlak kilit taşı. |
| Çürümüş Mezarlık | Tavan kenarından iki duvara sarkan kök kavisleri, zeminde çürüme lekesi. |
| Ritüel Tapınağı | Zemine gömülü (yüksekliksiz) altın mühür halkası, üç rün şeridi, iki ayakta rün taşı. |
| Donmuş Geçitler | Kemerin alt kavisini izleyen sarkıtlar, bir duvar boyunca buz tabakası. |
| Terk Edilmiş Maden | Taş kemer yerine eğik dikmeler, payandalar ve kirişten oluşan ahşap tahkimat. Cevher arabası kalıntısı. |
| Kızıl Uçurum | Ayak diplerinde duvardan eğilen kızıl kristal kümeleri. |

- Parçalar duvara yaslı, zeminde düz ya da baş yüksekliğinin üstünde. Çarpışma, navigasyon, LOS, kamera hacmi ve mermi yolları değişmez.
- Dungeon graph'ı ve jeneratör sürümü değişmedi (v6), checksum'lar aynı. Eski v3/4/5/6 kayıtları etkilenmez.
- Kanıt: `node tests/alpha12-biome-corridors.mjs`. Altı üretim biyomu, seed 31, iki kat; her biyomda checksum jeneratörle eşit, sayfa hatası yok. Ekranlar `screenshots-alpha12/dungeon/corridor-*.png`, SwiftShader (fiziksel GPU değil).
- Not: Donmuş Geçitler yakalamasında kamera kemerin içinde kaldığı için sarkıtlar karede görünmüyor. Motif kodda var, ekran kanıtı zayıf.

## Açık (WORLD-002, WORLD-004, WORLD-006)
- Oda ölçeğinde yeni mimari: lahit salonu, sunak odası, maden şaftı. Derin rota kademesine göre farklı oda kombinasyonu.
- 2+ fiziksel kat bağlantısı, ikinci merdiven, güvenli geri dönüş, mini haritada kat.
- Telegraph'lı yeni tehlikeler: buz kayması, maden çökmesi, lanet. Irksal sezgi ve etkisiz kılma. Kızıl Uçurum düşme ve kurtarma.
- 8000 seed doğrulaması yeniden çalıştırılmadı, çünkü graph değişmedi.
- Altı biyom videosu yok.
