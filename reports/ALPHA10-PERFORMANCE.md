# Alpha.10 · Performans

Bu fazdaki değişiklikler otoriter simülasyonu etkiler (parti takviyeleri, boss zırhı, yeni aktör alanları). Render yolu değişmedi; istemci yalnız eğitim kartı metni ve ganimet bildirimleri aldı. Grafik profilleri savaş/fizik parametrelerine erişmez.

## Gerçek rotada otoriter tick maliyeti

`node tests/alpha10-route-perf.mjs`: aynı üç seed, 1–4 tecrübeli bot, gerçek oluşturulmuş rota, en çok 7.200 tick (2 dk), `Room.step()` duvar süresi. Bütçe 60 Hz'de 16,7 ms. Node 22, bulut konteyneri (4 vCPU), fiziksel sunucu değil.

| Profil | Oyuncu | Aktör (en çok) | p95 ms (en kötü seed) | p99 ms |
| --- | ---: | ---: | ---: | ---: |
| alpha9 | 1 | 11 | 0,228 | 0,813 |
| alpha9 | 2 | 11 | 0,200 | 0,374 |
| alpha9 | 3 | 11 | 0,315 | 0,441 |
| alpha9 | 4 | 12 | 0,318 | 0,472 |
| alpha10 | 1 | 11 | 0,135 | 0,224 |
| alpha10 | 2 | 10 | 0,231 | 0,334 |
| alpha10 | 3 | 15 | 0,322 | 0,451 |
| alpha10 | 4 | 21 | 0,470 | 0,654 |

Dört kişilik takviyeli rota en kötü p99 0,65 ms ile bütçenin %4'ünün altında. Ham veri: [route-perf.json](alpha10-raw/route-perf.json).

## Sentetik sunucu ölçümü

`npm run test:server-performance` (Alpha.6'dan beri aynı senaryo, 1.200 tick, 1/2/4 oyuncu, 5–40 iskelet): dungeon'da 4 oyuncu + 40 aktör p95 1,81 ms, delta ortalaması 1,9 KB. Çıktı `reports/alpha6-server-performance.json`.

## Bot matrisinin maliyeti

14 kollu matris 4 paralel süreçte yaklaşık 15 dakika sürdü (en uzun kol 221 sn). Tam ilerleme zinciri (6 zincir × 150 deneme) 470 sefer.

## Ölçülmeyenler

- Android fiziksel cihaz, gerçek GPU, termal ve 60 dakikalık heap/GPU/ses soak ölçülmedi. Alpha.9 SwiftShader istemci ölçümleri ([ALPHA9-PERFORMANCE](ALPHA9-PERFORMANCE.md)) bu fazın istemci değişikliği küçük olduğu için tekrarlanmadı.
- Fiziksel hedefler (düşük 50–60, orta 45–60, yüksek 35–50, Ultra 30–45 FPS) hedef olarak kalır.
