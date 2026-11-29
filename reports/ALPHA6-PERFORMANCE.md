# Alpha.6 performans

Node 22.22.0 ve üretim derlemesi ile 4 oyuncu, 10/20/40 düşman ve 1.200 adım başına CPU ölçümü. Ağ boyutu 20 Hz örneklenen tam/delta JSON paketlerine dayanır. Aynı koşullardaki tarayıcı testi 844×390, DPR 1, Grimdark B, aynı Kül Mahzeni konumu ve Chromium ANGLE SwiftShader kullanır.

Simülasyon mermi kotası, gecikmeli yerel engel araması ve SQLite worker kullanır. GPU mermiler için tek instanced nesne kullanır. Yeni kat mesafe/yükseklik culling’i, sabit meşale parlaklığı ve uzak aktör animasyon kotası korunur. Fiziksel telefon veya Render Free CPU kotası bu çalışmada ölçülmedi. Önceki fiziksel 35 FPS Ultra ve yaklaşık 29–31 FPS Düşük farklı koşullara aittir.

[Sunucu ham koşuları](alpha6-matched-server.json) · [Chromium regresyonu](measurements-alpha6.json)
