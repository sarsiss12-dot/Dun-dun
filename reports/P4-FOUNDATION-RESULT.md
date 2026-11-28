# P4 · Prosedürel mahzen temeli

Kül Mahzeni laboratuvarı korunuyor. Ana menüden Prosedürel Keşif veya co-op kurulumunda Prosedürel oda seçilerek sekiz odalı doğuş, savaş, kavşak, elit, çıkış, hazine, tuzak ve yan oda düzeni açılır. Jeneratör v1, 32 bit seed, oda bağlantıları, deterministic nesneler ve checksum kullanır. Hazine anahtarı ana yolun başlangıcında. Mini harita gizli nitelikli yan odayı çizmez. Bu yan oda normal geçitten erişilir.

Dünyayı oynanabilir kılan mekanizmalar açılan/kapanan kapı, anahtar, tek ödüllü sandık, kırılabilir kaplar, önceden renk değiştiren dikenler ve çıkış etkileşimidir. Ortak simülasyon doğrulanabilir durum üretir. Render oda mesafesini ayırır, meşale havuzunu sınırlar ve eski seed geometri/dokularını bırakır.

- 1.000 farklı seed için deterministik checksum, bağlantı, erişim ve doğuş noktaları. Başarısız seed yok.
- Chromium’da on 3D seed açma ve menüye dönme, hareket, gerçek FPS koridoru ve harita. Geri dönüşte renderer sayaçları 165 geometri ve 18 dokuya döndü. Bu kısa döngüler uzun oturum heap büyümesini ölçmez.
- İki ağ eşi seed 514 için aynı jeneratör sürümü ve checksum aldı. Sunucu kapı/key/sandık/tuzak simülasyonunu çalıştırır. Kapı ve tuzak doğrulaması birim senaryolarından gelir.

Çok kat, çeşitli biyomlar, duvar çözümüyle bulunan gizli geçit, daha geniş oda grafiği, boss ve Abyss zincir entegrasyonu açık. Koridor/hazine/tuzak görüntüleri `?capture` ile çekim konumu seçilerek üretildi. [On seed ham testi](alpha3-dungeon-tests.json) · [Seed 31](screenshots-alpha3/seed-31-harita.png) · [Seed 1985](screenshots-alpha3/seed-1985-harita.png) · [FPS koridor](screenshots-alpha3/10-fps-dar-koridor.png) · [Hazine](screenshots-alpha3/11-hazine-odasi.png) · [Tuzak](screenshots-alpha3/12-diken-uyarisi.png)
