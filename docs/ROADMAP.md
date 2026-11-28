# Yol haritası

## Uygulanmış

- P0/P1 eski main ucunun doğrulanması ve arşiv dalı. Ayrı geliştirme çalışma ağacı.
- P0/P1 Türkçe menü, Kül Mahzeni, A/B/C canlı geçişi, PC ve Android yatay girişleri, omuz kamera ve hedef geçişi.
- P0/P1 insan, iskelet ve kalkanlı muhafız, ortak savaş kuralları, fıçı/vazo, tek ödül, ses/efekt, dört profil, tercih kaydı ve ölçüm paneli.
- P0/P1 tek Node Web Service build’i, Render Blueprint, sürümlü oda paketi ve 1–4 istemci hareketi.

- P2 Painted Fantasy Grimdark ana sanat yönü, meşale/soğuk dolgu dengesi, taze ve kuru kan, parlaklık.
- P2 saldırı yönü kilidi, yürüyüş/koşu/sprint/strafe gait’i, ayağı zemine yaklaştıran iki segmentli çözüm ve vuruş yayıyla poz uyumu.
- P2 dört sürekli mobil kontrol, bağlamsal etkileşim ve IndexedDB’de taşınabilir HUD düzeni. Android mobil oynanış yatay ekran.
- P2 Çiftçi, Serseri ve Öğrenci için yoksul başlangıç kıyafeti ve dirgen, hançer, asa görünümleri; laboratuvar seçimi.

## Kısmen uygulanmış

- P0/P1 tek salon topolojisinde seed kontrollü dekor ve kırılabilir yerleşimi. Bazı kapı, sandık ve basamaklar görsel. Daha geniş dungeon üretimi P4.
- P0/P1 ayrı görünüm parçalı eklem rig’i, pelerin skinning’i ve poz geçişleri. P2 düz zeminli ayak hedefleri ekler. Tam gövde skinning’i, yüz iyileştirmesi, eğimli yüzey IK’si ve retarget açık.
- P0/P1 WebSocket hareket otoritesi ve interpolasyon. Savaş protokolü, lobi, prediction ve reconnection P3.
- P0/P1 uzuv durum veri modeli, kollar/gövde temas eşlemesi ve darbe tepkisi. Tam bölgesel kapsama, ayrılma ve alternatif hareket P9.

## Planlanmış

Sınıf hattı **3/9/18/36** ilerler. Çiftçi → Savaşçı, Barbar, Dövüşçü. Serseri → Haydut, Okçu, Korucu. Öğrenci → Büyücü, Ruhban, Okültist. Her temel sınıf iki uzmanlık ve uzmanlık başına iki ileri dal açar. Her ırk her dala erişebilir ve irksal yetenekler ayrı kalır.


| Faz | Kapsam |
| --- | --- |
| P2 ek iyileştirmeler | Tam gövde skinning, eğimli zemine ayak yerleşimi, animasyon LOD’u ve gerçek cihazda görsel ayar kalibrasyonu |
| P3 | Oda/lobi, dört kişilik otoriter savaş, prediction/reconciliation, delta, reconnect, kimlik, oturum çakışmasını önleme ve replay kontrolleri |
| P4 | Erişilebilirlik doğrulamalı oda grafiği ve 3D yerleşim, çok kat, tuzaklar, kilitler, kısa yollar, gizli odalar, biyom şablonları ve ilk boss |
| P5 | Üç karakter slotu, canlı özelleştirme, bağımsız dünya kayıtları ve migrasyon, uzunluk/zorluk/seed, offline ve online karakter akışı |
| P6 | Abyss, 100 yuvalı ortak depo altyapısı, tüccar ve demirci, SP, ölüm/dirilme/seyirci ve ödül aktarımı, dallanan zincir |
| P7 | Sınırlı çanta ve altı ekonomik kademe, sarflar, düşürme ve toplama, nadirlik ve eşya mekanikleri, benzersiz kimlikli atomik takas |
| P8 | Altı ırk ve aktif/pasifler, Çiftçi / Serseri / Öğrenci kökleri, 9 temel sınıf, 18 uzmanlık ve 36 ileri dal, XP/SP, istatistikler, yetenek ağacı, silah ustalıkları ve kombo |
| P9 | Bölgesel hasar, uzuv kaybı, iyileştirme, dodge ağırlığı, düşman duyuları, taktikler, grup dağılımı ve boss fazı |
| P10 | On biyom, daha fazla boss, özgün müzik, dinamik katmanlar, çevre ve efekt çeşitliliği |
| P11 | Android donanım ölçümü, termal oturum ve uzun süreli kaynak analizi, co-op güvenilirliği, gamepad/PWA/APK değerlendirmesi |
| P12+ | Seed tabanlı açık dünya chunk akışı, krallıklar, su/yol/şehir/köy/kale, NPC, ticaret, lonca, savaş ve siyasi simülasyon |

Ekonomik değerler, XP/SP kuralları, bütün ırk yetenekleri, sınıf ağacı, rotalar, tuzaklar ve biyomlar [oyun tasarımında](GAME_DESIGN.md) yer alır.

## Bloke veya dış doğrulama bekleyen

- P2’nin Android fiziksel cihaz performansı, ısınma ve uzun süreli davranışı. Kullanıcının P0/P1 Ultra saha referansı yaklaşık 35 FPS. Prototip bu ortamda Chromium yazılım render’ında ölçülür.
- Gerçek Render HTTPS/WSS deploy’u. Yapılandırma hazır, servis kurulumu kullanıcıya bırakılmıştır.
- Offline ilerlemenin online ekonomiye güvenli aktarımı. Sunucu otoritesiyle ayrı online başlangıç önerisinin ötesindeki model sonraki tasarım çalışmasına bağlı.
