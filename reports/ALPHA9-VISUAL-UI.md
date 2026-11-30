# Alpha.9 · Görsel RPG günlüğü

Eşya, ekipman yeri, stat, ırk, sınıf ve yetenek vektörleri ortak kütüphaneden gelir. Özgün SVG çizgileri önbelleğe alınır. Oyun ikonu için ek WebGL bağlamı açılmaz. Silah, iksir, zırh ve biyom motifleri farklıdır. Aynı ailedeki eşyalar da çerçeve ayrıntıları ve etiketlerle ayrılır. Her beceri için bağımsız el çizimi açık.

RPG günlüğünde ekipman, eğitim, rota ve depo ekranları mevcut veriyle çalışır. Can, stamina, mana ve altın göstergeleri ayrı simgeler kullanır. XP çizgisi gerçek seviye eşiğinden hesaplanır. Performans paneli Ayarlar altındadır. Ganimet erişim etiketi gerçek eşya adını kullanır.

Aynı IndexedDB test arşiviyle Alpha.8 ve Alpha.9 üretim tarayıcısında envanter, eğitim, rota ve sınıf sahneleri çekildi. Alpha.9 mobil yatay 740×360, 844×390 ve 915×412 ile masaüstü 1280×720 boyutunda sınandı. [A/B görselleri](screenshots-alpha9/ui/) · [Ham test](alpha9-rpg-ui.json)

Karakter yaratma, ad sınırı, üç yuva, sınıf ağacı, ayrı dünya, gerçek merdiven, FPS ana el, ganimet, Abyss dönüşü ve depo eski RPG akışında tekrar geçti. İlk koşuda tüccardan depoya geçişte sahne etkileşim istemi beklenmeden `E` gönderilince zaman aşımı oldu. Tekrarda kullanıcıya gösterilen depo istemi beklendi ve alış/depo doğrulamaları korundu. [Regresyon sonucu](alpha9-rpg-regression.json) · [RPG akışı](screenshots-alpha9/rpg-regression/)
