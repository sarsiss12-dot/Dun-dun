# Alpha.12 · Çok oyunculu oyun ve kalıcılık

## Protokol ve şemalar
Sürüm `0.1.0-alpha.12`. Şu sürümlerin hiçbiri değişmedi ve migration gerekmedi:
- ağ protokolü 7
- dungeon jeneratörü 6
- yerel arşiv 2
- SQLite 3, PostgreSQL 1
- tercih şeması 5

Yeni alanlar:
- **Ağa giden tek yeni şey:** `omen` olay tipi. Mevcut olay kanalından gider; eski istemci bilmediği olayı yok sayar.
- **Yalnız sunucu simülasyonu ve checkpoint (ağa gitmez):**
  - `variant`, `marks`, `sealBreak`: `ACTOR_FIELDS` dışında.
  - Tehdit tablosu (`threat`) ve `lostSight.searched`.
- **Doğrulama:** hepsi isteğe bağlı ve hepsi doğrulanır. Sahte varyant (1–3 dışı veya insan aktörde), ikiden fazla havuz işareti, negatif ya da tavan üstü tehdit reddedilir. Bu alanlar olmayan eski günlük olduğu gibi yüklenir.
- **Ödül politikası:** checkpoint'te. Alpha.11 aktif seferi ilk alan / son vuruş ile biter.

## Kilitler, ödül tekilliği
- Değişmedi: profil, derinlik, parti ölçeği ve boss varyantı sefer başında kilitlenir; geri yükleme bunları yeniden uygulamaz.
- Değişmedi: boss/`scored` tekilliği, ilk alan eşya sahipliği, 50/100 sonuç kuralı, Run ID ile tek transaction.
- D bölüşümünde toplam altın korunur, kişi sayısıyla çarpılmaz. Bunu birim test ve gerçek Room XP testi doğrular.

## Son kodda çalıştırılan regresyon
Bütün liste [ALPHA12-SUMMARY.md](ALPHA12-SUMMARY.md) içinde, loglar [alpha12-raw/regression](alpha12-raw/regression/) altında. Multiplayer ve kalıcılıkla ilgili olanlar:
- `test:coop`, `test:lobby`, `alpha8-summon-coop`, `alpha11-skill-online`: geçti.
- `alpha12-skill-two-browser`: iki Chromium + gerçek SQLite, soket koparma ve devam. Geçti.
- `test:storage`, `test:economy`, `ABYSS_TEST_CRASH=1 test:economy`: SQLite, SIGKILL/SIGTERM. Geçti.

## 30 dk dört WebSocket soak
`ABYSS_SOAK_SECONDS=1800 npm run test:soak`, commit `ee612d8` (ürün kodu `fc783c9` ile aynı). Ham veri: [soak-30min.json](alpha12-raw/soak-30min.json).

| Ölçü | Alpha.11 | Alpha.12 |
|---|---|---|
| Süre | 1 809 sn | 1 808 sn |
| Oda sıfırlaması | 24 | 24 |
| Yeniden bağlanma | 23 | 23 |
| RTT / jitter | 0–400 ms | 0/50/100/200/400 ms, jitter 0–80 ms |
| En uzun yeniden bağlanma | 617 ms | 622 ms |
| Checksum | aynı | dört istemcide aynı (`8d97e106`), test bunu doğrular |

Delta atlama uygulama düzeyinde emüle edildi. Bu fiziksel WAN değildir.

## Açık
- Gerçek PostgreSQL 17.12 kontratı bu ortamda çalıştırılmadı, çünkü `ABYSS_TEST_DATABASE_URL` yok. Emülatör kanıt sayılmaz.
- Üretim PostgreSQL ve dağıtık oda sahipliği bloke (DB-002).
- 2 Chromium + 2 WS üç tekrar ve fiziksel WAN/Android yapılmadı.
- Doğrulanmış SQLite üzerinde D payı, takas, boss, yoldaş, ölüm/diriltme ve yeniden başlatmayı tek bir uzun gerçek seferde birleştiren test yok. Bu parçalar ayrı testlerde geçiyor.
