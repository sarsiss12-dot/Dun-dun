# DUN & DUN: ABYSS · Alpha.12 · AI, boss, karşılaştırma ve onaylı D ödülü

- Depo `sarsiss12-dot/Dun-dun`. Taban Alpha.11 dalı `claude/abyss-depth-party0`, HEAD `ca1cd1313e583d551fb82b3ede66bd718ae64078` (PR #11).
- Görev dosyası: `tasks/alpha12:prompts/ALPHA12.md`, blob `b16771c147c99f0e255853d2dce61215688421d9`. Dosyanın tamamı okundu; 1–15 sıralı bölüm ve son satır `ALPHA12-END-15` doğrulandı.
- Sürüm `0.1.0-alpha.12`.
- Değişmeyen sürümler: ağ protokolü 7, dungeon jeneratörü 6, yerel arşiv 2, SQLite 3, PostgreSQL 1, tercih şeması 5. **Migration gerekmedi.**
- Yeni alanların tamamı isteğe bağlı ve eski günlükler geçerli:
  - aktör: `variant`, `marks`, `sealBreak`
  - checkpoint: `threat`, `lostSight.searched`
  - olay: `omen`

**Bütün başarı oranları otomatik bot ölçümüdür, insan başarı oranı değildir.** Fiziksel Android, kurulu PWA, WAN ve üretim PostgreSQL doğrulaması yapılmadı.

## Teslim
- Geliştirme dalı `claude/abyss-ai-combat-art0`, Alpha.11 HEAD `ca1cd13` üzerine kurulu. Geçmiş yeniden yazılmadı, force push yok. Aynı commit'ler oturum dalı `ccr-8d493961-nl8hno` üzerinde de var.
- Taslak PR: `claude/abyss-ai-combat-art0` → `claude/abyss-depth-party0` ([#12](https://github.com/sarsiss12-dot/Dun-dun/pull/12)). Main'e merge yok.
- Son işlevsel ürün commit'i `fc783c9` (sürüm). Son ürün kodu değişikliği `aec14cf`. `15e1001` yalnız test düzeltmesidir. Sonraki commit'ler rapor ve kanıttır. Son test hash'i: `ee612d8` (30 dk soak bu commit üzerinde; ürün kodu `fc783c9` ile aynı).
- `render.yaml`: dal `claude/abyss-ai-combat-art0`, Node 22.22.0, `npm ci && npm run build`, `npm start`, `/health`. Canlı Render (https://dun-and-dun-abyss.onrender.com) **değiştirilmedi ve deploy edilmedi.**

## Kısa sonuç
1. **D seçeneği varsayılan.** Kullanıcının açık onayıyla `alpha12` profili katkı altını ve katkı kill XP'sini env olmadan üretimde açar.
   - Kural sefer başında kilitlenir ve checkpoint'e yazılır. Eski günlükler eski kuralla biter.
   - İlk alan item sahipliği ve 50/100 sonuç kuralı değişmedi.
   - Bildirim satırı toplamı, payı, kişi sayısını ve pay almama nedenini gösterir.
   - Bot A/B'de 2–4 kişide sıfır altın alan oyuncu oranı %4–18'den %0'a indi. AFK oyuncu 62 oyuncu-seferde 0 altın aldı. [Ödül](ALPHA12-PARTY-REWARDS.md)
2. **Yetenek regresyonu iki tarayıcıda 31/31.** Gerçek doğrulanmış SQLite üzerinde öğren → otomatik Z/X → onaylı değiştir → portal → dokun → sunucu cooldown'u → yeniden bağlan → 740/844/915 tam ekran → üç parmak. Bulunan hata (Z/X'teki kök tekniğin G cooldown'u) düzeltildi. [Regresyon](ALPHA12-SKILL-REGRESSION.md)
3. **AI tehdit tablosu, arka hat ve arama.**
   - Tehdit yalnız gerçek sonuçlardan gelir.
   - Destek tehdidi bölünür. Değerler tavanlı, sönümlü, histerezisli ve checkpoint'tedir.
   - Okçular sınırlı pencerede geri çekilir. Hedefini kaybeden düşman iki noktayı yoklayıp vazgeçer.
   - 30 sn karışık grup izinde 5 hedef değişimi var, yakın dövüşçüler 90 örneğin 7'sinde şifacıda.
   - [AI](ALPHA12-AI.md)
4. **Üç boss derinlik varyantı.** Derinlik 11/21/31'de Mezar çatlağı, Çürüme gölü ve Kara mühür. Commit anında telegraph, dodge/çık/kır karşı oyunu ve kademe 3 ekleri var. Senaryolu logda tepkili oyuncu çatlaktan 0 isabet aldı, mühür 2–6 kez kırıldı. [Boss](ALPHA12-BOSSES.md)
5. **Vuruş hissi**: kozmetik silah geri tepmesi ve malzeme vuruş sesi. [Savaş](ALPHA12-COMBAT.md)
6. **Eşya karşılaştırma** gerçek oyun hesabıyla yapılır; sahte DPS yok. Yerel ve online çanta ile tüccarda çalışır. [Item](ALPHA12-ITEM-ART.md)
7. **Harcayan bot.** Aynı seed ve config ile uzun solo ilerlemede eski bot Çiftçi 14/300 ve Öğrenci 33/300 başarıda kaldı. Yeni bot 139/159 ve 271/300'e çıktı.
   - Ana fark eğitilmemiş SP ve yükseltme.
   - Bulgu: derinlikte para yutağı yok; yeni bot bile 15–23 bin altın biriktiriyor.
   - Serseri her iki botla ~%2.
   - [Denge](ALPHA12-BALANCE.md)
8. **Biyom koridor motifleri** (yalnız render, checksum aynı) ve **NPC ipucu kartları** eklendi. [Dungeon](ALPHA12-DUNGEON.md)
9. **`test:camera` kararsızlığı** düzeltildi.
   - Kök neden: canlı laboratuvarın düşmanları boşta duran oyuncuyu her profilde 559 tick'te yeniyor. Yavaş yazılım render'ında bölüm bundan uzun sürebiliyordu.
   - Düzeltme: her zamanlı bölüm laboratuvarın kendi “yeniden başlat” düğmesiyle başlar. Ölümsüzlük yok, timeout uzatılmadı.
   - Sonuç: yük altında 2/4 hata → 4/4 geçti.

## Bölüm durumu (§1–§15)

| § | Konu | Durum |
|---|---|---|
| 1 | Depo, başlangıç, teslimat | Dal ve taban doğrulandı. Teslim yukarıda |
| 2 | Kaynaklar ve korunacak mekanikler | Korundu: ilk alan sahipliği, 50/100, 66 düğüm, altı ırk, derinlik 100 tavanı, stat tavanı 15, protokol 7, jeneratör 6 |
| 3 | P0 D varsayılan | **Yapıldı** (ECON-004 Doğrulandı). Test env'siz varsayılanı doğrular |
| 4 | P0 skill/HUD regresyonu | **Yapıldı** (UX-012). PWA standalone emüle edilemedi (kayıtlı) |
| 5 | P1-A tehdit ve hedef seçimi | **Yapıldı** (AI-001 Kısmi: kapı kuyruğu ve algı açık) |
| 6 | P1-A arka hat, navigasyon, algı | **Kısmi**: arka hat ve son görülen konum araması var. Ses/ışık algısı ve kat geçişli takip yok |
| 7 | P1-B boss varyantları | **Yapıldı** (BOSS-001). Video ve özel model yok |
| 8 | P1-B savaş hissi ve ses | **Kısmi**: geri tepme ve malzeme sesi var. Hit-stop, yeni müzik ve uzun ses testi yok |
| 9 | P1-C karşılaştırma ve görsel kalite | **Karşılaştırma yapıldı** (UX-013). 3D item silüeti, rarity ve yetenek motifi açık (ART-008) |
| 10 | P1-C karakter oranları ve kıyafet | **Açık** (ART-004/007, ANIM-003). Kod değişikliği yok, boy şikâyeti kapatılmadı |
| 11 | P1-D dungeon mimarisi | **Kısmi** (WORLD-007): altı biyom koridor motifi. Oda mimarisi, ikinci merdiven, düşme/kurtarma ve yeni tehlikeler açık |
| 12 | P2 yoldaş, NPC, öğretici | **Kısmi**: NPC ipucu kartları (NPC-001), yoldaş tehdit payı. Bekle/takip komutu ve müzik açık |
| 13 | Hedefli denge ve bot | **Yapıldı** (BAL-007): harcayan bot, eski/yeni, D/ilk alan/AFK, AI ve boss ablasyonu, uzun ilerleme. 20/30/50 fikstürü ve 134 / 7/58/211 solo zincirleri yok |
| 14 | Regresyon, performans, multiplayer | **Yapıldı** (aşağıda, [performans](ALPHA12-PERFORMANCE.md)). 30 dk 4WS soak son kodda: geçti: 1 808 sn, 24 oda sıfırlaması, 23 yeniden bağlantı (RTT 0/50/100/200/400 ms ve jitter), en uzun 622 ms, dört istemci aynı checksum `8d97e106`. PG17 kontratı ve fiziksel WAN yok |
| 15 | Öncelik, rapor, teslim | Bu rapor, 13 konu raporu, ham JSON, ekranlar, defter ve belgeler |

## Testler (son kod, [log](alpha12-raw/regression/summary.txt))
- Geçti:
  - `npm run typecheck`, `npm run build`, `npm test` (**285/285**; Alpha.11 tabanı 259)
  - `test:browser` (masaüstü + mobil), `test:coop`, `test:lobby`, `test:dungeon`, `test:rpg`, `test:storage`, `test:economy` (+ `ABYSS_TEST_CRASH=1`), `test:combat-browser`, `test:server-performance`, `test:expedition`, `test:profile`
  - `alpha7-fullscreen`, `alpha7-world-browser`, `alpha8-summon-coop`, `alpha8-summon-browser`, `alpha9-death-browser`, `alpha9-touch-browser`, `alpha9-rpg-ui`, `alpha10-stat-ui`
  - `alpha11-skill-hud`, `alpha11-skill-online`
  - Yeni: `alpha12-skill-two-browser`, `alpha12-compare-ui`, `alpha12-biome-corridors`
- `test:camera`: önce kararsız çıktı (yukarıdaki 9. madde). Düzeltmeden sonra 4/4 geçti.
- Yeni birim testleri: `alpha12-rewards` (9), `alpha12-ai` (7), `alpha12-bosses` (6), `alpha12-compare` (3), `alpha12-feedback` (1).
- Çalıştırılmadı:
  - Gerçek PostgreSQL 17.12 kontratı (ayrılmış test deposu yok).
  - Render üretim duman testi (canlı servis değiştirilmedi).
  - Fiziksel cihaz ve WAN.
  - 8000 seed graph doğrulaması (graph değişmedi).

## Raporlar
[Ödül](ALPHA12-PARTY-REWARDS.md) · [Yetenek regresyonu](ALPHA12-SKILL-REGRESSION.md) · [AI](ALPHA12-AI.md) · [Boss](ALPHA12-BOSSES.md) · [Savaş](ALPHA12-COMBAT.md) · [Item](ALPHA12-ITEM-ART.md) · [Karakter](ALPHA12-CHARACTER-ART.md) · [Dungeon](ALPHA12-DUNGEON.md) · [Denge](ALPHA12-BALANCE.md) · [Performans](ALPHA12-PERFORMANCE.md) · [Multiplayer/kalıcılık](ALPHA12-MULTIPLAYER-PERSISTENCE.md) · [Saha](ALPHA12-FIELD-TEST.md) · [Açık alanlar](ALPHA12-OPEN-AREAS.md) · [Görev defteri](../docs/TASK_LEDGER.md)

## Sonraki iş
1. Fiziksel iki telefon sahası ([kılavuz](ALPHA12-FIELD-TEST.md)): D payı, AFK, boss telegraph okunurluğu, yetenek ve yeniden bağlanma.
2. Derinlik para yutağı (derin stok veya rütbe 4+) ve AFK'ya göre parti ölçeği. İkisi de insan verisiyle karar verilmeli.
3. ART-008 silah ve zırh aile silüetleri, ardından karakter oranları ve skinning.
4. Oda ölçeğinde biyom mimarisi, ikinci merdiven, düşme/kurtarma.
5. Yoldaş bekle/takip komutu ve Serseri bot/kit analizi.
