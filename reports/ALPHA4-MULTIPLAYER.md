# Alpha.4 · Otoriter co-op

## Uygulandı

Protokol 3. İlk bağlantı ve reconnect full snapshot alır. Son başarılı tabana göre değişen aktör alanları ve bileşenler delta ile taşınır. Eksik taban resync ister. Sıra, epoch, olay suffix’i ve periyodik full kontrolü var. Dikey konumu sunucu simüle eder. V2 bağlantısı reddedilir.

Misafir karakter, oyuncu, dünya ve oturum kimlikleri sunucuya ait. Otorite yalnızca aktif token ve aynı istemcinin devamına izin verir. Sahiplik kilidi bellek adaptöründe doğrulanıyor. Bir düşmanın XP’si sabit olay kimliğiyle tek sefer eklenir. Takım başarı/başarısızlık sonucu server sonucudur. Ölü oyuncu yaşayan takım arkadaşları arasında geçebilen TPS takip kamerasına sahiptir.

Dört WebSocket, beşinci red, ACK, kopma, aynı kimlik, ortak kırılma, tek ganimet ve room reset kontrol edildi. V3 33,34 saniyelik testte 2.004 tick ve dört bağlı istemci vardı. Yaklaşık 75 ms yerel yeniden bağlanma gözlendi. Bu süre fiziksel ağ referansı değildir. 50/100/200/400 ms yapay RTT ve snapshot atlama testi dahil.

## Kısmen uygulandı

Seyirci ve takım sonucu oyunda mevcut. Tarayıcı katmanında ayrı bir dört cihazlı ölüm/seyirci saha turu bekliyor. Replay koruması sıra/epoch bazlı. Tam sunucu hesabı, kalıcı ekonomiye aktarım, oda kaydını süreç yeniden başlatmasından sürdürme, co-op eşya bırakma ve uzun WAN testi açık.

[WebSocket](alpha4-coop-tests.json)

[Dört istemci soak](alpha4-soak.json) · [RTT ve yük verisi](alpha4-server-performance.json)
