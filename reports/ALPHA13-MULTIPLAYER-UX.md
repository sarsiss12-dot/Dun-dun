# Alpha.13 · Multiplayer V2

Alpha.12 `/health=temporary` durumunda doğrulanmış profil alanını gizliyordu. Eski giriş adı ve kök kiti alıyordu. Üye snapshot’ında görünüş ve ırk verisi bulunmuyordu. Profil API’si hazır olduğunda görünen karakter/dünya seçimi yalnız kalıcı alan içindi. Bu durum Alpha.12 üretim tarayıcısında yeniden üretildi. [Alpha.12 ekranı](screenshots-alpha13/multiplayer/alpha12-initial.png) · [Ham karşılaştırma](alpha13-temporary-flow.json)

Alpha.13 adım sırası gezgin, dünya veya davet kodu, lobi, ortak Abyss ve portal. Yeni oda davet koduyla açılır. Kapasite 1–4 seçilir. Oda sahibi yeni katılımı kapatabilir. Mevcut üyenin reconnect’i ayrı kalır. Ekran kısa kodu ve dünya adını gösterir, paylaşım URL’sine profil anahtarı eklenmez. Yanlış kodda seçimler yerinde durur. [Yeni giriş](screenshots-alpha13/multiplayer/temporary-entry.png) · [Lobi](screenshots-alpha13/multiplayer/temporary-lobby.png) · [Davet](screenshots-alpha13/multiplayer/temporary-invite.png)

İki bağımsız Chromium context’i, geçici ve doğrulanmış SQLite uygulamalarında iki farklı ırk/kök ile önce lobiye ve sonra gerçek portala yürüdü. Reptile ırk aktifi otoriter cooldown’a geçti. Fiziksel Android ve WAN testi dışarıda. [Geçici sonuç](alpha13-temporary-flow.json) · [Doğrulanmış sonuç](alpha13-verified-flow.json)
