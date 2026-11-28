# Alpha.5 performans

## Eş koşullu sunucu ölçümü

Node 22.22.0, yerel çalışma alanı, 1.200 sabit adım, 20 Hz paket örneklemesi, 50.000 test canı ve aynı komut akışı. Bu tablodaki dungeon seed 31. İki sürümde de delta kullanıldı. 4 misafir oyuncu ve 40 düşman.

| Senaryo | Alpha.4 p95 adım | Alpha.5 p95 adım | Alpha.4 → Alpha.5 ortalama JSON |
| --- | ---: | ---: | ---: |
| Kül Mahzeni | 0,56 ms | 0,22 ms | 4,95 → 4,95 KiB |
| Prosedürel dungeon | 2,76 ms | 1,59 ms | 4,58 → 4,58 KiB |

Aynı yük için tam görüntü yaklaşık 23,4 KiB. Yukarıdaki sayılar aynı test komutuyla yeniden alınan ölçümlerdir. Önceki bağımsız Alpha.4 raporunda 0,83 ve 3,08 ms yer alıyordu. Yeni sürümde kamera/LOS için slab hesaplamasından geçici diziler çıkarıldı ve karakter hareketinde yerel çarpışma kontrolü sadeleştirildi. Düşman yol araması görüşünü kaybetmiş aktif aktörlere sınırlı aralıkla uygulanıyor. Ham JSON, 10/20/40 düşmandaki medyan, p95, p99 ve byte sayısı içerir. [Eş koşullu sunucu](alpha5-matched-server.json) · [RTT ve ek oda ölçümleri](alpha5-server-performance.json)

## Tarayıcı ve fiziksel cihaz

Tarayıcı karşılaştırması Chromium ANGLE SwiftShader kullanır. 844×390 CSS ve 1× ölçek, aynı Kül Mahzeni başlangıcı, Grimdark B, dondurulmuş simülasyon. Medyan FPS, kare süresi medyanının tersidir. Veriler fiziksel Android GPU ölçümünü temsil etmiyor.

Hedef 3200 ms ve koşul başına en az dört kare örneklendi. Ölçüm, son rig yeniden kullanım düzeltmesinden önceki Alpha.5 derlemesinin kararlı sahnesinde alındı.

| Profil | TPS medyan FPS Alpha.4 → Alpha.5 | FPS kamera medyan FPS Alpha.4 → Alpha.5 | Alpha.5 TPS kare medyan / p95 | Alpha.5 FPS kare medyan / p95 |
| --- | ---: | ---: | ---: | ---: |
| Düşük | 4,62 → 4,61 | 4,29 → 4,61 | 216,7 / 649,9 ms | 216,7 / 300,0 ms |
| Orta | 1,71 → 2,07 | 2,14 → 2,00 | 483,3 / 483,3 ms | 499,9 / 716,7 ms |
| Yüksek | 1,46 → 1,43 | 1,33 → 1,43 | 699,9 / 733,3 ms | 700,0 / 716,6 ms |
| Ultra | 1,07 → 1,03 | 0,98 → 0,98 | 966,5 / 983,4 ms | 1016,7 / 1033,2 ms |

Alpha.5 Düşük TPS/FPS kamera son HUD örneği 174 çağrı, 158.498 üçgen, 5 ışık ve 48.1 MiB JS heap / 136 çağrı, 147.908 üçgen, 5 ışık ve 43.6 MiB JS heap. Dondurulmuş sahnede aktif savaş parçacığı yoktu. [16 eş koşullu ölçüm ve ham kare süreleri](performance-alpha5.json)

Önceki fiziksel saha referansları Alpha.1 Ultra yaklaşık 35 FPS ve Alpha.2 Düşük yaklaşık 29,4–31 FPS. Bunlar farklı sürüm, profil ve sahne koşullarında alındı. Alpha.5 için gerçek Android FPS, termal davranış ve uzun oturum bellek eğrisi saha testini bekliyor.

## Kaynak temizliği

Son build’de masaüstü Chromium stres akışı altı tekrar boyunca 67,8 saniye sürdü. Sayaçlar başlangıçta ve sonda 212 geometri, 23 dokuydu. Teardown sonrası ikisi de sıfır ve canvas kaldırılmıştı. Bu örnek kısa döngü verisidir. [Tarayıcı ölçümleri](measurements-alpha5.json)
