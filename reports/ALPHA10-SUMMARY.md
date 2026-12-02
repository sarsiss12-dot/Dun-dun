# DUN & DUN: ABYSS · Alpha.10 · Denge, savaş hissi ve dungeon derinliği

- Depo `sarsiss12-dot/Dun-dun`. Taban `codex/abyss-immersion-polish0` (PR #9), HEAD `fc99c6b3670ddced10d38d4fd4352633d9af1d24`, son Alpha.9 işlevsel commit `85a9930706d939789e8c11af1a12a501b33999c0`. Uzak taban SHA'sı doğrulandı.
- Görev: `tasks/alpha10:prompts/ALPHA10.md`, blob `86ac67f0d4f06fa7382d37fd9ec3f1e60fb208e4`, commit `b22176d`. 1–28 sıralı bölüm ve son satır `ALPHA10-END-28` doğrulandı.
- Geliştirme ve Render hedef dalı `codex/abyss-gameplay-balance0` (kullanıcı onayıyla oluşturuldu). Aynı commit'ler oturum dalı `ccr-8d493961-nl8hno` üzerinde de durur. Dal, Alpha.9 HEAD'i `fc99c6b` üstünde görev dosyası commit'i `b22176d` ile başlar. Son işlevsel commit `c52672a814620abf5af6e64a87b82621f572e532`. Alpha.9 tabanlı taslak PR açıldı.
- Sürüm `0.1.0-alpha.10`. Ağ 7, dungeon 6, yerel arşiv 2, SQLite 3, PostgreSQL 1, tercih şeması 5. **Hiçbiri değişmedi, migration gerekmedi.**

**Bu belgedeki bütün başarı oranları otomatik bot ölçümüdür. İnsan başarı oranı değildir.**

## Kısa sonuç

1. Alpha.9'daki "solo 0 başarı"nın ana nedeni bottu. Bot rotanın ilk ritüel odasındaki warlock'u göremiyordu ve hazırlık pozlarını okumuyordu. Aynı eski oyunda yeni telegraph okuyan bot solo %29, ikili %78 başarı aldı.
2. Oyunun gerçek kusuru kalabalık partideydi. Normal düşmanlar parti boyutuyla hiç ölçeklenmiyordu ve her vuruş boss'u sendeletiyordu. Eski oyunda 3–4 kişi iki seed setinde 112/112 başarı ve neredeyse sıfır ölüm aldı.
3. Yeni geri alınabilir denge profili (`shared/combat/tuning.ts`) solo'yu hafifletir, kalabalık partiye can, hasar ve yakın dövüş takviyesi ekler, partide boss zırhı getirir. Yeni oyunda dörtlü %89–93, üçlü %71–73, ikili %58–86, solo %33 başarı ve gruplarda sefer başına 1,5–2,7 ölüm.
4. Çeviklik ve Algı hiçbir şey yapmıyordu. Dayanıklılık kartındaki duruş değeri simülasyona bağlı değildi. Üçü de gerçek, sınırlı etkiye kavuştu.
5. Açık kalan büyük denge sorunları: Serseri solo'da bot için hâlâ geçemiyor, derinlikle zorluk artmıyor, grup XP'si kill steal nedeniyle solo'nun %70–75'i, grup altını ilk alana gidiyor (politika kararı kullanıcıda).

## Eski/yeni bot ve oyun A/B

Referans seed 23/91/134. Deneme sayıları terminal sonuçlardır, bot zaman aşımı ayrı. Solo'da her seed'de üç kök ayrı zincir.

| Kol | Solo | İkili | Üçlü | Dörtlü |
| --- | --- | --- | --- | --- |
| A eski bot, eski oyun | 0/59, 6 zaman aşımı | 1/17, 2 | 7/9, 3 | 11/11, 3 |
| B eski bot, yeni oyun | 0/58, 6 | 1/23, 2 | 1/12, 3 | 4/11, 3 |
| C yeni bot, eski oyun | 31/108, 0 | 14/18, 2 | 30/30, 0 | 22/22, 1 |
| D yeni bot, yeni oyun | 28/86, 2 | 19/33, 1 | 20/28, 1 | 26/28, 1 |
| E doğrulama seed 7/58/211, eski oyun | 25/74, 4 | 21/26, 1 | 30/31, 0 | 30/30, 0 |
| F doğrulama, yeni oyun | 28/86, 3 | 12/14, 2 | 19/26, 1 | 8/9, 3 |

Ölüm/sefer (D): 0,67 / 1,18 / 1,50 / 1,71. Eski oyunda (C): 0,71 / 0,78 / 0 / 0,09. Derinlik 10'a ulaşan zincirler ve beceri profilleri (acemi solo %7, savunmacı %23, tecrübeli %33) [solo/co-op raporunda](ALPHA10-SOLO-COOP.md). Toplam matris: 14 kol, 1.791 sefer, ayrıca 470 seferlik uzun ilerleme zinciri.

## Ekonomi, ilerleme ve statlar

- Kalan altın (yeni oyun, tecrübeli) p10/medyan/p90: solo 17/37/130, ikili 8/30/100, üçlü 0/39/101, dörtlü 0/38/92. Sıfır gelir payı 3–4 kişide %14–18. Altının %77–92'si düşmandan.
- Altın politikası deneyleri (yalnız bayrakla): parti/yakın bölüşüm sıfır geliri %0 yapar ama AFK üyeye %21–46 pay verir. Kural değiştirmeyen "paylaşım görgüsü" sıfır geliri %0'a indirdi. Kural değişmedi. Görünür paylaşım bildirimi eklendi. **Kalıcı politika için kullanıcı onayı gerekiyor** ([seçenekler](ALPHA10-ECONOMY.md)).
- İlk çanta 400 → 320 g. Ölçümde ilk çanta medyan 7. denemede, öncesinde 3–4 başarıyla alındı. Diğer çantalar ve fiyatlar değişmedi.
- Seviye 30 doğal yoldan, debug olmadan: Öğrenci 52., Çiftçi 74. ve 99. seferde (bot sefer süresiyle 1,4–1,9 saat). Grup üyesi sefer başına solo'nun %70–75'i kadar XP alıyor. Derinlik ölçeği yok: seviye 51 Öğrenci derinlik 145'e indi ([ilerleme](ALPHA10-PROGRESSION.md)).
- Statlar: Çeviklik kaçınma mesafesi +%1,5/puan ve bedeli −%1,2/puan. Algı yay/arbalet hasarı +%2/puan, tuzak hasarı −%3/puan, 7+ düzenek sezme. İkisi de 15'te tavan. Dayanıklılık duruşu gerçek sendeleme eşiği (taban 55 aynı) ([stat raporu](ALPHA10-STAT-EFFECTS.md)).

## Ayar değişiklikleri (hepsi `alpha10` profilinde, `alpha9` profili eski kuralları birebir verir)

| Ayar | Önce | Sonra | Gerekçe |
| --- | --- | --- | --- |
| Normal düşman can/hasar 1–4 kişi | 1/1 her boyutta | 0,86/0,86 · 1,04/0,95 · 1,28/1,02 · 1,50/1,14 | 3–4 kişi otomatik farm |
| Boss can/hasar 1–4 kişi | 1 · 1,16 · 1,32 · 1,48 / hasar 1 | 0,80/0,84 · 1,15/0,94 · 1,55/1,02 · 2,05/1,12 | Kalabalıkta 7–12 sn'de eriyordu |
| Takviye (yakın dövüşçü) | yok | 3 kişide odaların 2/3'ü, 4 kişide hepsi | Kişi başı baskı |
| Partide boss zırhı | yok | Hazırlık sendelemeyle kesilmez, duruş kırılınca sendeler | Sendeleme kilidi |
| Warlock hasarı | 1 | 0,88 | Her boyutta hasarın %30–55'i |
| Çürümenin Efendisi | 284 can | can ×0,90, hasar ×0,92 | En çok solo ölümü |
| Serseri hançeri hafif/ağır | 15 hasar 0,99 m / 24, 1,14 m | 18, 1,22 m / 30, 1,36 m | Solo 0/36, hasar/sn yarı |
| Gezgin çantası | 400 g | 320 g | İlk yükseltme süresi |

## Bölüm durumu

| § | Durum | Uygulama, kanıt ve kalan iş |
| ---: | --- | --- |
| 1 | Doğrulandı | Taban SHA, görev blob'u ve 28 bölüm + son işaret doğrulandı. Hedef dal `codex/abyss-gameplay-balance0` oluşturuldu. |
| 2 | Doğrulandı | Node 22, `npm ci`, typecheck, build, 229/229 birim tabanı. 58 rota yeniden üretimi 58/58 aynı. Gerçek PG bu konteynerde çalıştırılmadı. `test:browser` masaüstü tabanda da başarısız (§25). |
| 3 | Korundu | Ölüm/ödül %100/%50, ilk alan sahipliği, sarf iadesi yok, ırk/sınıf/yetenek sayıları, otoriter 60 Hz/20 Hz. Main merge yok, force push yok, tasks/legacy dallarına dokunulmadı, Render değiştirilmedi. |
| 4 | Korundu | Alpha.9 kazanımları regresyon testleriyle korundu. Yeni saha sonucu uydurulmadı. |
| 5 | Doğrulandı | Olay izleyici, dört bot politikası, A/B kolları, ham trace ([taban](ALPHA10-BALANCE-BASELINE.md)). Video kanıtı yok. |
| 6 | Kısmi | Ölçek, takviye, boss zırhı, kilit anı ve istismar kontrolleri. Serseri solo ve fiziksel saha açık ([solo/co-op](ALPHA10-SOLO-COOP.md)). |
| 7 | Kısmi | Kaynak/harcama izleme, dört deney, görünür paylaşım. Kalıcı politika onay bekliyor ([ekonomi](ALPHA10-ECONOMY.md)). |
| 8 | Kısmi | Çanta zamanlaması ve 320 g ayarı, sarf/mühimmat sınırları, tamir. Uzun nadirlik dağılımı ölçüldü. Arbitraj/negatif fiyat için yeni test yazılmadı, mevcut economy testleri geçti. |
| 9 | Kısmi | Seviye 30 doğal yoldan üç zincirde. Derinlik eğrisi ve grup XP'si açık ([ilerleme](ALPHA10-PROGRESSION.md)). |
| 10 | Doğrulandı | Altı stat denetimi, iki yeni etki, duruş düzeltmesi, eğitim kartı ve tarayıcı kanıtı ([statlar](ALPHA10-STAT-EFFECTS.md)). |
| 11 | Kısmi | 1/2/3/4 oyuncu, üç kök, iki seed seti, üç beceri profili, derinlik 1–10. Gerçek Abyss portalı, SQLite sonuç, depo/tamir/tüccar. Örnek ve seçilim yanlılığı raporlandı. |
| 12–13 | Başlanmadı | AI navigasyonu ve grup taktikleri ([açık alanlar](ALPHA10-OPEN-AREAS.md)). |
| 14 | Kısmi | Partide boss zırhı, ganimet bildirimi. Sunum katmanı işleri açık. |
| 15 | Kısmi | 3 boss × 1–4 kişi süre/ölüm ölçümü, ölçek ve zırh ([boss](ALPHA10-BOSSES.md)). |
| 16, 18, 19, 21 | Başlanmadı | Görsel, skinning, dungeon mimarisi, yoldaş komutları/NPC/ses. |
| 17 | Kısmi | Eğitim kartı. İkon ve ağaç işleri açık. |
| 20 | Kısmi | Algı ile tuzak etkisi ve sezme. Yeni kat/tehlike açık. |
| 22 | Kısmi | Rota tick maliyeti (4 kişi takviyeli p99 0,65 ms), sentetik sunucu ölçümü ([performans](ALPHA10-PERFORMANCE.md)). Fiziksel cihaz yok. |
| 23 | Kısmi | Protokol/şema değişmedi, SQLite crash matrisi ve coop/lobby/summon geçti. PG, 30 dk soak ve WAN tekrarlanmadı ([çok oyunculu](ALPHA10-MULTIPLAYER-PERSISTENCE.md)). |
| 24 | Kısmi | Dokunma, tam ekran, kamera, ölüm/ganimet otomasyonu geçti. Fiziksel iki telefon açık ([saha](ALPHA10-FIELD-TEST.md)). |
| 25 | Kısmi | 242/242 birim (13 yeni), 14 tarayıcı/WS regresyonu geçti. `test:browser` masaüstü bölümü bu konteynerde Alpha.9 tabanında da aynı adımda başarısız. Gizlenmedi. |
| 26 | Doğrulandı | P0-A tamamlandı, P1-A kısmi. Denge sonuçları açık sorun içerdiği için P2 yerine kök nedenler çalışıldı. |
| 27 | Doğrulandı | Görev defteri, bölüm raporları, belgeler ve ham veri. |
| 28 | Doğrulandı / dış işlem | Kod, testler, ham ölçümler ve raporlar `codex/abyss-gameplay-balance0` dalına push edildi, Alpha.9 tabanlı taslak PR açıldı. Main merge yok. Canlı Render servisi değiştirilmedi; Render'da seçilecek dal `codex/abyss-gameplay-balance0`. |

## Alpha.9 açık kapsam eşlemesi

| Alpha.9 bölümü | Alpha.10 devamı |
| --- | --- |
| 4, 22 saha ve tam rota | 5, 6, 11, 24 |
| 5, 8 ikon ve sınıf ağacı | 17 (açık) |
| 6 envanter ve kıyas | 16 (açık) |
| 7 eğitim | 10 (tamam) |
| 11–13 karakter | 18 (açık) |
| 14–15 kamera | 24 (otomasyon geçti) |
| 17 ölüm/ceset | 24 (otomasyon geçti) |
| 18 dungeon sanatı | 19, 20 (açık) |
| 20 performans | 22 |
| 21 kalıcılık | 23 |
| 23 boss, çağırma, NPC | 13, 15, 21 |
| 24–27 test ve teslimat | 25–28 |

## Test ve ölçüm sınırları

- Bot sonuçları insan başarısı değildir. Başarısız sefer aynı seed'i tekrar ettiği için belirlenimci bot aynı ölümü tekrarlar. Solo sonucu kök ve seed'e çok bağlıdır.
- Fiziksel Android, WAN, gerçek GPU, termal, üretim PostgreSQL ve 30 dk soak bu fazda yok.
- Tahmini proje yüzdesi verilmedi.

## Kullanıcı kararı bekleyenler

1. Altın paylaşım politikası (A ilk alan + görünürlük, B katkı penceresi, C bölüşüm, D kişisel düşüş).
2. Parti içi kill XP paylaşımı.
3. Derinlik zorluk eğrisinin eklenmesi.
4. Render'da `codex/abyss-gameplay-balance0` dalının seçilmesi (canlı servis bu teslimatta değiştirilmedi).

## Raporlar

[Taban ve bot](ALPHA10-BALANCE-BASELINE.md) · [Solo/co-op](ALPHA10-SOLO-COOP.md) · [Ekonomi](ALPHA10-ECONOMY.md) · [İlerleme](ALPHA10-PROGRESSION.md) · [Statlar](ALPHA10-STAT-EFFECTS.md) · [Boss](ALPHA10-BOSSES.md) · [Performans](ALPHA10-PERFORMANCE.md) · [Çok oyunculu ve kalıcılık](ALPHA10-MULTIPLAYER-PERSISTENCE.md) · [Açık alanlar](ALPHA10-OPEN-AREAS.md) · [Saha](ALPHA10-FIELD-TEST.md) · [Ham veri](alpha10-raw/) · [Loglar](alpha10-logs/)
