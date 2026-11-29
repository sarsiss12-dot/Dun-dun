# Alpha.7 · Performans

## Sunucu A/B

Aynı Node işlemi, dört oyuncu, 10/20/40 düşman, 1.200 tick, aynı giriş dizisi ve 20 Hz snapshot. Prosedürel sahnede seed 31. P95 tick duvar saatini, P95 CPU `process.cpuUsage()` farkını ölçer. Aşağıdaki satırlar 40 düşman koşuludur.

| Sürüm | Sahne | Tick p50 / p95 / p99, ms | CPU p95, ms | Ortalama JSON, KiB | Tam snapshot, KiB |
| --- | --- | ---: | ---: | ---: | ---: |
| alpha.6 | lab | 0.18 / 1.50 / 2.96 | 1.67 | 4.53 | 23.47 |
| alpha.6 | dungeon | 3.58 / 7.44 / 11.83 | 7.45 | 4.55 | 23.35 |
| alpha.7 | lab | 0.17 / 0.30 / 1.95 | 0.33 | 3.63 | 19.20 |
| alpha.7 | dungeon | 2.26 / 4.65 / 5.48 | 4.88 | 3.58 | 19.24 |

Otoriter değerler tam duyarlıkta kalır. Ağ kopyasında konum ve açı üç ondalık, stamina ve mana iki ondalık hassasiyete yuvarlanır. Tablodaki simülasyon sürümleri kendi AI/snapshot kodlarını içerir. Aynı geliştirme ortamında eş koşul oluşturuldu, kısa CPU örnekleri ve değişen eşzamanlı sistem yükü sonuçları etkileyebilir. [Ham 12 koşul](alpha7-matched-server.json)

## Chromium ve kaynaklar

844×390 SwiftShader emülasyonu fiziksel GPU ölçümü değildir. Android saha hedefi düşük 50–60, orta 45–60, yüksek 35–50 ve Ultra 30–45 FPS olarak kalır. Önceki Alpha.1 Ultra ve Alpha.2 düşük fiziksel ölçümleri farklı koşullarda alındı.

A/B, aynı donmuş Kül Mahzeni başlangıcı ve Grimdark B. Her koşulda en az 9 saniye pencere.

| Sürüm | Kamera | Kare örneği | Medyan FPS | p95, ms | Son panelde draw / üçgen |
| --- | --- | ---: | ---: | ---: | --- |
| 0.1.0-alpha.6 | TPS | 37 | 3.75 | 400.00 | 174 / 158.498 |
| 0.1.0-alpha.6 | FPS | 29 | 3.75 | 516.60 | 136 / 147.908 |
| 0.1.0-alpha.7 | TPS | 30 | 3.75 | 566.70 | 176 / 159.728 |
| 0.1.0-alpha.7 | FPS | 25 | 3.33 | 800.00 | 135 / 147.656 |

[Ham SwiftShader örnekleri](performance-alpha7-low.json)

Altı üretim biyomu açılıp kapatıldı. Oda kaynak sayaçları sahne kurulumunda ve ana menüye dönüldüğünde kaydedildi. Kısa çalışma saatlik bellek kararlılığı kanıtı değildir. Fiziksel Android, 80 düşman, kalabalık büyü ve envanter checkpoint’lerini ayrı ölçmek açık. [Biyom sayaçları](alpha7-world-browser.json)
