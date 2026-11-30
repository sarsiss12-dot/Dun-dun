# Alpha.8 · İki cihazla saha testi

Render Free’ye kurulum gerektiğinde mevcut `dun-and-dun-abyss` servisinin dalını `codex/abyss-rpg-balance0` olarak seç. Açılışta sürüm `0.1.0-alpha.8` ve ağ protokolü 7’yi iki cihazda kontrol et. Free geçici kipte oda ve aktif sefer sunucu yeniden başlayınca sona erebilir. İki cihaz geçici misafir olarak birlikte oynayabilir. Doğrulanmış kayıt/takas saha testi için yetkili kalıcı depo gerekir. [Render kurulumu](../README.md#render)

1. İki Android cihazı yataya çevir. Biri oda açsın, diğeri aynı kodla girsin. Her iki cihazda isimleri, hazır düğmesini ve portalı kontrol et.
2. Ortak hedefe vur, bir kapıyı aç, bir ganimeti aynı anda almayı dene. Biriniz üst kata geçsin. Kat haritası ve takım işaretini kontrol et.
3. Bir oyuncu düşünce diriltmeyi dene. Bir cihazı kısa süre arka plana al ve dön. Aynı oyuncu ve seferle yeniden bağlandığını kontrol et.
4. TPS ve FPS seç. Tam ekranda Ayarlar, HUD düzenleyici, çanta, sonuç ve varsa takas aç. Açık panelde cihazı portreye çevirip yataya dön. Hareket girdisinin panelin arkasına sızmadığını kontrol et.
5. Bir seferi tamamla ve Abyss’e dön. Kalıcı test kipinde sefer sonucu ile harcanmış sarfı tekrar açıp karşılaştır. İkinci koşuda başarısızlığın yalnız yeni altının yarısını etkilediğini kontrol et.
6. Performans panelini ve ağ tanılama JSON’unu kaydet. Cihaz modeli, tarayıcı/PWA, çözünürlük, profil, oda üye sayısı, biyom, FPS/TPS ve ısınma süresini ölçüye ekle. Oda kodu ve kurtarma anahtarını paylaşma.

Chromium yatay ve fullscreen sonuçları yazılım render ortamındadır. Gerçek Android, kurulu PWA izinleri ve fiziksel WAN bu teslimatta ölçülememiştir.
