# Alpha.12 · Saha testi kılavuzu (FIELD-001)

Durum: **saha bekliyor**. Bu fazda fiziksel Android, kurulu PWA veya WAN testi yapılmadı. Hiçbir madde sahada “doğrulandı” sayılmaz.

Hazırlık: aynı sürüm (`/health` → `version=0.1.0-alpha.12`, `protocol=7`), iki telefon ve yatay ekran. Canlı Render bu fazda değiştirilmedi. Test için ayrı bir dağıtım ya da yerel ağ kullanılmalı.

1. **Yetenek**: her iki telefonda öğretmenden iki aktif öğren. Z/X'e otomatik girdiğini, dolu yuvada “değiştir” onayını ve dungeon'da dokununca sayacı gör.
2. **D payı**: biri hasar versin, biri yalnız şifa/koruma yapsın, biri AFK kalsın (3 kişi varsa). Altın satırında “payın +N (K kişi)” ve AFK oyuncuda “pay yok” nedenini kontrol et. Sefer sonu ilk alan eşya sahipliği değişmemeli.
3. **AI**: tank vursun, şifacı arkada iyileştirsin. Düşmanların tanka döndüğünü ve okçuların arka hatta kaldığını gözle. Bir oyuncu koridordan çıksın; düşmanın son görülen yere gidip iki nokta yokladığını izle.
4. **Boss**: derinlik 11+ dünyada Muhafız çizgisi, Efendi havuzu ve Başrahip mühürü. İşaret okunuyor mu, mühür vurularak kırılıyor mu?
5. **Karşılaştırma**: tüccarda bir silaha dokun. Kart yeşil/kırmızı ve sayı ile okunuyor mu?
6. **Yeniden bağlanma**: dungeon'da Wi-Fi'yi 5 sn kapat. Yuvalar, cooldown ve altın korunmalı.
7. **Performans**: düşük profilde 10 dk koridor ve boss. Cihaz modeli, tarayıcı, profil, sıcaklık hissi ve FPS göstergesi raporlanır.

Tanılama paketinde secret bulunmamalı. Yalnız sürüm, protokol, profil, cihaz ve tarayıcı bilgisi.
