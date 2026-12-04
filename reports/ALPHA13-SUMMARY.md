# DUN & DUN: ABYSS · Alpha.13

- Depo `sarsiss12-dot/Dun-dun`. Taban `claude/abyss-ai-combat-art0`, `21911281ae66e48870b11b43d23f64dafa6abe9c`, önceki PR #12.
- Hedef `codex/abyss-multiplayer-creator0`. Ürün checkpoint’leri `1b985eb` ve `05a3c6a`. Son işlevsel commit `ae0b75c058360f517534ce9ece34b3bf03dea8ad`. [Alpha.12 tabanlı taslak PR #13](https://github.com/sarsiss12-dot/Dun-dun/pull/13)
- Sürüm `0.1.0-alpha.13`, ağ 8, jeneratör 6, arşiv 2, SQLite 3, PostgreSQL 1 ve istemci tercihleri 5. [Ağ ve kalıcılık](ALPHA13-MULTIPLAYER-PERSISTENCE.md)
- `tasks/alpha13:prompts/ALPHA13.md` tamamen okundu. Sıralı 1–16 ve `ALPHA13-END-16` doğrulandı. Blob `919a3054d9cc0b8c08fbfb30f18601cb8fe4a3a9`. [Görev dosyası](https://github.com/sarsiss12-dot/Dun-dun/blob/tasks/alpha13/prompts/ALPHA13.md)

## İki P0 sonucu

Alpha.12 üretim tarayıcısında geçici menüde gezgin ve dünya seçimi yoktu. Geçici `join` adı ve kök kiti gönderiyor, sunucu görünüşü yapılandıracak karakteri yalnız kalıcı profilden alıyordu. Alpha.13 ortak lobi kurulmadan önce iki ayrı seçim yapar. Geçici oda ad/ırk/kök/görünüş ve dünya şablonuyla gerçek yeni gezgin başlatır. Doğrulanmış oyun aynı girişten sahipliği denetlenen gezgin ve dünyanın kaydını kullanır. [Önce/sonra](ALPHA13-MULTIPLAYER-UX.md) · [İlerleme sınırı](ALPHA13-TEMPORARY-RPG.md)

İnsan, Elf, Cüce, Ork, Külsoylu ve Sürüngen Halkı farklı kafatası kesitleri, yüz çıkıntıları ve göz yuvaları kullanır. Birleşik yüz yüzeyinde elmacık, burun köprüsü, çene ve dudak hacmi şekillenir. Rastgele Görünüş isim, ırk ve kök seçimini korur, tek adım Geri Al sağlar. [A/B yüzler ve tam boy](screenshots-alpha13/portrait/) · [Karakter sanatı](ALPHA13-CHARACTER-ART.md) · [Rastgele Görünüş](ALPHA13-CREATOR-RANDOM.md)

## Bölüm durumları

| Bölüm | Durum | Kanıt ve açık iş |
| ---: | --- | --- |
| 1 | Doğrulandı | Taban, iki P0 checkpoint, hedef dal ve taslak PR. |
| 2 | Doğrulandı | Alpha.12 Node 22.22.0, 285/285 birim ve build. Ağ sürümü 8’e geçti. |
| 3 | Doğrulandı | Alpha.12 geçici menünün karakter ve dünya alanları yok, gelen üyenin avatarı yok. Gerçek üretim tarayıcısı. |
| 4 | Kısmi | Oda giriş kartları, bağlantı durumu, seçim, paylaşım, gerçek lobi ve hazır durumları. Fiziksel cihaz ve davet bildirimi açık. |
| 5 | Doğrulandı | 18 ırk/kök otoriter doğuşu, iki farklı gezginle geçici ve kalıcı browser akışı. |
| 6 | Doğrulandı | Geçici yeni dünya/seçili şablon, ortak portal, seed eşleşmesi, başarı ve yenilgi ödeme sınırı. |
| 7 | Kısmi | Yerel Abyss daveti ve başarısız bağlantıda geri dönüş, online davet/erişim denetimi, aktif yerel sefer uyarısı. Aktif yerel sefer aktarımı ve üye çıkarma açık. |
| 8 | Saha bekliyor | Altı yeni yüz, ortak model, eş kadrajlı gerçek Alpha.12/13 karşılaştırması. |
| 9 | Kısmi | Cüce/ork/Külsoylu silüeti ve boyun; mevcut altı rig. Tam giyim, el IK ve FPS retarget matrisi açık. |
| 10 | Doğrulandı | Ortak kozmetik zar ve geri alma, 180 değişmezlik işlemi, yatay Creator kontrolleri. |
| 11 | Kısmi | Lobi/Abyss katılımı, mevcut üyede aktif reconnect, sefer ortası yeni üyenin açıkça reddi. Kalıcı bekleme kuyruğu ve kick açık. |
| 12 | Açık | Mevcut item kıyası ve biyomlar devam eder. Daha geniş ekipman/oda mimarisi bu fazın P0 teslimatına girmedi. |
| 13 | Açık | Yeni AI, istatistik dengelemesi ve yoldaş komutu ayrı iş. |
| 14 | Kısmi | İki geçici ve iki kalıcı Chromium istemcisi, 289/289 birim, dört WebSocket uzun koşu. Fiziksel Android ve WAN açık. |
| 15 | Kısmi | Görsel A/B, Node 40 rig ölçümü ve performans kanıtı. Uzun fiziksel termal, mesafe ve clipping matrisi açık. |
| 16 | Doğrulandı | Görev defteri, Render hedefi, kanıtlar ve Alpha.12 tabanlı taslak PR. |

## Doğrulama ve saha

Geçici ve kalıcı üretim browser denemesinde Cüce Çiftçi ve Sürüngen Öğrenci, 740×360 ve 844×390 oturumlarından aynı lobiye, ortak Abyss’e ve yürüyerek aynı dungeon checksum’ına ulaştı. İki kalıcı profil ayrı SQLite oturumlarından açıldı. Dört WebSocket istemcisi 30 dakika 37,65 saniye boyunca 24 oda yenilemesi ve 23 yeniden bağlantı tamamladı. Dünya şablonu ve panel ayrımı istemci düzeltmelerinden sonra sunucu derlemesi bayt düzeyinde eşleşti. [Geçici akış](alpha13-temporary-flow.json) · [Kalıcı akış](alpha13-verified-flow.json) · [Uzun koşu](alpha13-raw/soak-4ws.json) · [31/31 çevrimiçi yetenek](screenshots-alpha13/skill-two-browser/result.json)

Canlı Render dağıtımı yapılmadı. Hedef dal `codex/abyss-multiplayer-creator0`, Frankfurt Free, Node 22.22.0, `/health` v0.1.0-alpha.13 ve protokol 8. Üretim PostgreSQL ve iki fiziksel cihaz doğrulaması açık. [Saha adımları](ALPHA13-FIELD-TEST.md) · [Açık işler](ALPHA13-OPEN-AREAS.md) · [Görev defteri](../docs/TASK_LEDGER.md)

## Raporlar

- [Multiplayer V2](ALPHA13-MULTIPLAYER-UX.md) · [Geçici RPG](ALPHA13-TEMPORARY-RPG.md) · [Oyun içi davet](ALPHA13-IN-GAME-INVITE.md) · [Multiplayer kalıcılığı](ALPHA13-MULTIPLAYER-PERSISTENCE.md)
- [Karakter](ALPHA13-CHARACTER-ART.md) · [Creator ve Rastgele Görünüş](ALPHA13-CREATOR-RANDOM.md) · [Ekipman](ALPHA13-ITEM-ART.md) · [Dungeon](ALPHA13-DUNGEON.md) · [Performans](ALPHA13-PERFORMANCE.md)
