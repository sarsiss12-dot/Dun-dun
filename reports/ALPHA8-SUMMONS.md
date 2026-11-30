# Alpha.8 · Otoriter yoldaşlar

| Yetkinlik | Oyunda görülen aktör | Sınır ve bedel |
| --- | --- | --- |
| Kemik Mührü | İskelet | Bir aktör, bir ruh ve mana |
| Mezar Emireri | Ağır muhafız | Bir aktör, iki ruh ve mana |
| İlik Sürüsü | Küçük kemik yaratıkları | En çok üç aktör, iki ruh ve mana |
| İzciyi Çağır | Canlı yoldaş | Bir aktör ve stamina |

Sunucu uygun konumu aynı katta, sağlam zemin ve engel dışında seçer. Dostlar sahibini izler ve görüşteki düşmana karşı savaşır. Sahip başına üç, sahne toplamında on iki çağrı sınırı var. Can, uzaklık, süre ve sahip kaybı aktörü kaldırır. Çağrılar kendi başına XP veya ganimet kaynağı oluşturmaz. Geçerli düşman ölümü sahibine bir kez yazılır. Çürümenin Efendisi farklı tarafta iki düşman çağırabilir. [Kural ve profil](../shared/combat/summons.ts)

Dört WebSocket istemcisi aynı yoldaşı ve graph checksum’ını gördü. Konuk ve yoldaş sahibi bağlantılarını ayrı ayrı kesip aynı çağrı kimliği ile döndü. Yerel kayıt testleri çağrı türlerini geri yükler, sahte sahiplik ve maksimumları denetler. Üretim tarayıcısı dört yeteneği kayıtlı test karakteriyle normal oyun girdisinden kullandı. Bekletme komutu ve özel çağrı animasyon seti açık. [Dört istemci](alpha8-summon-coop.json) · [Üretim tarayıcısı](alpha8-summon-browser.json) · [Görseller](screenshots-alpha8/summons/) · [İzci WebM](alpha8-summon-hound.webm)
