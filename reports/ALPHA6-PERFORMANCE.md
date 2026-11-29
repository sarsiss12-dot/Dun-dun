# Alpha.6 performans

Node 22.22.0 ve üretim derlemesi ile 4 oyuncu, 10/20/40 düşman ve 1.200 adım başına CPU ölçümü. Ağ boyutu 20 Hz örneklenen tam/delta JSON paketlerine dayanır. Aynı koşullardaki tarayıcı testi 844×390, DPR 1, Grimdark B, aynı Kül Mahzeni konumu ve Chromium ANGLE SwiftShader kullanır.

Simülasyon mermi kotası, gecikmeli yerel engel araması ve SQLite worker kullanır. GPU mermiler için tek instanced nesne kullanır. Yeni kat mesafe/yükseklik culling’i, sabit meşale parlaklığı ve uzak aktör animasyon kotası korunur. Fiziksel telefon veya Render Free CPU kotası bu çalışmada ölçülmedi. Önceki fiziksel 35 FPS Ultra ve yaklaşık 29–31 FPS Düşük farklı koşullara aittir.

[Sunucu ham koşuları](alpha6-matched-server.json) · [Chromium regresyonu](measurements-alpha6.json)

## 4 oyuncu ve 40 düşman

| Sahne | Sürüm | CPU medyan / p95 / p99 | Duvar saati p95 | Ortalama paket |
| --- | --- | --- | --- | --- |
| Kül Mahzeni | alpha.5 | 0,177 / 0,700 / 2,903 ms | 0,915 ms | 4,95 KiB |
| Prosedürel mahzen | alpha.5 | 1,531 / 3,028 / 5,376 ms | 17,680 ms | 4,58 KiB |
| Kül Mahzeni | alpha.6 | 0,229 / 0,873 / 2,405 ms | 2,365 ms | 4,53 KiB |
| Prosedürel mahzen | alpha.6 | 2,153 / 3,988 / 6,210 ms | 17,026 ms | 4,55 KiB |

CPU zamanı `process.cpuUsage()` farkından gelir. Duvar saati eşzamanlı Chromium ve konteyner zamanlamasını da içerir. Yeni AI/çarpışma ile CPU p95 maliyeti arttı. Ortalama paket boyutu küçük ölçüde azaldı. Render Free ve gerçek istemci hedeflerine ilişkin saha sonucu açık.

## Tarayıcı · düşük profil

| Sürüm | Kamera | Medyan FPS | Medyan / p95 kare | Çizim / üçgen | Geometri / doku |
| --- | --- | --- | --- | --- | --- |
| 0.1.0-alpha.5 | TPS | 0,80 | 1248,90 / 2749,90 ms | 174 / 158.498 | 169 / 22 |
| 0.1.0-alpha.5 | FPS | 1,13 | 883,30 / 1683,30 ms | 136 / 147.908 | 184 / 24 |
| 0.1.0-alpha.6 | TPS | 1,36 | 733,30 / 1349,90 ms | 174 / 158.498 | 170 / 24 |
| 0.1.0-alpha.6 | FPS | 1,18 | 849,90 / 1052,30 ms | 136 / 147.908 | 185 / 26 |

Aynı seed ve düşük grafik koşulu, 844×390 ve yazılım render’ı. Her koşul 3,2 saniyelik istenen pencerede en az dört kare alır. Örneklerde 4–5 kare var. Geçerli yazılım render farkı bu kısa koşuda dalgalanmıştır. Orta/yüksek/Ultra için eş koşullu veri tamamlanmadı. Fiziksel LOD, termal ve uzun Web Audio performansı açık. [Düşük ham ölçüm](performance-alpha6-low.json)
