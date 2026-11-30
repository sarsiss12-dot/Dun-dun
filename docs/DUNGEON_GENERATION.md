# Seed tabanlı mahzen

Kül Mahzeni sabit savaş ve sanat sahnesi olarak korunur. Prosedürel Keşif solo rotayı açar. Co-op odası kurarken Prosedürel oda seçilebilir. Boş seed yerelde kriptografik RNG ile seçilir. Co-op'ta sunucu seed'i belirler veya kurucu istemcinin geçerli seed önerisini kullanır.

`shared/world/dungeon.ts` 32 bit seed ve jeneratör sürümü 1 ile bir ana omurga ve üç yan oda üretir. Başlangıç, savaş, kavşak, elit ve çıkış ana güzergâhtır. Hazine, diken tuzağı ve mini haritada gösterilmeyen yan oda eklenir. Ana yol kilitle kesilmez. Hazine anahtarı başlangıç odasındadır. Yürünebilir koridorlar, kapı konumu, değişken oda çeperleri, iki iskelet ve kırılabilirler aynı tanımdan türetilir. Grafik doğrulayıcı çakışma, bağlantı ve anahtar sırasını denetler. En çok üç yeniden deneme sonrası sabit güvenli graph kullanılır. Checksum sürüm, seed, graph ve oynanış doğuş bilgilerini kapsar.

3D oda ve kısa koridorlar malzemeye göre gruplanmış taş sıraları, döşeme, tavan, kemer, meşale, kapı, kemik, kumaş ve ritüel geometrisiyle inşa edilir. Görünüm yaklaşık 21 m mekânsal bütçe ve en çok dört yerel meşale ışığı kullanır. Grafik culling sunucunun AI ve çarpışmasını etkilemez. Dünya değişiminde geometri, doku ve materyalleri sahne katmanı bırakır.

Anahtar, kapı, sandık, diken nabzı ve çıkış mevcut simülasyonda çalışır. Kapalı kapı hareketi, kamera hacmini ve vuruş görüş hattını keser. Açık kapı geçişe izin verir. Diken önce renk değiştirir ve sunucu tick’inde bir vuruş uygular. İlk formda rota düz zemindedir. Duvardan keşfedilen gerçek gizli kapı, çok katlı yerleşim, biyom mimarileri, koşullu boss odası ve uzun zincir sonraki P4/P6 kapsamıdır.


## Jeneratör V2
Uygulandı. Biyom, zorluk, yoğunluk ve 5–25 hedefli oda boyutu ayarları, yeniden birleşebilen yan rotalar, ağır saldırıyla kırılabilen gizli duvar ve üç telegraph türü. Normal/Uzun rotanın son kısımlarında Mezar Muhafızı çıkışı mühürler.
Kısmen uygulandı. İki düzlem arasında 1,10 m fiziksel fark ve ortak rampalar, kamera tavan testi ve ayrı ayak örneklemesi. Aynı XZ üzerinde birbiri üstüne oturan odalar, ayrı kat haritası filtreleri, gerçek merdiven basamakları, biyoma özgü ambiyans, kapı/rampa yol bulma ve uyuyan AI planlandı. Fiziksel Android ve geniş oda soak bekliyor.

## Jeneratör 3

**Uygulandı.** İki yükseklik arasındaki koridorlarda sekiz fiziksel taş basamak var. Render ve destek zemini aynı basamak fonksiyonunu kullanır. Kamera katı, merdiven tavanı ve basamakları hesaba katar. Açık rotalar ve son bilinen hedef için sınırlı kapı duyarlı graph araması var.

**Kısmen uygulandı veya planlandı.** Aynı XZ’de katlar, kat filtreli harita, oda içi kapsamlı pathfinding ve birden çok yeni boss açık.

## Alpha.8 · Jeneratör 6

Biyoma özgü yön ağırlıkları, yan oda türü öncelikleri ve oda içi sabit engeller seed ile üretilir. Kızıl Uçurum geçidinin yürünebilir yüzeyi, korkuluğu ve görsel uçurum içi çizimi ayrı tanımlanır. Eski 3/4/5 jeneratör aynı checksum’ı korur. Kalıcı dünya kendi jeneratör sürümünde kalır. [Biyom kanıtı](../reports/ALPHA8-BIOMES.md)
