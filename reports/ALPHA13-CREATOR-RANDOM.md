# Alpha.13 · Rastgele Görünüş

Zar düğmesi görünüş, yüz, ten veya pul, göz ve ırkın izin verdiği saç/sakal seçeneklerini üretir. Birbirini izleyen aynı görünüşte yüz seçeneği değiştirilir. Bir önceki görünüş tek adım Geri Al ile döner. Irk değişirse önceki ırkın geri alma kaydı temizlenir. Kozmetik RNG tarayıcı entropisinden beslenir ve dünya seed’ine bağlanmaz. [Creator kodu](../client/ui/creation-controls.ts)

Sunucu geçici şablon alanlarını, aralığı ve ırkı doğrular. 6×30 birim denemesinde karakter adı, kimlik, meslek, istatistikler, skill, eşya ve para sabit kaldı. Sürüngende insan saçı ve sakalı, Elfte sakal seçilmez. Kaydetmeden önce görünüş yalnız form taslağındadır. [Birim doğrulama](../tests/alpha13.test.ts) · [Mobil Creator](screenshots-alpha13/portrait/creator-random.png)

Üretim Creator’da ayrıca 180 kozmetik zar, her ırkta Geri Al, gerçek kaydetme ve 740/844/915/1280 piksel tuval/footer ölçüsü geçti. Oyun içi davet senaryosu kaydedilen yüz seçimini ikinci istemcide doğruladı. [Tarayıcı verisi](alpha13-creator.json) · [Zar → kaydet → aynı gezginle davet](alpha13-invite.webm)
