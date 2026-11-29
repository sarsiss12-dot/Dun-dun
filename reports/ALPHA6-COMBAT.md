# Alpha.6 savaş

Ortak 60 Hz simülasyon hazırlık, kesilme, sabit yön, kaynak harcaması ve gerçek durum etkilerini yönetir. Arkan Kıvılcım, ateş, buz, ruh, ok ve arbalet oku hareketli hacimlerdir. Swept segment duvar, kapı, tavan ve aktörün altı hacmiyle karşılaşır. Aynı oda en çok 48 mermi tutar. İnsan ve iskelet okçu/büyücü aynı çarpışmayı kullanır. Kalkan fiziksel mermiyi ön yönden stamina karşılığında engeller. Dost hedefe hasar kapalı.

Yayda hafif ve ağır hazırlık süreleri ile hasar değişir. Arbalet ayrı doldurma ve tetik süresi kullanır. Mühimmat gerçek çanta eşyasıdır. Mermi doğmadan önce uygun dodge veya darbe hazırlığı keser. Sürekli değişken analog yay germe, tam iki elli animasyon, özel reload klipleri ve diğer silah kategorileri açık. Yay ve arbalet Okçu dalında çalışır.

Ateş/zehir/kanama süreli hasar, buz yavaşlama, lanet güç düşüşü, işaret alınan hasar artışı ve koruma hasar azaltma uygular. Ruhban yakın yaralı takım arkadaşına öncelik verir. Kalıcı ustalık geçerli isabetle artar ve boş savuruşla artmaz. Hafif zincir, hafiften ağıra, dodge ve savunma sonrası kısa kombo pencereleri vardır. Yeni saldırı kendi hazırlığı ve stamina şartını kullanır.

[Kurallar](../docs/COMBAT_DESIGN.md) · [Birim testleri](../tests/combat-alpha6.test.ts)

Chromium kanıtında Okçu ve dört okun bulunduğu sahne bir eğitim fixture’ı olarak IndexedDB’ye yazıldı. Yükleme, kamera geçişleri, tetik ve mermi simülasyonu production uygulamasından geçti. Görüntü almak için animasyon test kancası bir kareyi durdurdu. [TPS yayı](screenshots-alpha6/combat/01-tps-bow.png) · [FPS yayı](screenshots-alpha6/combat/02-fps-bow.png) · [Fiziksel ok](screenshots-alpha6/combat/03-physical-arrow.png) · [Test](alpha6-combat-browser.json)

FPS/TPS atış ve geçişin WebGL canvas kaydı 5,66 saniyedir. Oynanış kaydı sırasında görüntü dondurulmadı. [WebM](alpha6-ranged-gameplay.webm) · [Dosya doğrulaması](alpha6-raw/ranged-video.json)
