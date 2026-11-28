# DUN & DUN: ABYSS · 0.1.0-alpha.5

- Depo `sarsiss12-dot/Dun-dun`
- Önceki doğrulanmış HEAD `517a297c9dea5eeb1334eda3b2de1e728c6e7ae0`
- Geliştirme dalı `codex/abyss-persistent-rpg0`
- Kod kontrol noktaları `2fe2cc2c6fd19e1bb058ab26f7ab05516cf5034c` `14347c101b5f23772f8ac73d97d25f38e6a189ad` ve `01055a16d2c4af395694f923b09d21449f8fb094`
- Protokol 4, yerel arşiv 2 ve dungeon jeneratörü 3
- [Alpha.4 tabanlı taslak PR #5](https://github.com/sarsiss12-dot/Dun-dun/pull/5)

## Oynanabilir döngü

Yerel gezgin sefer ortasında kontrol noktasına dönebilir. Sandık, altın ve ganimet aynı kimlikle korunur. Sefer sonunda Abyss’e dönüp rotaları karşılaştırabilir, eşya ve çanta alabilir, ekipman onarabilir ve SP ile ilerleyebilir. Üç kök mesleğin etkin altı yeteneği ve altı ırkın ilk aktifleri paylaşılmış savaş simülasyonunda çalışır.

Ortak Abyss 1–4 oyuncuya güvenli hareket, hazır durumu, rota seçimi ve portal başlangıcı sunar. İsteğe bağlı SQLite profili solo ve co-op arasında aynı doğrulanmış karakteri kullanır. Karakter ilerlemesi ile ev sahibi dünyası ayrı saklanır. Gerçek merdivenler, kapı duyarlı takip, tuzak etkisizleştirme ve dört çevre ambiyansı yeni. Painted Fantasy Grimdark B, iki kamera, yerel mobil HUD ve sağ el düzeni korunur.

## Açık işler

Aktif çevrimiçi seferin süreç yeniden başlatmasında devamı, sunucu otoriter eşya piyasası ve atomik takas açık. Render Free için yetkili kalıcı depolama yapılandırılmadı. NPC hizmetleri, fiziksel üst üste kat, tam humanoid skinning, yay/arbalet, fiziksel büyü mermisi, özel sınıf yetenek setleri, uzuv kopması ve özgün beste gelecek fazda.

Fiziksel Android, kurulu PWA güncellemesi, termal test ve dört cihazlı WAN ölçümü bekliyor. Saha için önce aktif sefer ve kayıt, ardından gerçek kalıcı sunucu kurulumu, eşya otoritesi ve telefon ölçümleri.

## Doğrulama

Alpha.4 tabanı Node 22.22.0 production build, 42/42 birim testi, co-op ve RPG tarayıcı akışıyla doğrulandı. Alpha.5 aynı Node sürümünde 54/54 birim testi geçti. 2.000 ayrı seed ve 10 gerçek 3D dungeon geçişi çalıştırıldı. Doğrulanmış profil, SQLite rollback/restart, sefer devamı, lobi, ayrı kamera ve TLS ters vekili testleri geçti. Dört protokol istemcisi 928,2 saniye, 12 sıfırlama ve 11 reconnect yaptı. Sonraki derleme 127,3 saniye daha çalıştı.

`npm start` production HTML ve `/health` yanıtı doğrulandı. Yerel HTTPS/WSS durumları canlı Render sertifikası veya gerçek dört cihazlı WAN testi kapsamına girmez. [Alpha.4 ham taban](alpha5-baseline-node22.txt) · [54 birim testi](alpha5-unit-node22.txt) · [Production sağlık](alpha5-production-health.json)

Son derlemede genel tarayıcı paketi 12/12 kontrolü geçti. Mobil 844×390 ve 740×360, üç eşzamanlı dokunuş ve IndexedDB HUD geri yüklemesi doğrulandı. Son sahne sınamasında altı yeniden başlatma 67,8 saniye sürdü, 212 geometri ve 23 doku sabit kaldı, dispose sayaçları sıfırlandı. Aynı karakter rig’inin yeniden kurulması ve yeni mini harita/çanta çakışması düzeltildi. [Tarayıcı ham sonuçları](measurements-alpha5.json)

## Kanıtlar ve ayrıntılar

- [Kayıt ve güvenlik](ALPHA5-PERSISTENCE.md), [RPG ilerlemesi](ALPHA5-RPG-PROGRESSION.md), [ekonomi](ALPHA5-ECONOMY.md)
- [Abyss](ALPHA5-ABYSS.md), [multiplayer](ALPHA5-MULTIPLAYER.md), [dungeon](ALPHA5-DUNGEON.md)
- [Performans](ALPHA5-PERFORMANCE.md), [ileri savaş](ALPHA5-ADVANCED-COMBAT.md), [ses](ALPHA5-AUDIO.md)
- [Seferi sürdür](screenshots-alpha5/expedition/04-resume-expedition.png), [risk ve ödül rotaları](screenshots-alpha5/expedition/07-risk-and-reward-routes.png), [dört oyunculu Abyss](screenshots-alpha5/expedition/11-four-in-online-abyss.png), [ağ paneli](screenshots-alpha5/expedition/12-coop-dungeon-network.png)
- [Oynanış WebM](gameplay-alpha5.webm), iki Chromium istemcisinin aynı odadaki hareketi ve ayrılma olayı
- [Kalıcı görev defteri](../docs/TASK_LEDGER.md)

Render Free için repodaki Blueprint dalı `codex/abyss-persistent-rpg0`. Node 22.22.0, Frankfurt, `npm ci && npm run build`, `npm start`, `/health`, `NPM_CONFIG_INCLUDE=dev`. Production HTTP ve WebSocket yerelde denendi. Canlı Render servisi bu teslimatla değiştirilmedi.
