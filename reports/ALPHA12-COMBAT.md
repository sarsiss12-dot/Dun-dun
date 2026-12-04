# Alpha.12 · Savaş hissi ve ses (COM-003/COM-005)

Durum: **dilim tamamlandı (sunum katmanı)**. Simülasyon, hasar ve zamanlama değişmedi.

- **Silah geri tepmesi**: blok, parry, kan ve kemik olaylarında vuran ya da vurulan aktöre `scene.recoil(id, güç, yerel)`. `pose.ts` içinde `swordX`'e `kick` ve `recoil` eklendi. Yalnız görseldir, saldırı açısı ve vuruş zamanı değişmez.
- **Malzeme vuruş sesi**: `client/audio/materials.ts` `hitMaterial(aktör)` ile et, kemik, metal veya ahşap seçer. Blokta `metal` kullanılır. `lab-audio.ts` içine `impact()` osilatör katmanı ve `omen` sesi eklendi. 5 kanal ve uzaklık zayıflaması korundu.
- **Boss telegraph**: [ALPHA12-BOSSES.md](ALPHA12-BOSSES.md).
- Kanıt: `tests/alpha12-feedback.test.ts` malzeme eşlemesini doğrular (plaka metal, deri ve çıplak et, ölümsüz kemik, zırhlı düşman metal). Tip kontrolü, build ve mevcut tarayıcı savaş testleri ([ALPHA12-PERFORMANCE.md](ALPHA12-PERFORMANCE.md)).

## Açık
- Altı biyom için yeni müzik yok. Uzun ses node/heap testi yapılmadı.
- Hit-stop/kamera sarsıntısı eklenmedi. Fiziksel cihazda his doğrulanmadı.
