# Alpha.12 · Düşman tehdidi, arka hat ve arama (AI-001/AI-002)

Durum: **çalışan dilim tamamlandı**. Yalnız `alpha12` profilinde açık. `alpha11` ve öncesi hedeflemeyi birebir korur (birim testi).

## Tehdit tablosu (`shared/combat/threat.ts`)
- Değerler yalnız gerçek simülasyon sonuçlarından gelir: verilen hasar (gerçek HP farkı), etkili şifa ×0,45, başka oyuncuya koruma 14, bloklanan vuruş 7, parry 12, tutan kontrol etkisi 9, diriltme 24.
- Şifa ve koruma tehdidi hedefle meşgul düşmanlar arasında **bölünür**, çoğaltılmaz. Overheal ve yürüme tehdit üretmez.
- Tavan 400. Her 30 tick'te ×0,95 sönüm (yarı ömür ≈7 sn). Eşitlikte id sırası kullanılır, sonuç deterministiktir.
- Hedef puanı: mesafe − tehdit metresi (en çok 7 m) − mevcut hedefe 2,2 m histerezis − av bonusu (Kemik Canavarı / Zehir Soyu, HP'si %50 altındaki oyuncuya).
- Yoldaş hasarında tehdidin %75'i yoldaşta, %25'i sahibinde kalır. Düşman yoldaşı hedefleyebilir. Süresi dolan yoldaş her tablodan silinir.
- Tablo checkpoint'e yazılır. Eski günlük tablosuz yüklenir. Sahte, negatif ya da tavan üstü değerler reddedilir.

## Ranged arka hat
- Okçu ve büyücüler (boss olmayan) geri çekilme+1 ile yaklaşma mesafesi arasında bir bant tutar.
- Geri çekilme pencereli çalışır: `(tick+seed·37) % 240 < 80`, yani sonsuz kaçış yoktur. Duvar içine adım atılmaz. Önde savaşan müttefikin etrafından yana adım atılır.

## Son görülen konum araması
- Hedefini kaybeden düşman son görülen noktaya yürür. LOS'u olan iki yakın noktayı (2,2 m) yoklar, sonra vazgeçer. `lostSight.searched` checkpoint'tedir (≤2).

## Kanıt
- `tests/alpha12-ai.test.ts` (7 test): tavan/sönüm/bölünme/unutma; tank şifacıdan düşmanı çeker ve 360 tick boyunca hedef çırpınması 0; yürüme/overheal tehdit yok ve profil kapısı; yoldaş payı; checkpoint gidiş-dönüş; arka hat duvar içine girmez ve kaçışı sınırlı; arama iki yoklama yapıp 600 tick içinde biter.
- İz: `node tests/alpha12-ai-trace.mjs` → [ai-trace.json](alpha12-raw/ai-trace.json), [ai-trace.svg](screenshots-alpha12/ai/ai-trace.svg). Tank + şifacı karışık gruba karşı 30 sn: 5 hedef değişimi, ranged bant 2,62–4,78 m, yakın dövüşçüler 90 örneğin 7'sinde şifacıda.
- Maliyet: `node tests/alpha12-ai-profile.mjs` → [ai-profile.json](alpha12-raw/ai-profile.json). Tüm simülasyon adımı, render yok, bulut konteyner:

| Aktör | alpha11 p99 ms | alpha12 p99 ms |
|---|---|---|
| 10 | 0,71 | 0,54 |
| 20 | 0,87 | 0,96 |
| 40 | 2,15 | 3,01 |
| 80 | 5,24 | 4,29 |

Koşudan koşuya gürültü ±%30 civarında (önceki koşuda 40 aktör 2,9/2,6 ms). Saldırı slotlarını kapatmak ölçümde daha ucuz çıkmadı, bu yüzden O(n²) slot maliyeti bu ölçekte ihmal edilebilir. 60 Hz bütçesi 16,7 ms.

## Açık
- Navigasyon mesh/kat geçişi için yeni AI yok. Arama, mevcut dungeon navigasyonunu kullanıyor.
- Algı (ses/ışık) modeli yok, yalnız LOS ve mesafe.
- Gerçek oyuncu hissi ölçülmedi. Bot sonucu insan başarısı değildir.
