# Alpha.10 · Seviye 1–30, XP ve SP eğrisi

## Koddan çıkarılan kurallar

- XP eşiği `50 × (L − 1) × L`: seviye 5 = 1.000, 15 = 10.500, 30 = 43.500 XP.
- Seviye başına 2 SP. Seviye 5'te 8, 15'te 28, 30'da 58 SP birikir.
- Sınıf geçişi 1/5/15/30, ağaç 3/9/18/36 = 66 düğüm, 141 sınıf yeteneği + 6 ırk aktifi. Hiçbiri değiştirilmedi.
- Öğrenme bedeli: kök 1, seviye 5 düğümü 1–2, seviye 15'te 2–3, seviye 30'da 4–6 SP. Rütbe 2 için 3, rütbe 3 için 5 SP. Rütbe ön koşulu `skill.level + 2 × mevcut rütbe`. Stat eğitimi 1 SP. Harcama yalnız Abyss'te.
- XP kaynağı: öldüren oyuncuya rol XP'si (54–111, boss 220–266), başarılı seferde herkese 90 temizleme XP'si. Ölümde XP/SP korunur. Kill XP öldüren oyuncuya gider. Çağrılan yoldaşın öldürmesi sahibine yazılır. Aynı hedef bir kez puanlanır (`scored`).

Tek bir yolda (kök → temel → uzmanlık → ileri sınıf) 9 yetenek var: öğrenmek 22 SP, hepsini rütbe 3'e çıkarmak +40 SP, toplam 62 SP. Seviye 30'da 58 SP birikir. Oyuncu her şeyi aynı anda açamaz ve stat eğitimiyle arasında seçim yapar. Sınıf kimliği (geçişin pasif/hediyesi + ilk aktif) seviye 5'te 3 SP, 15'te 5 SP, 30'da 10 SP ister. Biriken SP her eşikte bunu karşılar.

## Ölçülen eğri

Hata ayıklama ile seviye atlatma kullanılmadı. Bütün XP gerçek seferlerden geldi.

| Kaynak | Parti | Sefer başı XP | Seviye 5 | Seviye 15 | Seviye 30 |
| --- | ---: | ---: | --- | --- | --- |
| Yeni oyun matrisi (tahmin) | 1 | 523 | 2 sefer | 21 sefer (0,6 sa) | 84 sefer (2,2 sa) |
| | 2 | 368 | 3 | 29 (0,8 sa) | 119 (3,3 sa) |
| | 3 | 394 | 3 | 27 (0,8 sa) | 111 (3,4 sa) |
| | 4 | 373 | 3 | 29 (0,9 sa) | 117 (3,6 sa) |
| Uzun solo zincir (gerçek) | Öğrenci, seed 23 | – | 2. sefer | 14. sefer (0,4 sa) | **52. sefer (1,4 sa)** |
| | Çiftçi, seed 23 | – | 3 | 18 (0,4 sa) | **74 (1,8 sa)** |
| | Çiftçi, seed 91 | – | 3 | 22 (0,5 sa) | **99 (1,9 sa)** |

Süreler yalnız sefer içi bot süresidir. Kamp, menü ve yürüyüş dahil değildir ve insan oyuncu bottan yavaştır. Uzun zincirlerde üç karakter seviye 30'a doğal olarak ulaştı (51, 42 ve 36. seviyede durdular). Serseri zincirleri ilk derinliği geçemediği için seviye 2–10'da kaldı.

## Bulgular

1. **Co-op XP cezası.** Kill XP yalnız öldürene gittiği için grup üyesi sefer başına solo'nun %70–75'i kadar XP alıyor ve seviye 30'a %30–40 daha geç ulaşıyor. Kill steal yapısal olarak var. Seçenek: parti içinde katkı penceresiyle kill XP paylaşımı. Ödül dağıtımı değiştiği için kullanıcı onayı bekliyor. Bu fazda değişmedi.
2. **Derinlik ölçeği yok.** Düşman canı/hasarı derinlikle artmıyor. Zorluk yalnız rota seçimindeki tuzak hasarına etki ediyor. Seviye 30 üstü Öğrenci 150 denemede 145 başarıyla derinlik 145'e indi. Uzun dönem ilerleme için derinlik eğrisi gerekli. Önerilen başlangıç: derinlik başına düşman canı +%4, hasarı +%2,5, XP +%5, derinlik 10'da tavan. Bu fazda uygulanmadı, sonraki iş.
3. **Seviye 30'a ulaşım süresi** bot için 1,4–2,2 saat sefer süresi. İnsan için muhtemelen 2–4 katı. Kısa olabilir. Derinlik eğrisiyle birlikte yeniden ölçülmeli.
4. Yetenek, cooldown ve SP değerleri arayüzle aynı kaynaktan (`skillsFor`, `rankPrice`, `statsFor`) okunur.

Araç: `node tests/alpha10-progression.mjs <rota.json …>` → [alpha10-progression.json](alpha10-progression.json). Uzun zincir: `ABYSS_GROUPS=1 ABYSS_SEEDS=23,91 ABYSS_ROUTE_ATTEMPTS=150 ABYSS_MAX_DEPTH=200 node tests/alpha10-routes.mjs` → [ham veri](alpha10-raw/p-long-progression.json).
