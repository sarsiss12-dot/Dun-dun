# Alpha.8 · Dungeon ve AI

Oda grafiği ve kapı kontrolü korunur. Takılan aktör için komşu köşe noktaları, fiziksel zemin ve görüş segmentleriyle kısa rota bulunur. Hesaplama iki bileşik sorgu/tick ile sınırlıdır. Basamak ve kat farkında aktör doğrudan vuruş yerine ulaşılabilir geçidi arar. Cache kapı değişiminde yenilenir. Çok katlı uzun takip, sesle şüphe/arama/uyarı ve grup rolü matrisi kısmi. [AI ve kaçınma](../shared/world/avoidance.ts)

Üretim Chromium’unda dungeon 10 kez kuruldu ve kaldırıldı. 4.000 temel ve 4.000 çift kat v6 graph senaryosu altı biyomu ve uzunlukları kapsadı. Önceki v3/4 ve örnek v5 checksum testleri korunuyor. Basamak, iki fiziksel kat, oda etkileşimi, gizli duvar ve kapı testleri çalıştı. [Dolaşım ve kaynak](alpha8-dungeon-tests.json) · [Altı biyom](alpha8-world-browser.json)
