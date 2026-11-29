# Alpha.6 çevrimiçi ekonomi

Doğrulanmış Abyss gezgini istasyona yürüyüp E ile sunucunun envanter görünümünü alır. Tüccar satın alma/satma, demirci kuşanma/tamir ve +3 geliştirme, eğitim sınıf/SP/yetenek ve ortak depo 100 yuvalı aktarım uygular. Sunucu miktar, kapasite, fiyat, uzaklık ve sahipliği kontrol eder. Sefer çantası, eldeki sarf, atılan mühimmat ve yerdeki eşya günlüğe yazılır. Sefer sonucu önceki karakter altınını korur, yenilgide yeni altının yarısını verir.

İki taraflı takas teklif revizyonu, ayrı onaylar, ürün rezervasyonu ve tekrar çalıştırılabilir makbuz kullanır. Bir teklifin değişmesi iki onayı siler. Eşya/altın hareketi, benzersiz eşya dizini ve makbuz tek SQLite işlemindedir. Test ikinci oyuncunun yazması sırasında SQL hata üretti ve iki bakiyenin önceki duruma dönmesini kontrol etti. Yerel fiyat, çanta kademeleri ve sarf sınırı korunur.

Nadirlik ve rol tabloları, örneğin okçudan ok ve Mezar Muhafızı’ndan ağır ekipman üretir. Çanta ve ekipman ağırlığı ayrı. Mühimmat her örnekte bir yuva kullanır. Miktar tabanlı stack ve eşyaya rastgele stat affix’leri açık. Tüccarın ileri derinlik stokları katalogla sınırlı. Üretim takası yetkili gerçek kalıcı depo bekler.

[SQL ve WS kanıtı](alpha6-online-economy.json) · [Ortak depo](screenshots-alpha6/expedition/15-online-stash.png) · [Tüccar](screenshots-alpha6/expedition/16-online-merchant.png) · [Demirci](screenshots-alpha6/expedition/17-online-smith.png)

Üretim Chromium akışında oyuncu gerçek UI’dan davet gönderdi ve teklifi onayladı. Karşı taraf doğrulanmış protokol istemcisiydi. İkinci onaydan sonra iki SQL bakiyesi kontrol edildi. Test yalnızca başlangıç kredisi için fixture kullandı. [Takas ekranı](screenshots-alpha6/expedition/20-two-sided-offer.png) · [Tarayıcı ve protokol kanıtı](alpha6-profile-browser.json)
