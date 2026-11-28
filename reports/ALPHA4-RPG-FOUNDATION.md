# Alpha.4 · RPG temeli

## Uygulandı

Altı ırk canlı özgün 3D görünümle sunulur. Ad, ırk, Çiftçi/Serseri/Öğrenci kökü, vücut, ten, yüz, saç, sakal ve göz seçilir. Başlangıç ekipmanı paçavra ve kök silahıdır. Üç yerel yuva, korumalı silme, 66 sınıf düğümü ve ayrı dünya kayıtları var. Karakter önizlemesi sürükleme veya butonla döndürülür ve yakınlaştırılır.

Yerel IndexedDB arşivi önceki geçerli kaydı, versiyonlu migration ve boyut sınırını saklar. Dünya ve karakter verileri kimlik bazında ayrılır, sonuç ikisini tek transaction’da uygular. JSON arşivi dışa ve içe aktarılabilir. Keşifte düşman XP’si, seviye ve 2 SP/seviye, başarı bonusu ve ölüm/başarı altın kuralı çalışır. Altı yuvalı çantada eşya ID’si korunur. Sandık eşyası çanta doluysa yerde kalır. Kuşanma çantadaki eski eşyayla takas edilir.

Production Chromium senaryosu altı ırkı seçti, üç karakter kaydetti, ayrı dünya açtı, yerel eşya ve XP aldı, sayfa yenilendiğinde kaydı kullandı, görsel kalkan kuşandı ve tam ad onayıyla karakteri silerken dünyayı korudu.

## Kısmen uygulandı

Irk modifier ve yetenek ID’leri hazır. Yalnızca bazı türetmeler aktif. Sınıf ağacı tam veri ve inceleme ekranı içeriyor. Sınıf ve tam yetenek geçişi planlandı. Aktif dungeon’dan eşya çıkarmak için sonuç kaydı gerekir. Eşya bırakma, sarf kullanımı, tüm görsel slotlar ve online karakter kalıcılığı açık.

[Karakter oluşturma](screenshots-alpha4/rpg/03-character-creation.png) · [Üç yuva](screenshots-alpha4/rpg/04-slots.png) · [Sınıf ağacı](screenshots-alpha4/rpg/05-class-tree.png) · [Ekipman](screenshots-alpha4/rpg/11-gear.png) · [Ham tarayıcı sonucu](alpha4-rpg-browser.json)
