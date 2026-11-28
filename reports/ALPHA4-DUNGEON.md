# Alpha.4 · Dungeon V2

## Uygulandı

Kısa, Normal, Uzun; seed, zorluk, biyom, tuzak, yoğunluk, hazine ve gizli oda ayarları modellenir. Oda yoğunluğuna göre kısa 6–10, normal 12–16 ve uzun 19–23 oda üretir. Üç oyun biyomu Kül Mahzeni, Çürümüş Yeraltı Mezarlığı ve Lanetli Ritüel Tapınağı. Mezar taşı ve kökler ile kristal ve ritüel bezemeleri ayrı geometridir. Diken, ok çizgisi ve lanet alanı sunucuda veri temelli süre/hasar kullanır. Zayıf taş duvar ağır saldırıyla fiziksel olarak açılır, mini haritada o zaman görünür.

İki seviye seçildiğinde rampa üst odaları 1,10 m yükseltir. Yerçekimi, düşme ve güvenli doğuş, yükselme sınırı, tavan, kamera ve bağımsız ayak sorgusu çalışır. Chromium’da klavye ile rampa çıkışı ve üst seviyede FPS sınandı. 1.000 standart ve 1.000 ayarlı seed testinde erişim, çakışma, doğuş ve checksum kontrol edildi. Rampaya çıkış ve geri iniş simülasyon birim testinde çalıştı.

Mezar Muhafızı Normal/Uzun rotanın çıkışını mühürler. Savuruş, yere darbe ve ileri hamlesi farklı hazırlık süreleriyle çalışır. Can çubuğu ve ikinci faz ritmi var. Zırh, iri gövde, yıpranmış miğfer, yüksek XP ve altın ödülü ayrışır. Okçu, ağır iskelet ve lanetçi mevcut iskelet arketiplerine ek davranışlar getirir.

## Kısmen uygulandı

İki fiziksel seviye ayrı yatay oda yerleşimi kullanır. Üst üste XZ katları, gerçek basamaklar, kat filtreli harita, oda grafiği pathfinding’i, zombi, tam fiziksel ok, özel boss eşya tablosu ve biyom ambiyansı açık. Boss erişimi ve çıkış kilidi birim testinde, boss sahnesi Chromium’da görüldü. Ayrıntılı co-op boss savaşı ve gerçek cihaz uzun kat gezintisi bekliyor.

[Rampa](screenshots-alpha4/rpg/07-ramp.png) · [Üst seviyede FPS](screenshots-alpha4/rpg/08-upper-fps.png) · [Mezar Muhafızı](screenshots-alpha4/rpg/18-boss.png) · [Mezarlık](screenshots-alpha4/rpg/17-biome-rot.png) · [Tapınak](screenshots-alpha4/rpg/17-biome-ritual.png)
