# Alpha.4 · Performans

## Cihaz ve kapsam

Kullanıcı verisi Alpha.1 Ultra yaklaşık 35 FPS. Alpha.2 Düşük profilde savaş sonrası 29,4–31 FPS, 32,2–34 ms, 74–75 draw call, yaklaşık 120.350 üçgen, 5 ışık, 0,16–0,24 ms simülasyon ve 42,6 MiB JS heap. Bu iki ölçüm farklı profil ve sahnelerde alındı. Alpha.3 ve Alpha.4 fiziksel Android saha ölçümü bekliyor.

Düşük profilde her alev için kalıcı parlaklık katkısı tek zemin batch’iyle sağlanıyor. Gerçek dinamik ışık kotası sabit. Dirsek/diz skinning’i ve bağımsız ayak sorgusu görsel maliyet ekler. Uzak aktörlerde animasyon/IK kademesi korunur. Stres denemesi gerçek Render Free kapasitesini temsil etmez.

## Sunucu

[24 oda yükü ve 4 RTT örneği](alpha4-server-performance.json) · [Yerel dört WebSocket testi](alpha4-soak.json)

## Eş koşullu sunucu ve ağ karşılaştırması

Node 22.22.0, dört oyuncu, 10/20/40 yapay iskelet, 1.200 tick ve seed 31. Her iki sürümde tüm aktörler aynı yüksek HP ile başladı, bu nedenle taraf ölümü odayı dondurmadan 1.200 tick tamamlandı. Medyan/p95/p99 yalnız Room.step ölçüsüdür. Paket ölçümü 20 Hz kodlanmış JSON, V3’te periyodik tam snapshot dahil. Ağ başlığı, sıkıştırma, gönderim kuyruğu ve gerçek gecikme ölçüye dahil değildir.

| Sahne / düşman | p95 Alpha.3 → Alpha.4 ms | Ortalama JSON Alpha.3 → Alpha.4 KiB |
| --- | ---: | ---: |
| Kül Mahzeni / 10 | 0,31 → 0,35 | 10,26 → 1,42 |
| Kül Mahzeni / 20 | 0,29 → 0,42 | 14,16 → 2,42 |
| Kül Mahzeni / 40 | 0,59 → 0,83 | 22,02 → 4,95 |
| Prosedürel / 10 | 0,49 → 0,90 | 10,14 → 1,39 |
| Prosedürel / 20 | 1,73 → 1,13 | 14,13 → 2,38 |
| Prosedürel / 40 | 2,46 → 3,08 | 21,84 → 4,58 |

40 düşmanlı eş koşulda ağ yükü yaklaşık %78–79 azaldı. Aynı koşulda p95 simülasyon maliyeti arttı. V3 tam snapshot’ta yükseklik, düşman rolü ve oda sonucu taşındığından tek tam paket yaklaşık 23,4 KiB. Önceki 0,72/3,60 ms tarihsel ölçümleri farklı sonlanma ve örneklem koşullarına ait. [Eş koşullu ham veri](alpha4-matched-server.json)

Yeniden üretim için iki sürümde production build alıp `ABYSS_BASELINE_DIR=/workspace/abyss-alpha3 node tests/compare-server.mjs` çalıştır.

## SwiftShader görsel karşılaştırma

Chromium 156, 844×390, DPR 1, aynı Kül Mahzeni doğuşu, Grimdark B ve sabit kamera. Satır başına yaklaşık 3,2 saniye ve en az dört animation frame. Ölçüm rAF kare aralığıdır. UI FPS paneli kendi render pacing’ini geçtiği zaman ayrı örnekler üretir. Alpha.3 ve Alpha.4 TPS satırları eş koşullu. Alpha.4 FPS modu ayrıca ölçüldü.

| Profil | Alpha.3 TPS medyan FPS | Alpha.4 TPS medyan FPS | Alpha.4 FPS modu medyan FPS | Alpha.4 TPS/FPS p95 ms |
| --- | ---: | ---: | ---: | ---: |
| Düşük | 3,53 | 4,28 | 4,29 | 450,00 / 366,60 |
| Orta | 2,07 | 2,07 | 2,00 | 516,70 / 983,30 |
| Yüksek | 1,36 | 1,40 | 1,43 | 799,90 / 766,60 |
| Ultra | 0,91 | 0,83 | 0,94 | 1499,90 / 1100,00 |

Düşük TPS son sayaçta 167 → 174 draw call ve 157.776 → 158.498 üçgen. Beş ışık ve sıfır aktif parçacık. Alpha.4 Düşük FPS kamerası 136 draw call, 147.908 üçgen ve beş ışık. Kısa Düşük TPS örneği daha hızlıydı, Ultra TPS medyanı geriledi. Bu değerler mobil GPU veya yüzde performans garantisi vermez.

Ana Chromium regresyonu altı resetin olduğu 34,25 saniyelik döngüde 212 geometri ve 23 doku sayacını korudu. Tam dispose sonrası sayaçlar 0/0. On prosedürel sahneden dönüşte tümü 168 geometri, 23 doku değerine geri döndü. Bu veriler saatler süren heap trendi için yeterli değil. [Yazılım render verisi](performance-alpha4.json) · [Ana regresyon](measurements-alpha4.json) · [Dungeon kaynak sayacı](alpha4-dungeon-tests.json)
