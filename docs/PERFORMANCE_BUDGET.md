# Performans bütçesi

| Profil | Taban çözünürlük | FPS tavanı | Gölge (px) | Dinamik ışık | Efekt üst sınırı | İz üst sınırı |
| --- | --- | --- | --- | --- | --- | --- |
| Düşük | .64× | 30 | 0 | 2 | 28 | 8 |
| Orta | .86× | 60 | 512 | 4 | 56 | 16 |
| Yüksek | 1× | 60 | 1024 | 6 | 88 | 24 |
| Ultra | 1.25× | 60 | 2048 | 9 | 128 | 36 |

Android önceliği sürdürülebilir 30 FPS (33.3 ms), güçlü cihazlarda 60 FPS (16.7 ms). Profil oranı cihaz piksel oranıyla çarpılır ve sınırlandırılır. Render çağrısı süresinden yumuşak çözünürlük katsayısı ayarlanır. Bu ölçüm asenkron GPU tamamlama süresiyle eşdeğer değildir. İleride timer query ve gerçek cihaz ölçümleri kullanılmalı.

Zemin instancing, statik mesh batching, dinamik ışık kotası, uzak yüz detayı kısma, frustum culling, parçacık havuzu ve iz kotası var. Çizim/üçgen sayısı Three.js render bilgisidir ve gölge/post işlem geçişlerini kapsayabilir. Fizik sayacı collider, avatar ve aktif parça sayısıdır. JS heap, Chromium sağlayabilirse gözlem amaçlıdır ve GC döngüsüyle dalgalanır. Geometry/texture sayacı yalnız renderer’a yüklenen kaynakları sayar.

Gerçek Android cihazında hedef/ısınma/uzun süreli bellek doğrulaması sonraki fazda yapılacak. SwiftShader ve mobil viewport emülasyonu uyumluluk kanıtıdır. [Ölçümler](../reports/measurements.json).
