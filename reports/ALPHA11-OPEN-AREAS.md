# Alpha.11 · Boss, combat, görsel, dungeon, yoldaş/NPC/ses

Bu belge `ALPHA11-BOSSES`, `ALPHA11-COMBAT`, `ALPHA11-UI-ART` ve `ALPHA11-DUNGEON` raporlarının açık eşdeğeridir. Bu faz P0 skill erişimi, derinlik, Serseri/solo, katkı ödül deneyi, stat tavanı, masaüstü tarayıcı testi ve AI saldırı slotlarına harcandı. Aşağıdaki P1/P2 maddelerin çoğu **başlanmadı**. Başlanmamış iş yapılmış gibi gösterilmedi.

## §12 Boss ve combat hissi (BOSSES / COMBAT)

| Madde | Durum | Kanıt |
| --- | --- | --- |
| Çürümenin Efendisi solo minyon kotası | **Yapıldı** (`bossMinions` [1,2,2,2], aktör alanı `minions`, checkpoint'te taşınır) | Solo Efendi öldürme bot ölçümü α10 3/17 → α11 11/12. `tests/alpha11-party.test.ts` |
| Derinlik 21+ boss duruş eşiği 70 | **Yapıldı** | [derinlik raporu](ALPHA11-DEPTH-PROGRESSION.md) |
| Partide steady/stance break, solo zırhsız | Korundu (COM-005) | Alpha.10 birim testleri geçiyor |
| Boss/phase/loot restore ve scored tekilliği | Korundu | birim + `test:economy` |
| Mevcut üç boss için derinlik varyantı (yeni saldırı karışımı, telegraph, faz davranışı) | **Başlanmadı** | – |
| Vuruş geri bildirimi (yerel recoil, malzeme sesi/efekti, kozmetik hitstop, kamera impulse) | **Başlanmadı** | – |
| 14 yakın dövüş ailesi followup, yay/arbalet reload, iki el IK, mızrak/asa/dirgen | **Başlanmadı** (COM-003 kısmi kalır) | – |
| Boss'a özgü ganimet silüeti ve nadirlik kimliği | **Başlanmadı** | – |
| 1–4 kişilik gerçek boss videosu | Yok | – |

Boss ölçümü (bot, aynı seed): solo Efendi'de α10'da 12 ölüm, α11'de en sık solo ölüm nedenleri muhafız/şövalye/Başrahip oldu ([solo/co-op raporu](ALPHA11-SOLO-COOP.md)). Boss medyan süresi 15–19 sn (α10 12–19 sn).

## §13 Eşya, yetenek ve karakter görselleri (UI-ART)

| Madde | Durum |
| --- | --- |
| Yetenek paleti ve HUD editörü konumu (P0 ile birlikte) | **Yapıldı.** `skills` HUD öğesi taşınabilir, normalize konum, 740×360'ta görünür ([skill raporu](ALPHA11-SKILL-HUD.md)) |
| Yetenek düğmesinde kök/ırk ikonu, bekleme/mana/stamina etiketi | **Yapıldı** (mevcut SVG motifleriyle) |
| Stat eğitim kartında etkili tavan metni | **Yapıldı** (Çeviklik/Algı 15) |
| 141+6 yetenek için özgün ikon motifleri, rank A/B görseli | Başlanmadı |
| Silah/zırh aile silüetleri ve malzeme, nadirlik görsel farkı | Başlanmadı |
| Eşya karşılaştırma paneli (gerçek mevcut/aday değerleri) | Başlanmadı |
| Esnek giysi, skinning, ırk oranları A/B, kullanıcı boy şikayeti | Başlanmadı. Alpha.9 ölçüleri aynı (cüce 1,498, ork 1,954, insan 1,798, elf 1,933, Külsoylu 1,834, sürüngen 1,728). Boy şikayeti açık |
| Online/yerel güvenli kozmetik Creator düzenleme | Başlanmadı |

## §14 Dungeon mimarisi, derin kat ve tuzaklar (DUNGEON)

| Madde | Durum |
| --- | --- |
| Derinlikle tuzak hasarı eğrisi (`hazardScale`) | **Yapıldı**, sefer başında kilitli, checkpoint'te yeniden hesaplanır |
| Derinlik 6+ elit odada ek düşman | **Yapıldı** (jeneratör grafiği değişmeden, takviye olarak) |
| Jeneratör 6 ve 3/4/5 checksum | Değişmedi, `test:dungeon` |
| Biyom başına oda silüeti, malzeme, dekor ayrımı | Başlanmadı |
| Derin katta yeni oda kombinasyonu, 2+ bağlantı/merdiven | Başlanmadı (jeneratör grafiği değişmedi, sürüm bump gerekmedi) |
| Buz kayma, taş çökme, lanet tuzakları; disarm; uçurum düşme/kurtarma | Başlanmadı |
| 8000 graph doğrulaması, 3D merdiven/köprü videosu | Bu fazda tekrarlanmadı |

## §15 Yoldaş, NPC ve ses (P2)

Başlanmadı. Çağırma bekletme komutu (SUM-001), NPC diyalogları ve yeni ses motifleri açık. Katkı deneyinde çağrılan yoldaşın hasarı sahibine yazılır, çift sayılmaz (birim testi). Yoldaş ayrı ödül almaz.

## Sonraki görev için öneri

1. AI-001'in kalan dilimi: ranged/caster arka hat ve tehdit tablosu. Grup dengesini bu iki davranış belirliyor.
2. Boss derinlik varyantı: üç boss için birer yeni saldırı ve telegraph.
3. Eşya karşılaştırma paneli. Bot altını harcamıyor, insan oyuncunun karar vermesi için gerçek değer karşılaştırması gerekiyor.
4. Vuruş geri bildirimi (yalnız sunum katmanı).
