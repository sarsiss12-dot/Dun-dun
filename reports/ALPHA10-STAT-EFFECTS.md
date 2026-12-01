# Alpha.10 · Altı statın gerçek etkisi

## Denetim sonucu

Alpha.9'da eğitim kartı Çeviklik ve Algı için "özet değerler sabit" gösteriyordu. Kod denetimi bunun eksik etki olduğunu doğruladı. `dexterity` ve `perception` yalnız stat listesinde, affix tablosunda ve arayüz etiketlerinde geçiyordu. `statsFor`, `configureCharacter`, simülasyon, algı veya yetenek kodunda okunmuyordu. Bu iki stata harcanan SP oyunda hiçbir şey değiştirmiyordu.

Dayanıklılık kartındaki "Duruş" değeri de simülasyona bağlı değildi. Sendeleme eşiği herkes için sabit 55'ti. Kart yanlış bir artış gösteriyordu.

## Uygulanan etkiler

Bütün yeni etkiler sınırlıdır. Taban stat 5 olan her karakterde değerler Alpha.9 ile aynı kalır. Çeviklik ve Algı 15'te tavana ulaşır (`STAT_SOFT_CAP`). Rastgele kritik, saldırı hızı veya genel hasar artışı eklenmedi.

| Stat | Doğrudan türetilen değer | Simülasyonda kullanıldığı yer | 5 → 6 | 5 → 10 | 5 → 15 |
| --- | --- | --- | --- | --- | --- |
| Güç | Fiziksel hasar çarpanı, taşıma eşiği | Yakın/menzilli fiziksel vuruş ve fiziksel yetenek hasarı; yük → hareket ve kaçınma çarpanı | 1 → 1,045; 15 → 18 kg | 1,225; 30 kg | 1,45; 45 kg |
| Çeviklik **(yeni)** | Kaçınma mesafesi çarpanı, kaçınma stamina bedeli | Dodge hareketi ve dodge/yay iptali stamina kontrolü | 1 → 1,015; 26 → 25,7 | 1,075; 24,4 | 1,15; 22,9 |
| Dayanıklılık | Can, stamina, stamina yenilenmesi, fiziksel savunma, duruş | Duruş artık gerçek sendeleme eşiği **(düzeltildi)** | 116 → 120 can; 55 → 57 duruş | 136 can; 65 | 156 can; 75 |
| Zekâ | Mana, büyü hasarı çarpanı | Manalı yetenekler | 44 → 50 mana; 1,055 | 74; 1,275 | 104; 1,55 |
| İrade | Büyü savunması, mana yenilenmesi | Büyü mermisi hasar azaltma, mana yenilenmesi | 1 → 1,2; 0,175 → 0,19 | 2; 0,25 | 3; 0,325 |
| Algı **(yeni)** | Yay/arbalet hasarı, tuzak hasarı azaltma, düzenek sezme | Oyuncu oku/arbalet oku, tuzak vuruşu, istemci uyarısı | 1 → 1,02; %0 → %3 | 1,1; %15; 3,9 m | 1,2; %30; 5,4 m |

Algı 7 ve üstünde her ırk açılmamış tuzak veya gizli geçidi kısa mesafede sezer ve "Algı · Yakında bir düzenek ya da gizli geçit seziyorsun." uyarısını görür. Elf ve cüce ırk sezgileri önceliğini korur. Uyarı keşfedilmemiş odanın içeriğini veya düşman konumunu göstermez.

## Kararların gerekçesi

- **Çeviklik:** [Oyun tasarımı](../docs/GAME_DESIGN.md) dodge kalitesini ırk, sınıf, ağırlık ve taşıma kapasitesine bağlar. Çeviklik aynı sistemin ince ayarı oldu. Kaçınma pencereleri (4–20 tick) değişmedi, böylece zamanlama becerisi aynı kalır.
- **Algı:** Tasarım tuzak ve gizli geçit algısını ırklara verir. Algı bunları ırktan bağımsız ve daha kısa mesafede açar. Menzilli hasar katkısı okçu dallarına stat seçimi sunar, yakın dövüşe etki etmez.
- **Dayanıklılık / duruş:** Kartın gösterdiği değer gerçek eşik oldu. Taban 55 aynı kaldı.

## Eğitim kartı

Her kart gerçek `statsFor` farkını önce → sonra olarak gösterir. Yeni satırlar: "Kaçınma mesafesi çarpanı", "Kaçınma stamina bedeli", "Yay/arbalet hasarı çarpanı", "Tuzak hasarı azaltma", "Düzenek sezme mesafesi". Kartın altında statın dolaylı etkisini anlatan kısa bir not ve "Bedel: 1 SP, yalnız Abyss eğitmeninde." satırı var. 15 üstündeki Çeviklik/Algı puanı için kart "Bu artışta özet değerler sabit" der.

## Kanıt

- Birim testleri `tests/alpha10-balance.test.ts`: altı statın her biri 5 → 6'da en az bir türetilen değeri değiştirir. Taban karakter değişmez. 15 tavanı. Gerçek simülasyonda Çeviklik 10 dodge'u daha uzağa ve daha az staminayla yapar. Algı 15 aynı tuzak vuruşundan daha az hasar alır. Dayanıklılık 10 aynı duruş hasarında sendelemez, 5 sendeler.
- Tarayıcı: `node tests/alpha10-stat-ui.mjs` üretim build'inde eğitim kartlarını açar, altı kartın gerçek önce/sonra değerini doğrular, Algı'ya çift dokunuşta tek SP harcandığını kaydeder. Sonuç [alpha10-stat-ui.json](alpha10-stat-ui.json), görüntüler [screenshots-alpha10](screenshots-alpha10/).
- Kayıt uyumluluğu: eski kayıtlarda statlar zaten vardı. Yeni aktör alanları (`dodgeCost`, `rangedScale`, `trapWard`, `postureLimit`) checkpoint'in isteğe bağlı alanlarına eklendi. Alanı olmayan eski checkpoint eski davranışla devam eder. Çevrimiçi `train` işlemi değişmedi.

## Açık

Affix ile gelen Çeviklik/Algı aynı formülü kullanır ve aynı tavana tabidir. İnsan oyuncunun Çeviklik/Algı'yı değerli bulup bulmadığı saha sorusudur. Okçu dalının Algı ile güç eğrisi tam rota matrisinde ayrıca ölçülmedi.
