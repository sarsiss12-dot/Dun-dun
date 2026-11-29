# Alpha.6 dungeon ve düşmanlar

Jeneratör 4, iki katlı seçenekte giriş salonu ile aynı XZ’de 5,4 m yukarıda ayrı hazine odası üretir. 27 basamak ve ayrı tavan/zemin, alt ve üst oyuncuyu ayırır. Harita aktif katı, elle başka katı ve merdiven yerini gösterir. Gizli oda keşif şartı korunur. Görsel chunks yükseklik ve uzaklıkla seçilir. Üç kaydedilmiş v3 checksum Alpha.5 ile aynıdır.

2.000 tek katlı ve 2.000 çeşitli iki katlı harita üretimi otomasyonda doğrulandı. Test alt kat hareketini, çıkışı, inişi, oda seçiminde yüksekliği ve kamera tavanını çalıştırdı. Üretim Chromium görüntüsünde sabit başlangıç konumu kullanıldı ve oyuncu sonrasında gerçek hareket girdisiyle basamak tırmandı. Çevrimiçi sürüm ve checksum sunucu tarafından taşınır.

Düşmanlar yakın engelin çevresinde cache’li yön, görüş konisi, son görülme konumu, koşu/sprint/savaş duyusu kullanır. Durağan Sürüngen Halkı ve Haydut örtüsü algıyı etkiler. İskelet okçu/büyücü artık fiziksel mermi kullanır. Kat haritasında takım işareti, genelleştirilmiş navmesh, ileri taktikler, yeni düşman modelleri ve yeni bosslar açık. Mezar Muhafızı mevcut davranışları ve yeni rol ganimeti ile korunur.

[Basamak](screenshots-alpha6/rpg/14-stacked-stair.png) · [Üst kat ve harita](screenshots-alpha6/rpg/15-upper-floor-map.png) · [Graph testleri](../tests/dungeon.test.ts)
