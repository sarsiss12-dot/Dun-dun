# Alpha.12 · Yetenek ve HUD regresyonu

Durum: **tamamlandı (iki Chromium, gerçek doğrulanmış SQLite)**. Fiziksel telefon doğrulaması yapılmadı.

`node tests/alpha12-skill-two-browser.mjs`: iki mobil Chromium sayfası, `production()` sunucusu ve `ABYSS_DB_PATH` ile kalıcı SQLite.

Fikstür: seviye 15, 12 SP, `farmer-1` ve kalkan. Bunun dışındaki her adım üretim arayüzünden yapıldı.

**Sonuç: 31/31 adım geçti** ([result.json](screenshots-alpha12/skill-two-browser/result.json)).

| Adım | Sonuç |
|---|---|
| Ev sahibi doğrulanmış ortak kamp odası açar, misafir katılır | geçti |
| Öğretmende öğrenme; pasif etiketli, kök G'de, aktifler sırayla Z/X'e otomatik bağlanır | geçti (iki oyuncu) |
| Sunucu her öğrenmede SP'yi bir kez düşer | geçti (sp=5) |
| Dolu X yuvası açık bir “değiştir” sunar; ilk dokunuş ezmez, onay dokunuşu sunucuda bağlar | geçti |
| Portal ile ikisi de dungeon'a girer, yetenek çubuğu görünür | geçti |
| Z/X dokunuşu sunucuda cast eder; buton sayacı sunucu cooldown'unu gösterir | geçti (4–5 sn) |
| X'e bağlanan kök teknik G ile aynı sınıf cooldown'unu paylaşır ve gösterir | geçti (hata bulundu, düzeltildi) |
| Soket koparma (4000) sonrası misafir aynı yuvalarla devam eder, dokunuş çalışır | geçti |
| 740×360, 844×390, 915×412 tam ekran: G/Z/X/B ve geçiş görünür, dokunulabilir | geçti |
| Yeni profil hibrit joystick; üç parmak (joystick + kamera + yetenek) birbirini çalmaz | geçti (CDP touch) |

Bu test sırasında bulunan hata şuydu: Z/X'e bağlanan kök teknik G cooldown'unu yayınlamıyordu. `server/sessions/room.ts` ve `client/ui/shell.ts` içinde düzeltildi.

Dürüst notlar:
- `display-mode: standalone` emülasyonu Chromium'da kabul edildi ama `matchMedia` false döndü. PWA modu bu yüzden **emüle edilemedi** ve `result.json` içinde `pwa`/`pwaMatches` olarak kayıtlı.
- 740×360'ta joystick mini haritanın altına biniyor. Bu Alpha.11'den kalan bir durum ve açık iş.
- Ekranlar: `screenshots-alpha12/skill-two-browser/*.png`.
