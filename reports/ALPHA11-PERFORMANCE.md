# Alpha.11 · Performans

Bulut konteyneri, Node 22, Chromium SwiftShader (yazılım render). **Fiziksel Android, GPU ve termal ölçüm yok.** Aşağıdaki sayılar yalnız bu ortamda ve kendi içinde karşılaştırılabilir.

## Otoriter tick, gerçek rota

`tests/alpha10-route-perf.mjs` (`ABYSS_PROFILES=alpha10,alpha11`). Aynı seed 23/91/134, 1–4 taktik bot, 7.200 tick'e kadar. `Room.step()` duvar süresi, üç seed içinde en kötü değer. Bütçe 16,7 ms. Ham veri [route-perf.json](alpha11-raw/route-perf.json).

| Oyuncu | α10 aktör | α10 p95 / p99 ms | α11 aktör | α11 p95 / p99 ms |
| ---: | ---: | --- | ---: | --- |
| 1 | 11 | 0,179 / 0,431 | 9 | 0,172 / 0,370 |
| 2 | 12 | 0,269 / 0,479 | 12 | 0,335 / 0,526 |
| 3 | 15 | 0,463 / 0,714 | 15 | 0,576 / 0,704 |
| 4 | 19 | 0,620 / 0,826 | 19 | 0,571 / 0,807 |

AI saldırı slotları ve katkı penceresi ölçülebilir maliyet eklemedi. Bütçenin %5'inin altında. Aktör sayısındaki fark seferin hangi odada bittiğine bağlıdır. Derinlik 1'de ek düşman yoktur. Bu ölçüm Alpha.10 raporundaki p99 0,654 ms (en çok 21 aktör) ile eşleştirilmedi; farklı koşu, farklı bot sürümü.

## Sunucu senaryoları

`npm run test:server-performance` son kodda çalıştırıldı ([sonuç](alpha11-regression/alpha11-server-performance.json)). En ağır örnek 40 düşmanlı dungeon: p95 tick 1,47–1,77 ms (1–4 oyuncu), p95 paket 3,8–4,1 KB. Laboratuvarda 40 düşman p95 0,23–0,29 ms. 80 aktörlü senaryo bu araçta yok, ayrıca koşulmadı.

## İstemci

- Yetenek çubuğu yeni bir HUD öğesi. Mevcut DOM'u kullanır. Her karede yalnız etiket metni değişince yazılır (`showSkillReadiness`). Gizli öğe render edilmez.
- Dört grafik profili TPS/FPS, 80 ceset, uzun ses/bellek soak'u ve kare süresi p50/p95/p99 bu fazda yeniden ölçülmedi. Alpha.9 SwiftShader değerleri ([ALPHA9-PERFORMANCE](ALPHA9-PERFORMANCE.md)) fiziksel FPS değildir.
- Hedefler (düşük 50–60, orta 45–60, yüksek 35–50, Ultra 30–45 FPS) yalnız hedeftir. Fiziksel cihazda doğrulanmadı.
