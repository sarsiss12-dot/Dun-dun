# Alpha.12 · Hedefli denge ve ekipman kullanan bot (BAL-007)

**Bu sayfadaki bütün sonuçlar bot sonuçlarıdır. İnsan başarısı değildir.** Bot politikası v3 tactical, ırk İnsan, gerçek Room, portal, SQLite ekonomisi ve terminal checkpoint. Komut: `node tests/alpha10-routes.mjs`. Ham JSON: `alpha12-raw/balance-*.json`.

## Harcayan bot (`ABYSS_PREP=alpha12`)
Bot yalnız gerçek işlemleri kullanır: tüccardan alım, kuşanma, satış, demircide yükseltme ve eğitim (SP). Alpha.10 hazırlığı (onarım, yedek satışı, çanta, sarf ve çiftçi kalkanı) aynen önce çalışır.

**Ekipman**
- Aday, oyuncunun gördüğü `compareItem` ölçümüyle puanlanır. Değer, ölçülen satırların ağırlıklı farkıdır; değer/fiyat oranı en iyi olan alınır.
- Kökün yakın dövüş silah hattı:
  - Çiftçi: mızrak, topuz, uzun kılıç, çekiç.
  - Serseri: kılıç, uzun kılıç, balta, topuz.
  - Öğrenci: savaş asası, rün asası.
- Menzilli silah alınmaz, çünkü bot yakın dövüşür. Sol el yalnız Çiftçi'de.
- Onarım ve sarf için `70 + 6×derinlik` (en çok 190) altın rezervi bırakılır.
- Değiştirilen parça tüccara satılır. Başlangıç silahlarının satış değeri yoktur, bunlar tutulur.

**Yükseltme**
- Sağ el, gövde ve sol el, rütbe 3'e kadar (60/120/180 g) yükseltilir.
- Silah rütbesi fiziksel hasarı +%8, gövde rütbesi savunmayı +0,65 artırır.

**SP**
- Bir sonraki öğrenilmemiş teknik için SP ayrılır. Kalan SP kökün birincil statına gider, o stat tavana ulaşınca sıradakine geçilir:
  - Çiftçi: Dayanıklılık → Güç → İrade.
  - Serseri: Çeviklik (15) → Güç → Dayanıklılık.
  - Öğrenci: Zekâ → İrade → Dayanıklılık.
- Çeviklik ve Algı tavanı 15 korunur.

Her alım, yükseltme ve eğitilen stat sefer kaydının `prep` alanına yazılır (`bought`, `upgrades`, `trained`, `kept`).

## 1) Uzun doğal ilerleme: eski ve yeni bot
Ayarlar: solo, seed 23 ve 91, üç kök, zincir başına 150 sefer, derinlik sınırı 200. Profil `alpha12`, aynı seed ve config. Zincir ilk `bot-stall`'da durur.

| Kök | Bot | Sefer | Başarı | Ölüm | En derin (23 / 91) | Seviye | Ekipman g | Yükseltme g | Eğitilen SP | Son altın (23 / 91) |
|---|---|---|---|---|---|---|---|---|---|---|
| Çiftçi | eski (alpha10 hazırlık) | 300 | 14 (%5) | 286 | 8 / 6 | 38 / 41 | 76 | 0 | 0 | 3 471 / 4 399 |
| Çiftçi | **yeni** | 159 | 139 (%87) | 18 | 124 / 15* | 70 / 20 | 575 | 2 220 | 132 | 15 287 / 1 173 |
| Öğrenci | eski | 300 | 33 (%11) | 267 | 23 / 10 | 49 / 53 | 0 | 0 | 0 | 1 631 / 10 740 |
| Öğrenci | **yeni** | 300 | 271 (%90) | 29 | 136 / 135 | 73 / 73 | 406 | 1 440 | 234 | 23 567 / 23 352 |
| Serseri | eski | 300 | 2 (%1) | 298 | 1 / 1 | 12 / 18 | 0 | 0 | 0 | 1 / 22 |
| Serseri | **yeni** | 156 | 3 (%2) | 152 | 1 / 2 | 17 / 7 | 51 | 0 | 15 | 15 / 122 |

\* Seed 91 Çiftçi zinciri derinlik 16'da kapıda `bot-stall` ile durdu. Bu, botun kapı kuyruğu sınırıdır.

