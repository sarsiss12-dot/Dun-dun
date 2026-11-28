# Ekonomi ve çanta

## Uygulandı

Yerel Abyss tüccarı sarf ve ekipman satar. Bazı kalemler tamamlanan ilk derinlikten sonra açılır. Satış fiyatı alışın aşağı yuvarlanmış %38’idir. Altı kapasite 6/10/14/18/24/30, fiyatları 0/400/1.200/3.000/7.500/15.000 altındır. Yeni çanta kuşanınca eski çanta envantere döner. Kapasite aşan takas reddedilir. Kuşanılan eşya yuva kullanmaz. Hareket ve dodge, ekipman ağırlığından etkilenir.

Sargı, küçük can ve mana iksiri, stamina iksiri, panzehir ve lanet giderme parşömeni kullanım animasyonu boyunca eylemi sınırlar. Kullanım başında eşya harcanır. Darbe ile kesilirse eşya geri gelmez. Başlangıç sarf sınırı 3, İnsan için 4. Bir sarf örneği bir yuva kullanır. Seferde yerdeki eşya ID’sini korur, dolu çanta eşyayı yere bırakır ve sefer sonunda yerdeki eşya kaybolur.

Yerel demirci tamir maliyetini aşınmaya göre hesaplar. Ana silah aktif saldırıyla aşınır. Silah/kalkan/gövde yükseltmesi yerel işlem ile +3’e kadar gider. Silah rütbesi hasarı, gövde rütbesi fiziksel savunmayı etkiler. Harcama ile ekipman güncellemesi aynı IndexedDB işlemi içindedir.

## Kısmen uygulandı

Katalog sıradan, yaygın olmayan ve nadir eşya verisini kullanır. Rastgele özellikli ganimet, geniş katalog ve kalkan rütbesinin blok etkisi açık. Ortak depo yerel profil boyunca ortaktır. Sunucuda doğrulanmış XP/SP ile sefer altını ayrı tutulur.

## Planlandı

Çevrimiçi envanter, üretim, sarf, eşya bırakma ve ticaret. Takasta ev sahibi denetimi yerine sunucu sahiplik/kapsam kontrolü, çift onay, “teklif değişince ikisi de sıfırlanır”, kapasite/bakiye, işlem idempotency ve atomik yer değiştirme uygulanmalıdır. XP/SP değişim konusu olamaz.

## Bloke

Canlı kalıcı çevrimiçi ticaret için yetkili kalıcı depo ve birden fazla oturumla işlem doğrulaması gerekir. Geçici misafir modunda ticaret açık değildir.
