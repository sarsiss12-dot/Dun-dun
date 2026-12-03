# Alpha.11 · Çok oyunculu oyun, kalıcılık ve Render güvenliği

## Protokol ve sürümler

Sürüm `0.1.0-alpha.11`. Ağ protokolü 7, dungeon jeneratörü 6, yerel arşiv 2, SQLite şeması 3, PostgreSQL şeması 1, istemci tercih şeması 5. **Hiçbiri değişmedi.** Protokol bump gerekmedi, çünkü:

- Yeni aktör alanları (`rewardScale`, `tempo`, `minions`, `evadeWindow`, `evadeStamina`) ve simülasyonun `hazardScale` alanı ağ `ACTOR_FIELDS` listesine eklenmedi. Yalnız sunucu simülasyonu ve checkpoint'te bulunur. Paket boyutu ve 32+ bit maskesi aynı.
- Katkı penceresi checkpoint'e yazılır (en çok 8 giriş, doğrulanır) ve geri yüklemede korunur. Ağa gitmez.
- Derinlik 6+ elit takviyeleri mevcut `bone-r*` peer akışıyla gelir.
- Yetenek otomatik ataması mevcut `learn` işleminin içinde, tek kayıt işleminde yapılır. Yeni işlem türü yok. Sunucu, istemcideki otomatik atamaya güvenmez, kendi `learnSkill` sonucunu kaydeder. Saldırı slotu durumu kaydedilmez, her tick yeniden hesaplanır.

## Kilitler ve geri yükleme

- Derinlik, parti ölçeği ve profil sefer başında kilitlenir: sunucuda `Room.start` (ortak kampta derinlik = dünya derinliği + 1), yerelde `reset()`. Kopma, ölüm, diriltme, çağırma ve yeniden bağlanma değiştirmez.
- Geri yükleme eğriyi yeniden uygulamaz. Kayıtta olmayan ölçek alanları normal düşmanlardan silinir. Kayıtta olmayan takviyeler atılır, eksik olanlar kayıttaki sıraya eklenir. Eski Alpha.10 journal'ı birebir Alpha.10 olarak sürer (birim testi).
- Ödül tekilliği: boss/`scored`, ilk alan eşya sahipliği, %100/%50 altın kuralı ve Run ID ile tek transaction değişmedi. Katkı deneyinde toplam altın korunur, kişi sayısıyla çarpılmaz.

## Bu fazda çalıştırılan regresyonlar

Son işlevsel kod `7a0bf46`, Node 22, bulut konteyneri, `CHROMIUM_PATH=/opt/pw-browsers/chromium`. Loglar: [alpha11-logs](alpha11-logs/).

| Komut | Sonuç |
| --- | --- |
| `npm run typecheck`, `npm run build` | Geçti |
| `npm test` | 259/259 (Alpha.10 242 + 17 yeni) |
| `node tests/alpha11-skill-hud.mjs` | 20/20 (Alpha.10 kodunda ulaşılabilen 17 adımın 14'ü başarısız) |
| `node tests/alpha11-skill-online.mjs` | Geçti: sunucuda öğren, otomatik ata, ezmeme, tekrar gönderimde SP bir kez, snapshot, otoriter G kullanımı |
| `npm run test:browser` | **Masaüstü ve mobil geçti** (Alpha.10'da masaüstü başarısızdı, TEST-001) |
| `npm run test:coop`, `test:lobby`, `test:dungeon`, `test:camera`, `test:rpg`, `test:storage` | Geçti |
| `npm run test:economy`, `ABYSS_TEST_CRASH=1 npm run test:economy` | Geçti (SQLite, SIGKILL/SIGTERM, kira, çift ganimet yok) |
| `npm run test:combat-browser`, `node tests/alpha8-summon-coop.mjs` | Geçti |
| `node tests/alpha8-summon-browser.mjs` | İlk koşu **başarısız**: test kaldırılan eski palet düğmesini (`data-action=skill-primary`) arıyordu. Test yeni yetenek çubuğu seçicisine güncellendi; çubuğun açık olduğu ve doğru yeteneği gösterdiği ayrıca doğrulanıyor. Tekrar: geçti |
| `node tests/alpha7-fullscreen.mjs`, `alpha9-touch-browser.mjs`, `alpha9-death-browser.mjs`, `alpha9-rpg-ui.mjs`, `alpha10-stat-ui.mjs` | Geçti |
| `npm run test:server-performance` | Geçti (40 aktör dungeon p95 tick ≤ 1,77 ms) |
| `ABYSS_SOAK_SECONDS=1800 npm run test:soak` | Geçti, son kodda: 4 WS, 1.809 sn, 24 oda sıfırlaması, 23 yeniden bağlanma (RTT 0/50/100/200/400 ms + jitter, en uzun 617 ms), uygulama düzeyinde delta atlama, aynı dünya checksum'ı `8d97e106` ([sonuç](alpha11-regression/alpha11-soak-1800.json)). İlk koşu konteyner yeniden başlatmasıyla kesildi, baştan tekrarlandı |

Ortam: bulut konteyneri, Node 22, Chromium SwiftShader. Loglar [alpha11-logs](alpha11-logs/), sonuç dosyaları [alpha11-regression](alpha11-regression/). Test çıktıları Alpha.9 kanıt dosyalarının üzerine yazdığı için Alpha.9 dosyaları geri yüklendi, Alpha.11 çıktıları ayrı klasöre taşındı.

## Çalıştırılmayanlar ve bloke olanlar

- Gerçek PostgreSQL 17.12 kontratı (`ABYSS_TEST_DATABASE_URL`): bu konteynerde ayrılmış veritabanı yok, çalıştırılmadı. SQL ve şema değişmedi.
- Üç ayrı 2 Chromium + 2 WS grup ve uzun tarayıcı grubu: `test:lobby` bir kez koşuldu.
- Dağıtık oda sahipliği, üretim PostgreSQL ve fiziksel WAN bloke/açık kalır.
- Canlı Render servisi değiştirilmedi, deploy edilmedi. Üretim HTTP/HTTPS/WSS smoke yapılmadı. `render.yaml` dalı `claude/abyss-depth-party0`, Node 22.22.0, `npm ci && npm run build`, `npm start`, `/health`. Free kipinde geçici kalıcılık uyarısı aynı.
