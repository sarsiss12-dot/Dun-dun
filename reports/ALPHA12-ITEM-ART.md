# Alpha.12 · Eşya karşılaştırma ve görsel kalite

Durum: **karşılaştırma tamamlandı. 3D item modelleri, rarity detayı ve yetenek motifleri açık.**

## Seçili ve kuşanılmış karşılaştırma (`shared/rpg/compare.ts`)
- Karakter iki kez kurulur: mevcut ekipmanla ve adayla. Kurulumda oyunun kendi kuralları kullanılır: `configureCharacter`, `statsFor`, `combatRule`.
- Ölçülen satırlar:
  - hafif ve ağır hasar (gerçek hasar ölçeğiyle)
  - menzil
  - hafif ve ağır vuruş süresi
  - ağır duruş hasarı
  - hafif vuruş stamina maliyeti
  - fiziksel savunma
  - bölge koruması toplamı
  - hareket çarpanı
  - kuşanılan ağırlık
  - çanta yuvası
  - can ve stamina
- Yalnız değişen satırlar gösterilir. Sahte DPS ya da kritik değeri yoktur.
- Her satırda sayı, yön oku (▲/▼) ve renk birlikte verilir; renk tek başına anlam taşımaz.
- Altta varsayım notu: “Ustalık, kombo ve geçici etkiler dahil değil.”
- Kartın göründüğü yerler: çevrimiçi çanta ve tüccar stoğu (`online-economy.ts`), yerel tüccar ve çanta (`rpg-panel.ts`). Kuşanma yalnız izinli yerde yapılır. Mevcut store/worker işlemleri değişmedi.
- Dürüst sonuç: tüccardaki kalkan ile ahşap kalkan için “Ölçülen değerlerde fark yok” görünür. Kalkan zırhı ölçülen statlara girmiyor. Bu bilinçli olarak gizlenmedi.

## Kanıt
- `tests/alpha12-compare.test.ts` (3 test): silah satırları, zırh satırları, kuşanılmış veya kuşanılamaz eşya.
- `node tests/alpha12-compare-ui.mjs` → [result.json](screenshots-alpha12/item-compare/result.json) ve ekranlar `bag-longsword.png`, `bag-plate.png`, `merchant-stock.png`, `bag-844x390.png`.
- Örnek: Eski dirgen → uzun kılıç: hafif 19 → 31 ▲, ağır 32 → 46 ▲, menzil 1,74 → 1,92 m ▲, hareket 1 → 0,92 ▼, ağırlık 5,3 → 6,4 kg ▼.

## Açık (ART-005 kapsamı)
- Silah, zırh ve aksesuar aileleri için gerçek 3D silüet ve özgün materyal. Paslı demir, deri, zincir ve plaka ayrımı, yalnız renk değişimi olmayan rarity detayı.
- Altı ırkta ekipman clipping'i. Tek on-demand önizleme ve cache.
- 141+6 yetenek için motif ayrıştırması ve rank öncesi/sonrası gösterimi.
- Model ve ikon A/B ekranları.
- Sebep: bu fazda öncelik sırası AI, boss, karşılaştırma ve bot oldu. Kanıt olmadan tamamlandı denmiyor.
