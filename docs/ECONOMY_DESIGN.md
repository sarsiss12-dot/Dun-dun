# Ekonomi ve çanta

## Uygulandı

Yerel Abyss tüccarı sarf ve ekipman satar. Bazı kalemler tamamlanan ilk derinlikten sonra açılır. Satış fiyatı alışın aşağı yuvarlanmış %38’idir. Altı kapasite 6/10/14/18/24/30, fiyatları 0/400/1.200/3.000/7.500/15.000 altındır. Yeni çanta kuşanınca eski çanta envantere döner. Kapasite aşan takas reddedilir. Kuşanılan eşya yuva kullanmaz. Hareket ve dodge, ekipman ağırlığından etkilenir.

Sargı, küçük can ve mana iksiri, stamina iksiri, panzehir ve lanet giderme parşömeni kullanım animasyonu boyunca eylemi sınırlar. Kullanım başında eşya harcanır. Darbe ile kesilirse eşya geri gelmez. Başlangıç sarf sınırı 3, İnsan için 4. Bir sarf örneği bir yuva kullanır. Seferde yerdeki eşya ID’sini korur, dolu çanta eşyayı yere bırakır ve sefer sonunda yerdeki eşya kaybolur.

Yerel demirci tamir maliyetini aşınmaya göre hesaplar. Ana silah aktif saldırıyla aşınır. Silah/kalkan/gövde yükseltmesi yerel işlem ile +3’e kadar gider. Silah rütbesi hasarı, gövde rütbesi fiziksel savunmayı etkiler. Harcama ile ekipman güncellemesi aynı IndexedDB işlemi içindedir.

## Alpha.6 online otorite

SQLite şema 3 karakter, ekipman ve 100 yuvalı hesap deposu için benzersiz eşya konumu tutar. Tüccar, demirci, depo, eğitim ve sınıf gelişimine yalnızca doğrulanmış oyuncu istasyon çevresindeyken erişebilir. Sefer çantası, sarf, mermi ve yere bırakılan nesneler oda simülasyonu ve journal tarafından yönetilir.

Takas davetini kabul eden iki gezgin eşya ve altın teklif eder. Teklif değişirse iki onay silinir. İşlem resmileşene kadar eşyalar ayrı takasa veya istasyon işlemine giremez. Bakiye ve kapasite iki taraf için yeniden denetlenir. Eşya ve altın transferi ile idempotency makbuzu tek SQL işlemine girer. XP/SP işleme giremez. Bağlantı kopunca tamamlanmamış teklif iptal edilir. Süreç yeniden başlamasında commit edilmiş işlem sonucu korunur.

## Kısmen uygulandı veya planlandı

Yay, arbalet, iki mühimmat ve farklı koruyucu giyim yuvaları eklendi. Rol ve seed bazlı rastgele düşüş tabloları kullanılır. Rastgele ekipman affix’leri, üst nadirlik kademeleri, miktar tabanlı stack, daha geniş silah kataloğu ve ekonomik uzun dönem dengelemesi açık.

## Bloke

Yetkili production deposu yokken doğrulanmış online ekonomi ve takas devre dışıdır. SQLite entegrasyon doğrulaması geçici yerel test sunucusunda yapıldı.

## Alpha.7 · Yığın ve nitelik

Ok 25, arbalet oku 20 birim. Sarflar türe göre iki–beş birim. Ekipman yığınlanmaz. Envanter sınırı slot, sefere götürülen sarf sınırı birim sayar. İnsan dört, diğer ırklar üç sarf götürebilir. Mühimmat ayrı tutulur. Yerel ve çevrimiçi işlemler toplama/bölme yardımcılarını paylaşır. Bölünen yığın yeni instance kimliği alır. Birleşen yığının hedef kimliği korunur. Çevrimiçi takas iki karakterin kopyası hazırlanıp koşullar sağlanınca tek SQL transaction’da yazılır. Yerel arayüzde tek birim veya tam deste seçenekleri vardır.

Derinlik ve ganimet olayından deterministik beş nadirlik ve en çok üç özellik üretilir. Efsanevi derinlik 5’ten önce çıkmaz. Aynı olay ve sefer seed’i tekrar okunduğunda özellikler değişmez. Yeni nitelik alana idempotent olarak yerleşir. Uzun dönem ekonomi denge simülasyonu ve materyal yığınlarının kapsamı açıktır.

## Alpha.8 · Miktar ve karşılaşma ölçümü

Yerel tüccar, depo ve sefer çantası miktar seçer. Uyumlu yığın tam çantada hedef kimliğini koruyarak birleşebilir. Aynı zemin eşyasına ilk geçerli etkileşim alındıktan sonra kalan oyuncular başka bir kopya alamaz. PostgreSQL ve SQLite aynı takas/makbuz sözleşmesini uygular. Üç seed ve 1/2/4 oyuncu ile derinlik 1–10 karşılaşmaları ölçüldü. Tam sefer gezintisi, mağaza belirsizliği ve seviyeye 30’a doğal ilerleme ayrıca ölçülmeli. [Denge sonuçları](../reports/ALPHA8-ECONOMY-BALANCE.md)

## Alpha.9

Alım, satış, depo, kuşanma ve takas eski işlem kurallarını sürdürür. Satış ve çantadan bırakma açık ikinci onay gerektirir. Stack ve boş yuva görünümü gerçek item ve kapasiteyi kullanır. Alfa 9 tam rota botu ortak Abyss portalından başlayıp gerçek Room ve SQLite sonuç işlemlerini ölçer. Bot sınırlamaları denge raporundadır.

## Alpha.10

Gezgin çantası 320 g (önceki 400). Diğer çantalar ve fiyatlar aynı. Fiyat geçersiz kılmaları `shared/combat/tuning.ts` profilindedir. Altın ilk alanındır. Çevrimiçi partide toplayan kişi ve henüz altın almamış takım arkadaşları bildirimde görünür. Parti/yakın bölüşüm yalnız deney bayrağıdır ve kullanıcı onayı bekler. [Ekonomi ölçümü](../reports/ALPHA10-ECONOMY.md)

## Alpha.12 · D ödülü varsayılan ve harcayan bot
Kullanıcı D seçeneğini açıkça onayladı. `alpha12` profilinde parti altını ve kill XP'si son 20 sn katkıya göre bölünür:
- Katkı: gerçek hasar, etkili şifa, koruma ve diriltme.
- Kural sefer başında kilitlenir ve checkpoint'e yazılır. Eski seferler eski kuralla biter.
- İlk alan item sahipliği, 50/100 sonuç kuralı ve Run ID transaction'ı değişmedi.
- AFK pay almaz. Yoldaş katkısı sahibine bir kez yazılır.

Bot (`ABYSS_PREP=alpha12`) yalnız gerçek tüccar, kuşanma, satış, demirci ve eğitim işlemleriyle harcar. Ekipmanı oyuncunun gördüğü `compareItem` ölçümüyle seçer ve onarım/sarf rezervi tutar. Ayrıntı: [Alpha.12 denge](../reports/ALPHA12-BALANCE.md), [parti ödülü](../reports/ALPHA12-PARTY-REWARDS.md).

