# Alpha.12 · Performans (PERF-001)

Durum: **sunucu ve simülasyon ölçüldü. Fiziksel cihaz GPU/FPS ölçümü yok.** Bütün ölçümler bulut konteynerinde (4 vCPU, Node 22) alındı. Tarayıcı render'ı SwiftShader'dır ve fiziksel FPS sayılmaz.

## Otoriter sunucu tick'i (`npm run test:server-performance`, son kod)
Ham veri: [server-performance.json](alpha12-raw/server-performance.json). Her örnek 1200 tick.

| Dünya | Oyuncu | Düşman | p95 tick ms | Paket p95 bayt |
|---|---|---|---|---|
| dungeon | 1 | 40 | 1,71 | 3 822 |
| dungeon | 2 | 40 | 1,60 | 3 883 |
| dungeon | 4 | 40 | 1,87 | 4 142 |
| dungeon | 4 | 20 | 0,78 | 2 127 |
| lab | 4 | 40 | 0,30 | 4 512 |

- Alpha.11 aynı testte 40 düşmanlı dungeon için p95 1,47–1,77 ms ölçmüştü. Alpha.12 1,60–1,87 ms ölçtü.
- Fark koşudan koşuya gürültü bandı içinde ya da hafif yukarıda. Olası kaynak tehdit tablosu ve arka hat ışınları.
- 60 Hz bütçesi 16,7 ms. 20 Hz snapshot ve protokol 7 değişmedi.

## AI ölçeklenmesi (simülasyon adımı, render yok)
`node tests/alpha12-ai-profile.mjs` ile `alpha11` ve `alpha12` profilleri aynı seed ve aynı girdiyle karşılaştırıldı. 10/20/40/80 aktörde p99 0,54 / 0,96 / 3,01 / 4,29 ms. Ayrıntı [AI raporunda](ALPHA12-AI.md). Saldırı slotlarının O(n²) maliyeti 80 aktörde ölçülebilir bir fark yaratmıyor.

## İstemci
- Boss telegraph: mevcut instanced mesh. Sayısı 14'e çıktı, yeni draw call yok.
- Koridor motifleri: chunk başına mevcut `Batch` geometrisine eklenir, yeni materyal yok. Altı biyom yakalaması [dungeon raporunda](ALPHA12-DUNGEON.md).
- Vuruş sesi: mevcut 5 kanal, her olayda tek osilatör katmanı.
- `test:browser`: WebGL nesne sayısı tekrarlı yeniden başlatmalarda sınırlı kaldı (geçti).

## Açık
- Dört grafik profilinde fiziksel Android FPS'i, termal davranış ve 30–60 sn tekrarlı ölçüm yok.
- 80 ceset ve 40 rig LOD ölçümü bu fazda yeniden alınmadı.
- Uzun ses node/heap testi yok.
