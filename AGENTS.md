# DUN & DUN: ABYSS

Android yatay ekran öncelikli, PC’de de oynanabilen omuz arkası 3D aksiyon RPG. Kül Mahzeni, üç sanat yönünü ve çekirdek savaşı denemek için kullanılan P0/P1 sahnesidir. Sürüm 0.1.0-alpha.1. Eski oyun sarsiss12-dot/Dun-dun deposundaki `legacy-dun-and-dun` dalında korunur. Geliştirme dalı `codex/abyss-foundation-art0`. Main dalına yazma, geçmişi yeniden yazma veya STARS kaynaklarını kullanma.

- Model, doku, ikon, animasyon ve sesleri proje koduyla özgün üret. Paketleri yazılım kütüphaneleriyle sınırlı tut. Gerçek zamanlı 3D ile okunabilir insansı oranlar, katmanlı ekipman ve işlenmiş taş yüzeyler hedefle. Varsayılan inceleme yönü B, hedef B ile C arasında.
- Render, kamera, animasyon, ses, giriş, UI, simülasyon ve ağ arasındaki bağımlılıkları koru. Three.js yalnızca istemcide. Komutları sabit 60 Hz adımda uygula. Seed akışlarını belirgin tut. Grafik profilleri savaş ve fizik parametrelerine erişemez.
- Klavye/fare ve multitouch birlikte desteklenir. Düşük profilde saldırı hazırlığı ve etkileşim işaretleri okunmalı. Donanım ölçümü için cihazı, tarayıcıyı ve profili raporla.
- Ortak simülasyon hem yerel savaş hem sunucudaki hareket odası tarafından kullanılır. Oda protokolü sürümlenir. Online ekonomi sunucuya ait olacak. IndexedDB tercihleri sürüm 2. Karakter ve dünya kayıtları ileride bağımsız şemalar olarak yürütülmeli.
- Node 22.16+ ile `npm ci`, `npm run typecheck`, `npm test`, `npm run build`, `npm start`. Chromium ile `npm run test:browser`. Başarısız senaryoyu koru ve düzelt. Sürüm değişince package, UI ve health çıktısını birlikte güncelle.
- [Mimari](docs/ARCHITECTURE.md), [oyun tasarımı](docs/GAME_DESIGN.md), [yol haritası](docs/ROADMAP.md) ve [sonuç](reports/P0-P1-RESULT.md) devir belgeleridir. P2’de anatomiyi, ayak temasını ve sanat yönünü iyileştir. P3’te lobi ve otoriter savaş. Sonraki fazlar dünya/karakter, Abyss, ekonomi ve açık dünyayı kapsar.
- Bilinen sınırlar arasında sabit salon topolojisi, kinematik yatay çarpışma, sınırlı model LOD’u, istemci hareket interpolasyonu ve gerçek cihaz verisinin eksikliği bulunur. P0/P1 gerçeği için ölçüm raporuna bak.
