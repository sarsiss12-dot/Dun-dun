# Alpha.11 · AI (AI-001, AI-002)

**Kısmi.** Bu fazda §11'in yalnız saldırı slotları dilimi uygulandı. Uzun takip, kapı kuyruğu, şüphe/arama/alarm, tehdit/aggro tablosu ve ranged arka hat davranışı başlanmadı. Hepsi AI-001'de açık.

## Uygulanan dilim: saldırı slotları (AI-002)

`Simulation.attackSlot` (`shared/combat/simulation.ts`), profil alanı `aiSlots` (`alpha11`: 2, `alpha9`/`alpha10`: kapalı).

- Aynı oyuncuyu hedefleyen, aynı kattaki (|Δy| < 0,85) normal yakın dövüş düşmanları sıralanır. Saldırmakta olan önce gelir, sonra hedefe yakın olan, eşitlikte aktör kimliği. Rastgelelik yok, sıralama deterministik.
- İlk iki düşman normal davranır. Diğerleri hedefin çevresinde kendi açısında, saldırı mesafesinin 0,9 m dışında bir halkada bekler. Çok yakınsa geri çekilir, uzaksa halkaya `steer` ile yaklaşır (mevcut detour ve path budget kullanılır, duvar içinden geçiş yok). Halkadayken hedefe döner. Muhafız/şövalye bu sırada blok tutar.
- Slot boşalınca (ölüm, sendeleme, uzaklaşma) sıradaki düşman girer. Ranged, boss, çağrılan ve saldırı animasyonundaki aktörler kapsam dışı.
- Simülasyon içinde kalır. Ağ protokolü ve checkpoint şeması değişmez, slot durumu kaydedilmez (her tick yeniden hesaplanır).

**Neden:** Alpha.10'da 3–4 kişilik takviyeli odalarda bütün düşmanlar aynı anda tek oyuncuya vuruyordu. Bu hem solo çevrelemeyi haksız yapıyordu hem de grupta hedefi seçilen oyuncuyu anında indiriyordu. Slotlarla baskı, düşman sayısıyla değil davranışla gelir: bekleyen düşman kanattan girer, öndeki düşer düşmez yerini alır.

## Ölçüm (bot, aynı seed, aynı bot v3)

| Kol | Solo | 2 | 3 | 4 | Ölüm/sefer 3 / 4 |
| --- | ---: | ---: | ---: | ---: | --- |
| α11, slotlar kapalı (`ABYSS_AI_SLOTS=0`) | 42% | 64% | 77% | 84% | 2,62 / 2,47 |
| α11, slot 2 | 42% | 64% | 67% | 77% | 2,38 / 2,76 |

- Solo ve ikili değişmedi. Bu oda boyutunda solo oyuncuya aynı anda ikiden fazla yakın dövüşçü nadiren ulaşıyordu.
- Üçlü ve dörtlüde başarı 7–10 puan düştü. Bot, bekleyen düşmanı "boşta" sanıp vurmaya gidiyor ve halka içinde kalabalık oluşuyor. İnsan oyuncu için okunurluk sahada ölçülmeli.
- İlk sürüm (düşmanlar oyuncunun içinden geçerek slot arıyordu, sıralama her tick salınıyordu) birim testinde kalabalık oluşturdu. Halkada radyal bekleme ve +0,6 m sıralama payı ile düzeltildi (`tests/alpha11-party.test.ts`, "attack slots").

## Maliyet

`tests/alpha10-route-perf.mjs`, gerçek rotada `Room.step()` p99 (3 seed, en kötü): 4 oyuncu α10 0,826 ms, α11 0,807 ms. Slot sıralaması aktör sayısında O(n²), 19 aktörde ölçülebilir fark yok. 40/80 aktörlü sentetik AI ölçümü bu fazda yeniden koşulmadı.

## Açık (AI-001)

Uzun dinamik takip ve son görülen konumu arama, dar kapı kuyruğu, merdiven/aynı XZ farklı kat stuck recovery, kalkanlı ön hat ve ranged/caster arka hat LOS mesafesi, tehdit tablosu (hasar, etkili şifa, çağırma), şüphe→arama→alarm ve gizlilik, derinlik tier taktikleri. 10/20/40/80 aktör CPU ve gerçek video yok.
