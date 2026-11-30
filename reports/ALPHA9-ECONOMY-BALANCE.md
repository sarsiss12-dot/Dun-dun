# Alpha.9 · Tam sefer dengesi

Seed 23, 91 ve 134 ile üç kök, iki bot stili ve 1/2/4 kişilik takımlar kullanıldı. Botlar Abyss portalına yürür, hazır olur, gerçek grafiğin odalarına ilerler, kapı/anahtar, hazine ve boss ile etkileşir, sonucu SQLite checkpoint üzerinden uygular. Sonraki sefere başlamadan önce sarf fazlasını depolar, tamiri ve sınıf/skill seçeneklerini mevcut ekonomi kurallarıyla işler. Tam sonucu ikinci kez yazma her tamamlanan denemede reddedildi. Başarı derinliği artırdı, ölüm artırmadı.

| Grup | Başarı | Yenilgi | Bot zaman aşımı | En yüksek tamamlanan derinlik | Oyuncu başı elde kalan altın p10 / medyan / p90 |
| ---: | ---: | ---: | ---: | ---: | --- |
| 1 | 0 | 19 | 2 | 0 | 3 / 8 / 21 |
| 2 | 1 | 16 | 2 | 1 | 0 / 17 / 42 |
| 4 | 14 | 1 | 3 | 7 | 0 / 21 / 84 |

58 deneme ve 51 otoriter terminal sonuç kaydedildi. Bot ilerleme göstermediğinde deneme zaman aşımına uğradı ve sonuç işlemi uygulanmadı. Bu otomasyonda solo botlar rotayı bitiremedi. İnsan başarısı için oran çıkarılmaz. Dört kişide sefer geliri arttı ve aynı grupta sıfır altın alan üyeler oldu. Tamir nedeniyle mekanik tıkanma gözlenmedi. 400 altınlık ilk çanta yükseltmesi örnekte alınmadı. İlk hedef, aynı üç seed’de insan oyuncuların tamir ve sarf sonrası biriktirdiği altını ölçmek. Çanta eşiğini ve ortak ganimet kuralını bu veriyle yeniden değerlendirmek gerekir. Seviye 30, tam derinlik 10 ve oyuncu becerisi farkları açık. Altın bölüşümü, çanta fiyatı ve ödül kuralları korundu.

İlk geniş koşuda bot biriken sarfı depoya koymadan portala gitti ve gerçek sarf sınırı başlatmayı reddetti. Başarılı tekrar, mevcut depo işlemiyle önce fazlayı bıraktı. [Tam sefer verisi](alpha9-full-routes.json) · [Bot ve yöntem](../tests/alpha9-full-routes.mjs) · [Ayrı karşılaşma ölçümü](alpha9-economy-balance.json)
