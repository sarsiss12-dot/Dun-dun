# Alpha.8 · Ekonomi ve denge

Yerel tüccar, depo ve sefer çantasında 1–N miktarı seçilir. Dolu çanta uyumlu miktarı aynı hedef yığına alabilir. Tek zemin eşyası ilk geçerli etkileşimde sahiplenilir. Bitmiş sefer başarıda yeni altının tamamını, kayıpta aşağı yuvarlanmış yarısını yazmaya devam eder. Bakiye ve eşya kimliği testleri SQLite ve gerçek PostgreSQL’de çalıştı. [İşlem kanıtı](ALPHA8-PERSISTENCE.md)

270 seed’li karşılaşma örneği, 1/2/4 oyuncu, üç kök, üç seed ve 1–10 derinlikte ortak savaş, ganimet, mağaza ve `settle` kurallarını kullanır. Her örnek geçerli jeneratör odasına yerleştirilir. Botlar taktik savunma veya düz saldırı uygular. Bu ölçümde odalar arası gezinti ve seferin tamamlama kapısı yerine karşılaşma sonu kullanılır. Başarı oranı tüm sefer başarı oranını temsil etmez. Test, başarısız örnek sonrasında da seçilmiş sonraki derinliği ölçer.

| Oyuncu | Başarılı karşılaşma | İlk oyuncu yeni altın medyanı | İlk oyuncu tamir medyanı |
| --- | ---: | ---: | ---: |
| 1 | %80,0 | 9 | 2 |
| 2 | %93,3 | 0 | 0 |
| 4 | %95,6 | 0 | 0 |

Sıfır dayanıklılık nedeniyle ölçülen kalıcı tıkanma yok. Bu tek karşılaşma örneklerinde ilk oyuncu 400 altınlık çantaya erişmedi. Paylaşılan ganimet ilk ulaşanlar arasında dağıldığı için grup başarısı, aynı gezginin gelirini otomatik artırmıyor. Tam rota, çanta erişimi ve sınıf/rarity dengelemesi için ilerleme ölçümü gerekir. Bu koşunun ardından çanta fiyatları ve ana ödül politikası korunuyor. [Ham sonuç](alpha8-economy-balance.json) · [Yöntem ve botlar](../tests/alpha8-economy-balance.mjs)
