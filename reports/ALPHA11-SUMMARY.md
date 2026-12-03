# DUN & DUN: ABYSS · Alpha.11 · Yetenek erişimi, derin dungeon ve parti sistemleri

- Depo `sarsiss12-dot/Dun-dun`. Taban `codex/abyss-gameplay-balance0` (PR #10), HEAD `609e319cfb12971ea9c94f2f3044ba27951e144f` (uzakta doğrulandı), Alpha.10 işlevsel commit `c52672a`.
- Görev: `tasks/alpha11:prompts/ALPHA11.md`, commit `6acece05`, blob `89ab4e0e35b50a194ebe4520c187796d34c9c661`. 1–19 sıralı bölüm ve son satır `ALPHA11-END-19` doğrulandı.
- Sürüm `0.1.0-alpha.11`. Ağ protokolü 7, dungeon jeneratörü 6, yerel arşiv 2, SQLite 3, PostgreSQL 1, tercih şeması 5. **Hiçbiri değişmedi, migration gerekmedi.** Yeni aktör alanları (`rewardScale`, `tempo`, `minions`, `evadeWindow`, `evadeStamina`) ve katkı penceresi yalnız sunucu simülasyonu ve checkpoint'tedir. Checkpoint'te isteğe bağlı alan olarak doğrulanır.

**Bütün başarı oranları otomatik bot ölçümüdür, insan başarı oranı değildir.**

## Teslim

- Hedef dal `claude/abyss-depth-party0` oluşturuldu. Alpha.10 dalı `codex/abyss-gameplay-balance0` (`609e319`) üzerine kurulu, geçmiş yeniden yazılmadı.
- Aynı commit'ler oturum dalı `ccr-8d493961-nl8hno` üzerinde de durur.
- Taslak PR [#11](https://github.com/sarsiss12-dot/Dun-dun/pull/11): `claude/abyss-depth-party0` → `codex/abyss-gameplay-balance0`. Main'e merge yok.
- Son işlevsel kod commit'i `7a0bf46` (AI slotları ve sürüm), test düzeltmesi `66f11e8`. Sonraki commit'ler yalnız rapor ve kanıt içerir.
- `render.yaml` dalı `claude/abyss-depth-party0`, Node 22.22.0. Canlı Render servisi değiştirilmedi.

## Kısa sonuç

1. **Yetenek butonu saha hatası çözüldü.** Kök neden kanıtlandı: her kökün ilk öğrenilebilen yeteneği pasif ve açıklamasızdı. Bütün yetenek butonları kapalı bir paletin içindeydi ve palet her kullanımdan sonra kapanıyordu. Uzmanlık/ileri dal aktifleri yuvaya hiç girmiyordu. Bağlama sessizce eziyordu, reddedilen basış sessizdi. Gerçek arayüzle yeniden üretimde Alpha.10 kodu 17 adımın 14'ünde başarısız oldu, düzeltilmiş kod 20/20 geçti. Sunucu yolu ayrıca test edildi. [Skill raporu](ALPHA11-SKILL-HUD.md)
2. **Derinlik yeniden anlam taşıyor.** Sınırlı, sefer başında kilitlenen eğri: can, hasar, ödül ve tuzak ayrı eğrilerde, kademe eşiklerinde davranış (elit ek düşman, saldırı temposu, boss duruşu). Derinlik 1 Alpha.10 ile aynı. Bot Öğrenci derinlik 145 yerine 24'te duvara çarptı. [Derinlik raporu](ALPHA11-DEPTH-PROGRESSION.md)
3. **Solo %28 → %42 (aynı bot).** Ana neden Çürümenin Efendisi'nin solo minyon kotası (solo Efendi öldürme 3/17 → 11/12). Serseri'ye Gölge Adımı kimliği eklendi. Tecrübeli bot Serseri ile 0'dan 3 başarıya çıktı. Acemi botta en başarılı kök Serseri oldu (9/36): sorunun bir kısmı temkinli bot politikası. [Solo/co-op raporu](ALPHA11-SOLO-COOP.md)
4. **Grup altını/XP'si: varsayılan değişmedi.** Katkı penceresi (son 20 sn'de gerçek hasar, etkili şifa, koruma, blok/parry, durum etkisi, diriltme) deney bayrağı olarak uygulandı ve ölçüldü. 3–4 kişide sıfır altın %8–10'dan %0'a iniyor, AFK payı %0–1. Karar kullanıcıda. [Ödül raporu](ALPHA11-PARTY-REWARDS.md)
5. **`test:browser` masaüstü kök nedeni bulundu ve düzeltildi.** Testin kendisi yazılım render'ında (~2 fps) tek tuş karesinde 30–60 simülasyon adımı yürütüyordu. Ürün kodu değişmedi, bekleme gevşetilmedi, oyuncuya dokunulmazlık verilmedi. Masaüstü ve mobil bölüm geçti.
6. AI-001'in ilk gerçek dilimi: saldırı slotları. Grup baskısı sayıdan davranışa kaydı. Üçlü/dörtlü bot başarısı Alpha.10'daki %91/93'ten %67/77'ye indi (slotlar kapalıyken %77/84). Bu, Alpha.10'un "kalabalık parti fazla kolay" bulgusuna yöneliktir ama insan sahasında okunurluğu doğrulanmalı. Kalan AI işleri açık. [AI raporu](ALPHA11-AI.md)

## Bölüm durumu (§1–§19)

| § | Konu | Durum |
| --- | --- | --- |
| 1 | Depo, taban, teslim | Taban ve görev blob'u doğrulandı. Teslim yukarıda |
| 2 | Kaynak ve regresyon tabanı | Alpha.10 testleri son kodda yeniden çalıştırıldı (aşağıda) |
| 3 | Sabit tasarım ve sınırlar | Korundu: ilk alan sahipliği, %100/%50 altın, ölümde XP/SP, tekil boss/scored, Abyss kuralı, 66 düğüm, altı ırk |
| 4 | P0 yetenek butonu | **Yapıldı** (UX-012) |
| 5 | P0 yetenek uçtan uca kabul | **Yapıldı**: yerel tarayıcı (öğren → otomatik ata → dungeon → dokun → simülasyonda kullanım → bekleme etiketi, 740/844/915 ve masaüstü), sunucu yolu (öğren, bağla, yeniden bağlan, restore). İki tarayıcılı çevrimiçi video yok |
| 6 | P0 derinlik eğrisi | **Yapıldı** (BAL-005). Boss derinlik varyantları yok |
| 7 | P0 Serseri ve solo adaleti | **Kısmi**: Gölge Adımı + Efendi kotası + bot v3. Serseri tecrübeli botta hâlâ zayıf (3/26). İnsan sahası gerekli |
| 8 | P0 grup altını/XP katkı deneyi | **Deney yapıldı**, varsayılan değişmedi (ECON-004) |
| 9 | P1 stat tavanı ve uzun ilerleme | **Yapıldı**: Çeviklik/Algı etkili tavan 15 (RPG-007). Uzun ilerleme 150 seferle ölçüldü |
| 10 | Denge ölçümü | **Yapıldı**: 13 kol, aynı bot sürümü, ham JSON [alpha11-raw](alpha11-raw/) |
| 11 | P1 AI | **Kısmi**: saldırı slotları (AI-002). Uzun takip, arka hat, tehdit, gizlilik başlanmadı |
| 12 | P1 boss ve combat hissi | **Kısmi**: Efendi solo kotası, derinlik duruşu. Varyantlar ve vuruş geri bildirimi başlanmadı. [Açık alanlar](ALPHA11-OPEN-AREAS.md) |
| 13 | P1 eşya/yetenek/karakter görselleri | **Kısmi**: yetenek çubuğu ve HUD konumu, stat kartı. Eşya silüetleri, karşılaştırma, ikonlar, ırk oranları başlanmadı |
| 14 | P1 dungeon mimarisi | **Kısmi**: derinlik tuzak eğrisi ve elit ek düşman. Biyom mimarisi ve yeni tuzaklar başlanmadı. Jeneratör değişmedi |
| 15 | P2 yoldaş, NPC, ses | Başlanmadı |
| 16 | P0 multiplayer, kalıcılık | Aşağıda. Gerçek PostgreSQL ve fiziksel WAN açık. [Multiplayer raporu](ALPHA11-MULTIPLAYER-PERSISTENCE.md) |
| 17 | P0 mobil UX ve performans | Yetenek çubuğu 740/844/915 ve masaüstünde hit-test. Otoriter tick ölçüldü. Fiziksel cihaz yok. [Performans](ALPHA11-PERFORMANCE.md), [saha listesi](ALPHA11-FIELD-TEST.md) |
| 18 | Test ve kanıt | Aşağıda |
| 19 | Görev defteri ve rapor | [TASK_LEDGER](../docs/TASK_LEDGER.md) tüm eski ID'leri korur. Yeni: UX-012, BAL-005, BAL-006, ECON-004, AI-002, RPG-007, TEST-001 |

## Yetenek kök nedeni ve kanıt

Önce/sonra ekran görüntüleri: [önce HUD](screenshots-alpha11/skill-hud-before/03-dungeon-hud.png), [sonra HUD](screenshots-alpha11/skill-hud/03-dungeon-hud.png), [kullanım sonrası](screenshots-alpha11/skill-hud/04-after-cast.png), [740×360](screenshots-alpha11/skill-hud/05-740x360.png). Önce/sonra sonuç dosyaları: [önce](screenshots-alpha11/skill-hud-before/result.json), [sonra](screenshots-alpha11/skill-hud/result.json).
Önce/sonra WebM: [önce](screenshots-alpha11/skill-hud-before/skill-hud.webm), [sonra](screenshots-alpha11/skill-hud/skill-hud.webm) (`ABYSS_SKILL_VIDEO=1`, CDP screencast).

## Derinlik eğrisi

`shared/combat/tuning.ts` → `alpha11.depth`. Bantlı eğim, derinlik 100'de durur.

| Derinlik | Can | Hasar | Ödül | Tuzak | Saldırı aralığı | Ek |
| ---: | ---: | ---: | ---: | ---: | ---: | --- |
| 1 | ×1 | ×1 | ×1 | ×1 | ×1 | Alpha.10 ile aynı |
| 10 | ×1,36 | ×1,18 | ×1,45 | ×1,27 | ×1 | 6+ elit odada ek düşman |
| 30 | ×1,80 | ×1,42 | ×1,85 | ×1,57 | ×0,90 | 21+ boss duruş eşiği 70 |
| 50 | ×2,04 | ×1,56 | ×2,05 | ×1,73 | ×0,86 | |
| 100+ | ×2,29 | ×1,71 | ×2,30 | ×1,93 | ×0,86 | tavan |

## Denge ölçümü (bot v3, terminal sefer)

| Kol | Solo | 2 | 3 | 4 |
| --- | ---: | ---: | ---: | ---: |
| Alpha.10 | 28% | 56% | 91% | 93% |
| Alpha.11 | 42% | 64% | 67% | 77% |
| Alpha.11 doğrulama seed | 35% | 65% | 67% | 75% |
| Alpha.11 acemi bot | 16% | 28% | 19% | 21% |

## Testler ve ortam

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

## Açık kalanlar ve bilinmeyenler

- Fiziksel Android, kurulu PWA, WAN ve iki telefonlu saha bu fazda yok. Hiçbir saha maddesi "doğrulandı" sayılmadı.
- Gerçek PostgreSQL 17.12 kontratı: bu konteynerde ayrılmış veritabanı yok, çalıştırılmadı. SQL ve şema değişmedi. Üretim PG açık.
- Render canlı servisi değiştirilmedi, deploy yapılmadı. Üretim HTTP/HTTPS/WSS smoke yapılmadı.
- Katkı ödül kuralının açılması kullanıcı onayı bekliyor. Deney kuralları için oyun içi açıklama yok.
- Bot altını ekipmana harcamıyor. Derinlik 20–50 dengesi ekipmanla yeniden ölçülmeli.
- Alpha.10'un açık bıraktığı 28 bölüm kapsamından burada ele alınmayanlar (boss varyantları, vuruş geri bildirimi, eşya görselleri ve karşılaştırma, biyom mimarisi, yoldaş bekletme, NPC, ses) [açık alanlar](ALPHA11-OPEN-AREAS.md) belgesinde ve görev defterinde durur.

## Sonraki görev önerisi

1. Saha: iki telefonla [kontrol listesi](ALPHA11-FIELD-TEST.md). Özellikle yetenek akışı, Serseri ve AI slotlarının okunurluğu.
2. Karar: katkı altını (B) veya altın+XP (D).
3. AI-001: ranged/caster arka hat ve tehdit tablosu, ardından solo/co-op dengesini yeniden ölçmek.
4. Boss derinlik varyantları ve eşya karşılaştırma paneli.
