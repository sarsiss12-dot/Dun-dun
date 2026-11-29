# Alpha.7 · Tam ekran

Alpha.6 Android yatay emülasyonunda panel `open` ve uygulama fullscreen iken sahne pikselde önde kaldı. Buna native top layer sırası neden oldu. Başvuru hedefi olan `#app` tam ekrana girince açık modalın önüne çıkıyordu. CSS z-index bu sırayı değiştiremez. [Yeniden üretim](screenshots-alpha7/alpha6-fullscreen-regression.png)

Başarılı fullscreen isteği aynı dialog öğelerini aynı içerik ve dönüş değeriyle yeniden üst katmana sıralar. Odak korunur. Yeniden açılmış ayar veya HUD editörü için close handler’ı sahneye odak taşımaz. Modal açılınca merkezi giriş kapısı klavye, fare ve dokunmayı temizler. Online sunucu simülasyonu sürer.

Chromium’da 20 döngü, ayar görünümü, HUD editörü, 844×390 ile 740×360 yatay ve aradaki portre geçişi geçti. Her panelin standalone ve fiziksel Android matrisi açık. [Ayarlar](screenshots-alpha7/fullscreen-settings.png) · [HUD düzenleyici](screenshots-alpha7/fullscreen-hud-editor.png)

Ayrı 1000×560 üretim Chromium oturumu tam ekrana girip doğrulanmış profil ile depo, tüccar, demirci, eğitim, büyü öğretmeni ve karşılıklı takası açtı. Aynı SQLite işleminde iki hesap bakiyesi de doğrulandı. [Test](alpha7-profile-browser.json) · [Tam ekranda depo](screenshots-alpha7/expedition/15-online-stash.png) · [Tam ekranda takas](screenshots-alpha7/expedition/20-two-sided-offer.png)
