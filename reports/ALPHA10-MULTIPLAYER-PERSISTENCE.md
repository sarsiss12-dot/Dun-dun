# Alpha.10 · Çok oyunculu oyun, kalıcılık ve Render güvenliği

## Protokol ve sürümler

Sürüm `0.1.0-alpha.10`. Ağ protokolü 7, dungeon jeneratörü 6, yerel arşiv 2, SQLite şeması 3, PostgreSQL şeması 1, istemci tercih şeması 5. **Hiçbiri değişmedi.**

- Yeni aktör alanları (`dodgeCost`, `rangedScale`, `trapWard`, `postureLimit`, `steady`) yalnız sunucu simülasyonunda ve checkpoint'te bulunur. `ACTOR_FIELDS` ağ listesine eklenmedi. Paket boyutu ve 32+ bit maskesi aynı.
- Takviye düşmanlar (`bone-r*`) mevcut peer akışıyla gelir. İstemci bilinmeyen peer kimliği için zaten aktör oluşturuyor (`client/main.ts`). Yeni mesaj türü yok. Eski istemci reddi ve protokol testi değişmeden geçti.
- Checkpoint uyumluluğu: yeni alanlar isteğe bağlı sayı olarak doğrulanır. Alanı olmayan Alpha.9 journal'ı açılır ve eski davranışla sürer. Takviye içeren journal, takviyeler aynı sırada yeniden kurularak açılır (birim testi). Dungeon checksum'ı aynı kalır.
- Ölçek sefer başında kilitlenir ve aktörlerle taşınır. Kopma, ölüm, diriltme, çağırma ve yeniden bağlanma ölçeği değiştirmez. Sefer sürerken odaya katılım reddedilir.
- Görsel ölüm/ganimet ve joystick kipleri otoriter sonucu değiştirmez (değişmedi).

## Bu fazda çalıştırılan regresyonlar

Son işlevsel kod, Node 22.23.5, bulut konteyneri. Loglar: [alpha10-logs](alpha10-logs/), sonuç dosyaları: [alpha10-regression](alpha10-regression/).

| Komut | Sonuç |
| --- | --- |
| `npm test` | 242/242 (Alpha.9 229 + 13 yeni) |
| `npm run test:coop` | Geçti (dört WS istemcisi, beşinci ret, protokol ret, sahte istemci hasarı yok sayılır, yeniden bağlanma) |
| `npm run test:lobby` | Geçti (2 Chromium + 2 WS, başlatma, otomatik yeniden bağlanma) |
| `npm run test:storage` | Geçti |
| `npm run test:economy` | Geçti, SQLite |
| `ABYSS_TEST_CRASH=1 npm run test:economy` | Geçti: SIGKILL ve SIGTERM, kira süresi, yeniden başlatma, çift ganimet/sarf yok, iki istemciden yalnız biri aynı eşyayı alır |
| `node tests/alpha8-summon-coop.mjs` | Geçti |
| `node tests/alpha8-summon-browser.mjs` | Geçti |
| `npm run test:dungeon`, `test:camera`, `test:rpg`, `test:combat-browser` | Geçti |
| `node tests/alpha7-fullscreen.mjs`, `alpha9-touch-browser.mjs`, `alpha9-death-browser.mjs`, `alpha9-rpg-ui.mjs` | Geçti |
| `node tests/alpha10-stat-ui.mjs` | Geçti |
| `npm run test:browser` mobil bölüm | Geçti |
| `npm run test:browser` masaüstü bölüm | **Başarısız**, aşağıda |
| Bot matrisi, her terminal sefer | SQLite checkpoint ve sonuç. Çift sonuç yazımı her seferde reddedildi |

`test:coop` içinde sabit bir 85 can beklentisi vardı. Dört kişilik odada iskelet artık parti ölçeğiyle 128 canla başlıyor. Test, sahte istemci hasarı paketinden önce ve sonra canın değişmediğini aynı sıkılıkla doğrulayacak şekilde güncellendi.

**`test:browser` masaüstü bölümü** "kırılan nesne" adımında 35 sn bekleme sınırına takılıyor: laboratuvar kipindeki oyuncu yürürken iskelet tarafından öldürülüyor. Aynı test Alpha.9 tabanında (`fc99c6b`) bu konteynerde aynı adımda aynı şekilde başarısız oldu ([taban logu](alpha10-logs/browser-alpha9-base.txt), [Alpha.10 tekrarı](alpha10-logs/browser-repeat.txt)). Bu bir Alpha.10 regresyonu değil, ortam zamanlamasına bağlı mevcut bir kararsızlık. Düzeltilmedi ve gizlenmedi. Test beklemesi gevşetilmedi.

## Çalıştırılmayanlar ve bloke olanlar

- Gerçek PostgreSQL 17.12 kontratı (`ABYSS_TEST_DATABASE_URL`) bu konteynerde ayrılmış veritabanı olmadığı için çalıştırılmadı. Alpha.10 SQL veya şema değiştirmedi.
- 4 WS ile 30 dakikalık soak, RTT/jitter matrisi ve uzun ekonomi soak'u bu fazda tekrarlanmadı. Alpha.9'daki 30:38 sonucu protokol aynı olduğu için referans kalır, ama son kod hash'inde tekrarlanmadı.
- Dağıtık oda sahipliği, üretim PostgreSQL ve fiziksel WAN bloke/açık kalır.
- Canlı Render servisi değiştirilmedi, deploy edilmedi. `render.yaml` dalı `codex/abyss-gameplay-balance0` olarak güncellendi. Free kipinde geçici kalıcılık uyarısı aynı.