**Bulgular**
- Alpha.11'deki “derinlik 24'te Öğrenci 11 129 g biriktiriyor” gözlemi eski botla yeniden üretildi: seed 91'de 10 740 g, derinlik 10.
- Fark esas olarak **eğitilmemiş SP**'den geliyor. Eski bot SP'yi yalnız tekniklere harcıyordu. Yeni bot birincil statı ve can havuzunu büyütüyor, silah ve gövdeyi rütbe 3'e çıkarıyor.
- **Para yutağı eksik.** Yeni bot bile ölçülebilir her yükseltmeyi ~1–2 bin altınla bitiriyor ve sonra 15–23 bin altın biriktiriyor.
  - Tüccar stoğu derinlik 2'den sonra büyümüyor.
  - Halka, tılsım ve kolye affix etkisi `compareItem` ölçümüne girmiyor, bu yüzden bot bunları satın almıyor. Miğfer, omuz ve diz gibi ağır parçaların hareket cezası korumadan ağır basıyor.
  - Bu bir tasarım bulgusu: derin stok, rütbe 4+ veya başka bir yutak gerekiyor. Bu fazda fiyat ve stok değiştirilmedi.
- **Serseri bot zinciri derinlik 1–2'de takılı kalıyor** (Alpha.11'de de 3/26 idi). Ekipman almak bunu çözmüyor. Bu bot politikası ile kök kitinin birleşimi. Gölge Adımı'nı sırf bot yüzdesine göre büyütmedik.
- Derinlik 100 tavanından sonra seviye 70+ ve tam yükseltilmiş botlar %87–90 başarıyla ilerliyor. Geç oyun zorluğu insan oyunuyla ölçülmeden değiştirilmedi.

## 2) AI ve boss varyantı ablasyonu (aynı uzun solo, yeni bot)

| Kol | Çiftçi | Öğrenci | Serseri |
|---|---|---|---|
| `alpha12` (AI + boss varyantı) | 139 / 159 | 271 / 300 | 3 / 156 |
| `alpha12`, `ABYSS_AI12=0` (yalnız boss varyantı) | 139 / 162 | 272 / 300 | 3 / 183 |
| `alpha11` (ikisi de yok) | 63 / 78** | 277 / 300 | 3 / 183 |

\*\* `alpha11` Çiftçi zinciri seed 23'te 56. seferde, derinlik 48'de `bot-stall` ile durdu. Başarı oranı %81, öteki kollarda %86–87.

- Tehdit, arka hat ve arama solo bot başarısını ölçülebilir biçimde değiştirmedi (±1 sefer). Bu beklenen sonuç: solo'da hedef seçilecek ikinci bir oyuncu yok.
- Derinlik 11/21/31 boss varyantları tam yükseltilmiş bot için ±%1 fark yarattı. Senaryolu tepki ölçümü [boss raporunda](ALPHA12-BOSSES.md).
- Serseri, AI kapalıyken 183 sefer, açıkken 156 sefer çalıştı. Fark zincirin stall ile erken bitmesinden geliyor; başarı ikisinde de 3.

## 3) Kısa zincir A/B (derinlik ≤14, seed 23/91, solo + ikili, zincir başına 6 sefer)

| Kol | Solo başarı | İkili başarı | Solo altın p10 / medyan / p90 |
|---|---|---|---|
| eski bot, `alpha12` | 21 / 36 | 5 / 10 | 14 / 124 / 190 |
| yeni bot, `alpha12` | 22 / 36 (1 zaman aşımı) | 5 / 10 | 17 / 124 / 190 |
| yeni bot, AI kapalı | 21 / 36 | 7 / 12 | 24 / 125 / 198 |
| yeni bot, `alpha11` | 21 / 36 | 7 / 12 | 24 / 125 / 198 |

İlk 6 derinlikte altın kıt. Yeni bot nadiren harcama yapabiliyor, bu yüzden fark küçük. `alpha11` ve `alpha12`+AI kapalı solo kolları birebir aynı: solo'da D bölüşümü etkisiz ve derinlik 11'e ulaşılmıyor. Bu, eski kuralların korunduğunun bir kanıtıdır.

