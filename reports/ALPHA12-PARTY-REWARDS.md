# Alpha.12 · Parti ödülü (D seçeneği varsayılan)

Durum: **tamamlandı (kod + birim + oda testi)**. Kullanıcı D seçeneğini açıkça onayladı. Bu fazda tekrar onay istenmedi.

## Ne değişti
- Yeni denge profili `alpha12`, `DEFAULT_BALANCE='alpha12'`. Profil `rewards:{gold:'contribution',xp:'contribution'}` taşır. Üretim ortam değişkeni olmadan bu kuralla çalışır.
- Kural sefer simülasyonu başlarken kilitlenir, checkpoint'e yazılır ve kayıttaki haliyle geri yüklenir. Alpha.11 günlükleri ilk alan / son vuruş ile devam eder. Sahte politika değeri checkpoint doğrulamasından geçmez.
- Değişmeyenler: ilk alan item sahipliği, 50/100 sonuç kuralı, Run ID ile tek transaction.
- Katkı: gerçek hasar, etkili şifa (overheal ve self-heal sayılmaz), koruma, canlandırma, son 20 sn. Yürümek, yakında durmak ve boşa saldırmak katkı değildir. AFK pay almaz.
- Yoldaş hasarı sahibine bir kez yazılır. Yoldaş ayrı ödül almaz.
- `ABYSS_GOLD_RULE` / `ABYSS_XP_RULE` yalnız test deneyi olarak kaldı.

## Kullanıcı arayüzü
Toplama olayları kısa süre içinde tek satıra birleşir (`client/ui/gold-share.ts`). Örnekler birim testinde birebir doğrulanır:
- `20 altın bulundu · payın +6 (3 kişi) · seferde 40`
- `3 keseden 30 altın bulundu · payın +9 (2 kişi) · seferde 9`
- `20 altın bulundu · pay yok: son 20 sn içinde hasar, şifa, koruma veya diriltme yok`
- `10 altın bulundu · bu sefer eski kuralla başladı: altın alanındır`

Co-op lobisi kuralı açıklar. Kamp tüccarı Şule'nin yeni ipucu kartı da kuralı özetler (`client/assets/camp-npcs.ts`).

## Kanıt
- `tests/alpha12-rewards.test.ts` 9 test: varsayılan profil (env yok), bölüşüm ve korunum, solo, sahte katkı, yoldaş, günlük uyumluluğu, gerçek Room XP bölüşümü, bildirim metinleri, şifa kuralı.
- Bot A/B (D vs ilk alan, AFK): [ALPHA12-BALANCE.md](ALPHA12-BALANCE.md).

## Açık
- Oyun içinde parti altın bildiriminin gerçek ekran görüntüsü yok. Metin birim testte doğrulandı, ekran yakalaması sonraki iş.
- İki fiziksel telefonla D payı saha testi yapılmadı ([ALPHA12-FIELD-TEST.md](ALPHA12-FIELD-TEST.md)).
