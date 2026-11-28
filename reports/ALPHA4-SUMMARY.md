# DUN & DUN: ABYSS · 0.1.0-alpha.4

## Git ve dağıtım

Depo `sarsiss12-dot/Dun-dun`. Başlangıç `67d9f51cd416189efd61bb10c11ca1272c8edc10`. Geliştirme dalı `codex/abyss-rpg-foundation0`. İlk kod checkpoint’i `7f3e98028f187bb6396691a8dc697d15299fffff`. Son teslimat ucu PR’ın Commits bölümünde. [Taslak PR #4](https://github.com/sarsiss12-dot/Dun-dun/pull/4)

Render servisinde seçilecek dal `codex/abyss-rpg-foundation0`. Node 22.22.0, Frankfurt Free, `NPM_CONFIG_INCLUDE=dev`, build `npm ci && npm run build`, start `npm start`. `/health` beklenen çıktı `{"status":"ok","version":"0.1.0-alpha.4","protocol":3}`. YAML yerel olarak ayrıştırıldı. Render Blueprint Markdown, HTML ve şema erişimi 403 ile sınırlı kaldı. Canlı deploy ve hizmet ayarı bekliyor. [Blueprint](../render.yaml) · [README](../README.md#render)

## Uygulandı

- Anatomik sağ ana silah, sol kalkan. Grip profilleri, düşük meşale ışığı geçişi, üst HUD ve kısmi ağırlıklı dirsek/diz. [Görsel rapor](ALPHA4-VISUAL-FIXES.md)
- Dört oyunculu co-op delta snapshot, güvenli resync, misafir kimliği, server XP, ölüm sonrası takım kamerası ve ortak sonuç. [Multiplayer](ALPHA4-MULTIPLAYER.md)
- Dungeon V2’de üç biyom, iki yükseklikli rampa, üç tuzak, çatlak duvar, yeni düşman rolleri ve Mezar Muhafızı. [Dungeon](ALPHA4-DUNGEON.md)
- Altı ırk, üç slot, 66 sınıf düğümü, bağımsız yerel dünya/karakter kaydı, XP/SP ve ekipman. [RPG](ALPHA4-RPG-FOUNDATION.md)
- Yerel Abyss, portal, sefer sonucu, tüccar, ekipman ve SP tezgâhları, altı yuvalı çanta ve 100 yuvalı ortak depo. [Abyss](ALPHA4-ABYSS.md)

## Kısmi ve açık işler

Tam gövde skinning, ayrıntılı basamak IK’si ve fiziksel merdivenler açık. İki oyun seviyesi eğimle bağlanıyor. Aynı XZ üzerinde üst üste odalar ve kat filtreli harita planlandı. Biyom ambiyansı ve tuzak etkisizleştirme, oda içi navigasyon, daha gelişmiş boss animasyonu, zombi ve tam ırksal yetenekler sonraki fazlar. Sınıf düğümleri incelenebilir, yetenek ve sınıf açma akışı planlandı.

Yerel arşiv gezgin ve dünyayı ayrı kimliklerle saklıyor. Aktif sefer yeniden yükleme, eşya bırakma/takas, kalıcı üretim online hesabı, online Abyss ekonomisi ve fiziksel dört oyunculu WAN testi açık. Gerçek Android sensör, yön kilidi, termal ve FPS ölçümü bekliyor. Üç basit yerel karakter kayıt akışı ve sunucunun geçici misafir profili ayrı tutuldu.

## Doğrulama ve kanıt

Alpha.3 Node 22.22.0 production build, 27 birim testi ve co-op başlangıç turu geçti. Alpha.4 Node 22.22.0 production build, HTTP/WS, PWA manifesti ve sağlık önbellek başlıkları ile SIGTERM geçti. Birim testlerinde 42 başarılı, 0 başarısız. 1.000 standart ve 1.000 yapılandırmalı seed denendi. 33 saniyelik dört WS oturumu, 50/100/200/400 ms yapay RTT, eski protokol reddi ve aynı kimlikle reconnect çalıştı. Ana Chromium regresyonunda 12 kontrol geçti. 34,25 saniyelik yeniden başlatma turunda 212 geometri/23 doku sabit kaldı ve final dispose sonrasında sayaçlar 0/0 oldu. İlk dungeon turu varsayılan ayar anahtar sırasından kaynaklanan checksum farkını yakaladı. Düzeltmeden sonra on sahne üretme/kapatma testi geçti.
[On sahne yaşam döngüsü](alpha4-dungeon-tests.json) · [İki Chromium ve iki WS](alpha4-lobby-tests.json) · [Sunucu performansı](ALPHA4-PERFORMANCE.md) · [Co-op verisi](alpha4-coop-tests.json) · [RPG tarayıcı verisi](alpha4-rpg-browser.json) · [Kamera tarayıcı verisi](alpha4-camera-tests.json)

| Kanıt | Dosyalar |
| --- | --- |
| Menü ve kamera | [Menü](screenshots-alpha4/01-menu.png), [TPS](screenshots-alpha4/03-tps.png), [FPS](screenshots-alpha4/04-fps.png) |
| Silah ve ışık | [Ön](screenshots-alpha4/rpg/12-right-sword-left-shield-front.png), [arka](screenshots-alpha4/rpg/13-right-sword-left-shield-back.png), [meşaleler](screenshots-alpha4/rpg/14-low-torch-hall.png) |
| Üç biyom ve boss | [Kül](screenshots-alpha4/rpg/17-biome-ash.png), [Çürümüş](screenshots-alpha4/rpg/17-biome-rot.png), [Ritüel](screenshots-alpha4/rpg/17-biome-ritual.png), [Mezar Muhafızı](screenshots-alpha4/rpg/18-boss.png) |
| Mobil ve performans | [Android yatay](screenshots-alpha4/regression/14-android-yatay.png), [HUD düzeni](screenshots-alpha4/regression/15-hud-duzeni.png), [performans paneli](screenshots-alpha4/regression/16-performans.png) |
| Co-op | [Dört üyeli lobi](screenshots-alpha4/06-dort-kisilik-lobi.png), [ağ paneli](screenshots-alpha4/08-ag-paneli.png), [reconnect](screenshots-alpha4/09-yeniden-baglandi.png) |
| RPG | [Oluşturma](screenshots-alpha4/rpg/03-character-creation.png), [üç slot](screenshots-alpha4/rpg/04-slots.png), [sınıf ağacı](screenshots-alpha4/rpg/05-class-tree.png), [ekipman](screenshots-alpha4/rpg/11-gear.png) |
| Koşu sonucu | [Rampa](screenshots-alpha4/rpg/07-ramp.png), [ganimet](screenshots-alpha4/rpg/09-loot.png), [Abyss dönüşü](screenshots-alpha4/rpg/10-reward-abyss.png), [ortak depo](screenshots-alpha4/rpg/15-shared-stash.png) |

[6,52 saniyelik FPS/TPS geçişi ve FPS savaş kaydı](gameplay-alpha4.webm) · [Ana Chromium ham verisi](measurements-alpha4.json) · [Node 22.22.0 birim test çıktısı](alpha4-unit-node22.txt)

Rampa, boss sahnesi ve ganimet örneklerinde çekim konumu test moduyla seçildi. Savaş, hareket, ekipman ve sonuç işlemleri production kodu üzerinden yapıldı.

Sıradaki çalışmalar fiziksel Android ve dört cihazlı WAN doğrulaması, tam humanoid rig, gerçek merdiven ve üst üste katlar, online kalıcılık ile ekipman ve yetenek gelişimi.
