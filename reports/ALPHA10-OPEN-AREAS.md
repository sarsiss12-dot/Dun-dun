# Alpha.10 · P1-B, P1-C ve P2 alanlarının durumu

Görev dosyasının §26 sırasına uyuldu: P0-A denge sonuçları (solo, kök adaleti, ilerleme) hâlâ açık sorun içerdiği için P2 yerine kök nedenlere çalışıldı. Aşağıdaki alanlarda **yeni özellik uygulanmadı**, olanlar ölçüm veya küçük katkıdır. Bitmemiş iş bitmiş sayılmadı.

| Bölüm | Konu | Durum | Bu fazda yapılan | Açık |
| ---: | --- | --- | --- | --- |
| 12 | Düşman AI navigasyonu (AI-001) | Başlanmadı | Bot matrisi takılmaları ayrıştırıyor: yeni oyun referans kolunda 3–4 kişide 58 denemede 2 stall/zaman aşımı. Stall'lar uzun elit/boss dövüşleri ve ritüel kavşağındaki bot rotası, AI kilitlenmesi gözlenmedi. Takviyeli 4 kişilik rotada tick p99 0,65 ms | Uzun 3D takip, kat/merdiven, kapı kuyruğu, 10–80 aktör nav CPU ve stuck oranı ölçümü |
| 13 | Grup taktikleri ve algı | Başlanmadı | Kalabalık takımda yakın dövüşçü takviyesi (taktik değil, sayı) | Kalkan ön hat, flank, saldırı slotu, moral, şüphe → arama, tespit geri bildirimi |
| 14 | Savaş hissi | Kısmi (kural) | Partide boss zırhı: hazırlık okunur kalır, duruş kırma ödüllendirilir. Ganimet bildirimleri | Hit-stop, kamera impulsu, malzeme sesleri, yay/arbalet animasyonları, kombo/lock-on kalitesi, video |
| 15 | Boss dengesi | Kısmi | [ALPHA10-BOSSES](ALPHA10-BOSSES.md) | Boss özel ganimet görsel kimliği, Efendi solo minyon kotası, video |
| 16 | Silah/zırh görselleri ve kıyas kartı | Başlanmadı | – | Yeni geometriler, rarity ipuçları, tam kıyas kartı |
| 17 | Yetenek ikonları ve mobil UI | Kısmi | Eğitim kartı gerçek önce/sonra, dolaylı etki notu ve 1 SP bedeli, 740×360'ta sığma | 141+6 bağımsız ikon, pinch zoom, rank A/B tablosu |
| 18 | Tam skinning, ırk retarget | Başlanmadı | – | ART-004/007, ANIM-003 aynı kalır |
| 19 | Dungeon mimarisi | Başlanmadı | Jeneratör 6 ve checksum'lar korundu (takviyeler graph dışında) | Biyom odası çeşitliliği, v7 |
| 20 | Kat bağlantıları, tehlikeler | Kısmi | Algı ile tuzak hasarı azaltma ve düzenek sezme (her ırk) | Çift merdiven, uçurum düşme/kurtarma, biyom tuzakları |
| 21 | Yoldaş komutları, NPC, ses | Başlanmadı | – | SUM-001 bekletme komutu, NPC diyalogları, yeni sesler |
| 22 | Android/sunucu performansı | Kısmi | [ALPHA10-PERFORMANCE](ALPHA10-PERFORMANCE.md) | Fiziksel cihaz, GPU, termal, 60 dk soak |
| 24 | Saha regresyonu | Kısmi | Dokunma, tam ekran, kamera, ölüm/ganimet tarayıcı testleri geçti | Fiziksel iki telefon ([saha kılavuzu](ALPHA10-FIELD-TEST.md)) |

## En önemli sonraki işler

1. Derinlik zorluk eğrisi ([ilerleme raporu](ALPHA10-PROGRESSION.md)): derinlik 10 sonrası zorluk artmıyor.
2. Serseri solo dezavantajı ([solo/co-op](ALPHA10-SOLO-COOP.md)).
3. Altın paylaşım ve parti XP politikası kararı (kullanıcı onayı).
4. AI-001 grup taktikleri: kalabalık takımda sayı yerine davranışla baskı.
