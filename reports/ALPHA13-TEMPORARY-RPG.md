# Alpha.13 · Geçici RPG odası

Yerel gezginden ad, görünüş, ırk ve kök alınır. Sunucu oturum ve karakter kimliğini üretir, başlangıç donanımı ve statları ortak karakter kurallarından kurar. Yerel eşya, altın, XP/SP, beceri ve aktif sefer alana taşınmaz. Yeni dünya veya yerel şablon ad/seed/üretim seçenekleriyle yeni derinlik 1’den başlar. [Şablon kuralı](../shared/rpg/guest.ts) · [18 doğuş ve sonuç testleri](../tests/alpha13.test.ts)

Oda belleğinde gerçek sefer çantası, eşya alma/bırakma ve sarf, eğitim, ekipman ve kişisel 100 yuvalı depo çalışır. Eğitim aynı SP ve sınıf kuralını kullanır. Konum ve işlem kimlikleri oda otoritesinde denetlenir. Tüccar ve doğrulanmış oyuncu takası kalıcı profil gerektirir. Sarf sınırı 3 veya İnsan için 4. Seferdeki yeni altın başarıda tam, yenilgide yarı oranla eklenir. Başarıdan sonra ev sahibinin geçici dünya derinliği ilerler. Bu kayıt sunucu süreci bittiğinde sona erer. [Oda uygulaması](../server/sessions/room.ts)
