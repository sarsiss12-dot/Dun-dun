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
