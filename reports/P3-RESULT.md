# P3 · Otoriter co-op

Dedicated Node üzerinde 1–4 gezgin aynı odada hazır olur. Ev sahibi başlatır ve test dünyasını sıfırlar. Dünya, hareket, can, stamina, dodge, blok, parry, saldırı süresi/açısı/menzili, düşman kararları, ölüm ve ganimet sunucuda hesaplanır. En yakın görülen oyuncu ve son saldıran oyuncu ağırlıklı hedef seçimi vardır. Aynı kırılabilir veya ganimet bir kez ödül üretir. Ölü aktörün komutları eylem oluşturmaz.

Protokol v2 bütçeli JSON ve 20 Hz tam snapshot. Input/ACK dizisi, epoch, olay ID’si, heartbeat, yakın hedef görüş kontrolü, sınırlı tutulmuş hareket ve tekrar reddi var. İstemci poz ve hareketi öngörüp ACK sonrasını tekrar uygular. Küçük düzeltme çarpışmaya uyar, uzak oyuncu ve iskelet snapshot interpolasyonu kullanır. Hasar/altın hiçbir client input alanından gelmez.

Dört gerçek WebSocket bağlantısı ve beşincinin reddi, hatalı oda/protokol, hazır/ev sahibi, tekrar sıra, ortak çevre kırılması, tek ganimet, reset ve aynı kimlikle yeniden bağlanma test edildi. Süreli token aynı karakterin iki etkin bağlantıdan kontrol edilmesini engeller. Yeniden bağlanan oyuncu güncel oda durumunu alır. Dönüş süresi yaklaşık 30 saniye ve oda süreç belleğinde.

Test paketi 50/100/200/400 ms hedef gecikme, ±8 ms jitter ve örnek snapshot atlamasını uygulama seviyesinde enjekte eder. Bu koşulda dodge ACK ve stamina dört senaryoda da geçti. Ham 24 simülasyon yük senaryosu 1/2/4 oyuncu, 5/10/20/40 düşman ve iki dünya türünü içerir. Gerçek WAN, mobil şebeke ve TCP paket testi açıktır. [WebSocket testi](alpha3-coop-tests.json) · [Yük verileri](alpha3-server-performance.json)

Delta, karakter hesabı, kalıcı dünya, asıl Abyss ölüm/ödül sistemi, seyirci ve diriltme sonraki fazlarda. [Mimari](../docs/MULTIPLAYER_ARCHITECTURE.md)

Düşük grafik profiliyle iki Chromium sayfası ve iki doğrudan WebSocket istemcisi aynı odayı başlattı. Tarayıcı otomatik olarak yeniden bağlandı ve oda dört bağlı üye gösterdi. [Lobi testi](alpha3-lobby-tests.json) · [Dört kişi sahnesi](screenshots-alpha3/07-coop-savunma.png) · [Dönüş](screenshots-alpha3/09-yeniden-baglandi.png)