## 4) D ödülü: parti A/B (seed 7/58/211, 2–4 kişi, zincir başına 8 sefer, yeni bot)
Başarı tamamlanan seferler üzerinden hesaplandı. Zaman aşımı ve stall ayrı sayıldı.

| Kol | Grup | Sefer | Başarı | Zaman aşımı / stall | Kişi başı altın p10 / medyan / p90 | Sıfır altın payı | Ölüm/sefer |
|---|---|---|---|---|---|---|---|
| **D (varsayılan)** | 2 | 20 | 13 (%68) | 1 / 1 | 19 / 65 / 90 | %0 | 0,84 |
| | 3 | 16 | 13 (%93) | 2 / 2 | 44 / 60 / 74 | %0 | 0,86 |
| | 4 | 19 | 17 (%94) | 1 / 1 | 30 / 60 / 77 | %0 | 1,72 |
| İlk alan + son vuruş | 2 | 17 | 8 (%57) | 3 / 2 | 10 / 39 / 87 | %3,6 | 0,93 |
| | 3 | 15 | 12 (%92) | 2 / 2 | 0 / 57 / 135 | %12,8 | 0,46 |
| | 4 | 17 | 13 (%87) | 2 / 2 | 0 / 35 / 109 | %18,3 | 1,07 |
| D + bir AFK oyuncu | 2 | 24 | 4 (%17) | 0 / 0 | 0 / 12 / 53 | %50 | 1,88 |
| | 3 | 23 | 6 (%27) | 1 / 1 | 0 / 26 / 90 | %33 | 3,00 |
| | 4 | 15 | 6 (%46) | 2 / 1 | 0 / 24 / 70 | %25 | 3,31 |
| `alpha11` (ilk alan, eski AI) | 2 | 22 | 13 (%65) | 2 / 2 | 7 / 30 / 130 | %10 | 0,90 |
| | 3 | 19 | 13 (%72) | 1 / 0 | 4 / 48 / 108 | %7,4 | 1,72 |
| | 4 | 20 | 17 (%90) | 1 / 1 | 0 / 39 / 109 | %15,8 | 1,37 |

**Bulgular**
- D, 2–4 kişide sıfır altın alan oyuncu oranını %4–18'den %0'a indiriyor. Medyan yükseliyor, p90 düşüyor, yani dağılım daha eşit.
- AFK oyuncu 62 oyuncu-seferin hiçbirinde altın almadı (toplam 0). AFK kolundaki sıfır pay tamamen AFK oyuncudan geliyor.
- AFK oyuncu partiyi ağır biçimde zorluyor (başarı %17–46). Takviye ve ölçek AFK'yı hâlâ tam üye sayıyor. Bu bir açık iş: AFK'ya göre ölçek uyarlaması yapılmadı.
- 3–4 kişide `alpha12` ile `alpha11` arasındaki başarı farkının bir kısmı yeni AI'dan gelebilir (tank tehdidi). Örnek küçük; bunu insan sonucu diye sunmuyoruz.

## Tekrar üretme
```
ABYSS_SEEDS=23,91 ABYSS_GROUPS=1 ABYSS_ROUTE_ATTEMPTS=150 ABYSS_MAX_DEPTH=200 ABYSS_BALANCE=alpha12 ABYSS_PREP=alpha12 node tests/alpha10-routes.mjs
ABYSS_SEEDS=7,58,211 ABYSS_GROUPS=2,3,4 ABYSS_ROUTE_ATTEMPTS=8 ABYSS_MAX_DEPTH=14 ABYSS_BALANCE=alpha12 ABYSS_PREP=alpha12 [ABYSS_AFK=1 | ABYSS_GOLD_RULE=first-pickup ABYSS_XP_RULE=last-hit] node tests/alpha10-routes.mjs
```
`ABYSS_PREP=alpha10` eski botu, `ABYSS_AI12=0` Alpha.12 AI'sını kapatır. Duvar süresi 4 paralel süreçte ~25 dk uzun ilerleme + ~15 dk parti.

## Kapsam dışı / açık
- 20/30/50 derinlikte temsilci ekipmanlı fikstür karşılaşması ayrıca yapılmadı. Yerine doğal uzun ilerleme kullanıldı (derinlik 124–136'ya kadar).
- 134 seed'i ve 7/58/211 solo zincirleri çalıştırılmadı.
- İnsan oyunu karşılaştırması yok.
