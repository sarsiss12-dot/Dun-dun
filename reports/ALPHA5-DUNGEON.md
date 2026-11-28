# Alpha.5 dungeon

Jeneratör sürüm 3. Daha önce eğim kullanılan geçitte, iki fiziksel yükseklik sekiz adet yaklaşık 13,75 cm taş basamak ve iniş sahanlığıyla bağlanır. Render, ayak/zemin desteği ve kamera çarpışması ortak geometri metadatasına dayanır. Mevcut üç biyom, üç tuzak, gizli oda ve Mezar Muhafızı korunur. Güvenli fazda yakından etkileşim tuzağı kapatır. Otoriter durum diğer oyunculara yayılır.

Düşman görüşünü kaybederse kısa süre son bilinen konuma gider. Graph geçitleri kapalı kapıyı ve gizli duvarı atlar. Rota kısa bütçeli ve yeniden hesaplama aralığıyla çalışır. Tam oda içi engel navigasyonu, üst üste fiziki katlar, kat filtreli harita ve yeni boss açık.

Birim testleri iki grupta toplam 2.000 seed çalıştırır, merdiveni iki yönde geçer ve tuzağı kapattıktan sonra diğer aktörün canını karşılaştırır. Ortak Abyss production testinde dört istemci aynı dungeon checksum’ını gördü. [Basamak ekranı](screenshots-alpha5/expedition/03-stone-stair.png) · [Eşzamanlı dungeon](screenshots-alpha5/expedition/12-coop-dungeon-network.png)
