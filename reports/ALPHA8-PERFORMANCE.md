# Alpha.8 · Performans

## Sunucu

Node 22.22.0 ile aynı makinede 48 senaryo çalıştırıldı. İki derlemenin her biri 1, 2 ve 4 oyuncu, 10/20/40/80 düşman, iki sahne ve senaryo başına 1.200 tick kullandı. Prosedürel sahne sabit seed 31 ve jeneratör 5 ile eşleştirildi. Her üç tick’te bir snapshot örneği alındı. Tick duvar süresi `Room.step` etrafında, CPU ise `process.cpuUsage` farkıyla ölçüldü. Paket, hat üstünde WebSocket çerçevesi eklenmeden önce UTF-8 JSON olarak sayıldı. [48 senaryonun ham örnekleri](alpha8-matched-server.json)

| 4 oyuncu | Düşman | Tick p50 α.7 → α.8 (ms) | Tick p95 (ms) | Tick p99 (ms) | CPU p95 (ms) | Ortalama JSON (KiB) | Tam snapshot (KiB) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Kül Mahzeni | 10 | 0,022 → 0,024 | 0,045 → 0,042 | 0,106 → 0,059 | 0,046 → 0,043 | 1,19 → 1,23 | 8,51 → 8,74 |
| Kül Mahzeni | 20 | 0,058 → 0,052 | 0,105 → 0,074 | 0,173 → 0,115 | 0,110 → 0,075 | 2,01 → 1,96 | 11,94 → 12,45 |
| Kül Mahzeni | 40 | 0,143 → 0,142 | 0,223 → 0,181 | 0,571 → 0,396 | 0,228 → 0,182 | 3,63 → 3,66 | 19,20 → 19,83 |
| Kül Mahzeni | 80 | 0,385 → 0,392 | 0,537 → 0,471 | 0,738 → 0,697 | 0,538 → 0,473 | 6,84 → 6,96 | 33,57 → 34,59 |
| Prosedürel | 10 | 0,150 → 0,140 | 0,216 → 0,243 | 0,398 → 0,389 | 0,217 → 0,242 | 1,13 → 1,16 | 8,64 → 8,69 |
| Prosedürel | 20 | 0,404 → 0,397 | 0,630 → 0,594 | 0,744 → 0,712 | 0,651 → 0,602 | 1,91 → 1,96 | 12,19 → 12,49 |
| Prosedürel | 40 | 1,342 → 1,231 | 1,661 → 1,638 | 1,769 → 2,447 | 1,694 → 1,652 | 3,58 → 3,60 | 19,24 → 19,83 |
| Prosedürel | 80 | 3,600 → 3,841 | 4,057 → 4,496 | 4,357 → 6,501 | 4,109 → 4,684 | 6,78 → 6,86 | 33,43 → 34,51 |

Dört oyunculu prosedürel 80 düşman koşusunda tick p95 4,057 → 4,496 ms ve CPU p95 4,109 → 4,684 ms oldu. 40 düşmanda p95 her iki sahnede azaldı. Bu kontrollü denemeler Playwright dışında yürütüldü. Canlı WebSocket gönderim kuyruğu, birden çok odanın birleşik yükü, PostgreSQL ve boss/çağrı ağırlıklı en kötü durum ayrı ölçüm ister. SQLite’daki dört istemcili kurtarma koşusunun canlı tick sonuçları ağ raporundadır. [Ağ sonuçları](ALPHA8-MULTIPLAYER.md)

## Chromium yazılım render’ı

Chromium 156.0.8078.79, ANGLE SwiftShader, 844×390 CSS piksel ve DPR 1. Painted Fantasy Grimdark B ile dondurulmuş Kül Mahzeni, aynı başlangıç konumu ve profil. Her koşul 9 saniye örneklendi. FPS sütunu 1.000/kare süresi medyanı. Çizim çağrısı, üçgen, ışık ve heap son panel örneğidir. Her iki sürümde bu sahnede parçacık 0 ve fizik nesnesi 24 idi. Dondurulan simülasyon bu render koşusunda 0,00 ms gösterdi. [16 ölçüm ve kare süreleri](performance-alpha8.json)

| Profil | Kamera | FPS medyanı α.7 → α.8 | Kare p95 (ms) | Çizim çağrısı | Üçgen | Işık | Heap (MiB) |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Düşük | TPS | 3,75 → 1,94 | 483,3 → 1799,9 | 176 → 168 | 159.728 → 159.344 | 5 → 5 | 47,2 → 49,5 |
| Düşük | FPS | 3,75 → 3,75 | 533,3 → 483,4 | 135 → 134 | 147.656 → 147.508 | 5 → 5 | 48,7 → 49,2 |
| Orta | TPS | 1,67 → 1,87 | 1716,6 → 883,3 | 309 → 293 | 214.330 → 213.562 | 7 → 7 | 46,4 → 49,4 |
| Orta | FPS | 1,40 → 1,94 | 1516,6 → 1266,7 | 205 → 204 | 185.300 → 185.152 | 7 → 7 | 47,3 → 47,9 |
| Yüksek | TPS | 1,33 → 1,33 | 1416,5 → 1766,5 | 323 → 307 | 214.344 → 213.576 | 8 → 8 | 44,4 → 43,8 |
| Yüksek | FPS | 1,28 → 1,33 | 933,4 → 1483,3 | 219 → 218 | 185.314 → 185.166 | 9 → 9 | 47,7 → 47,5 |
| Ultra | TPS | 0,94 → 0,98 | 1550,0 → 1699,9 | 323 → 307 | 214.344 → 213.576 | 8 → 8 | 42,5 → 42,9 |
| Ultra | FPS | 0,91 → 0,94 | 1383,3 → 1299,8 | 219 → 218 | 185.314 → 185.166 | 10 → 10 | 47,6 → 47,7 |

Kısa örneklerde kuyruk süreleri geniş dalgalandı. Düşük TPS’de çağrı ve geometri sayısı düşerken ilk 9 saniyelik p95 yükseldi. Ortam yeniden açıldıktan sonra aynı sahne 20 saniye örneklendi. Bu ikinci çalışmada düşük TPS p95 gerilerken FPS medyanı iki kamerada da düştü. İki çalışma arasındaki mutlak FPS farkı ortam değiştiği için bir arada değerlendirilmez. [20 saniyelik tekrar](performance-alpha8-low.json)

| Düşük profil | FPS medyanı α.7 → α.8 | Kare p95 (ms) |
| --- | ---: | ---: |
| TPS | 8,57 → 7,50 | 266,7 → 233,2 |
| FPS | 8,57 → 7,50 | 233,4 → 266,6 |

Gölgelendirici ve CPU/GPU katkısı bu örneklerden ayrılamaz. Fiziksel Android FPS, DPR/ısınma ve kurulu PWA performansı açıktır. [Saha adımları](ALPHA8-FIELD-TEST.md)
