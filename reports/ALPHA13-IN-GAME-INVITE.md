# Alpha.13 · Oyun içi davet

Yerel Abyss’te **Arkadaşlar** seçilen gezginle oda kurmayı açar. Yerel kayıt işleminden ve ilk geçerli çevrimiçi snapshot’tan sonra oda görünür. Ağ hatasında aynı yerel Abyss saklanır. Açılan oda kodu, ev sahibi ve katılım durumu oyun içinde görülebilir. İstenirse önceki yerel Abyss’e açık onayla dönülür. [Üretim tarayıcısı akışı](screenshots-alpha13/invite/)

Aktif yerel seferde Arkadaşlar paneli güvenli Abyss’i bekleme seçeneği sunar. Yeni online üye lobi veya Abyss’te girer. Aktif seferden geçici olarak düşen üye aynı kimlikle dönebilir. Aktif online sefer için kalıcı bekleme kuyruğu, aktif yerel state transferi ve oyuncu çıkarma işlemi sonraki adım.

Doğal arayüzle kaydedilmiş `Köz Dünyası` seçildi. İlk testte HTML form denetim koleksiyonunun `length` özelliği dünya uzunluğuyla çakıştı. İsimle denetim sorgusuna geçildi. Tekrarda seed 134, kısa rota ve mezarlık biyomu yüklendi. Test ilk WebSocket’i kesti, yerel konumu karşılaştırdı, ikinci denemede oda açtı, diğer gezgini kabul etti, daveti kapatıp mevcut üyenin geri bağlandığını gördü ve yerel Abyss’e döndü. [Gerçek oyun akışı](alpha13-invite.webm) · [Ham sonuç](alpha13-in-game-invite.json)
