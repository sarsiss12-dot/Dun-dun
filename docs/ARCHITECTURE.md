# Mimari

| Katman | Sorumluluk |
| --- | --- |
| `shared/world` | Seed, sahne kimliği, mekânsal koordinatlar, katı hacimler, 60 Hz saat ve 3D segment sorgusu |
| `shared/combat`, `shared/characters` | Komutlar, stamina, eylemler, vuruş taraması, AI, bölge durumu, kırılma ve ganimet olayları |
| `shared/protocol` | Sürüm, giriş doğrulama, mesaj ve anlık görüntü sözleşmesi |
| `client/input`, `client/camera`, `client/animation` | Pointer/klavye örnekleme, omuz kamerası ve hedef kilidi, eklem pozları |
| `client/rendering`, `client/assets` | Three.js, parametrik mesh, ışıklar, efektler, grafik profilleri, kaynak sahipliği |
| `client/ui`, `client/audio`, `client/persistence` | DOM ve yerelleştirme, özgün ses sentezi, yaşatılabilir IndexedDB tercihleri |
| `server/sessions`, `server/networking`, `server/simulation` | Oda ve bağlantı ömrü, Node/WebSocket aktarımı, paylaşılan simülasyonun zamanlanması |

Savaş ve hareket sonuçları dünya koordinatlarından ve tick’lerden türetilir. Renderer, önceki ve güncel konumları okur. Hit-stop sadece poz geçişini yavaşlatır. Sabit saat gecikmeyi kare başına en çok 200 ms telafi eder. Uzun askıya alma veya yazılım render tıkanıklığında yerel oyun saati duvar saatinin gerisinde kalabilir. Yapay zekâ aynı `Command` biçimini üretir. Hareket odası AI kapalı aynı Simulation sınıfını çalıştırır.

Bu prototip için kinematik daire–AABB ve segment–AABB seçildi. Çarpışma modeli küçük, deterministik ve istemci/sunucu tarafından paylaşılabilir. Parçacıklar yerel yerçekimi, sekme ve uyuma kullanır. Çok katlı ortamlar geldiğinde yatay body çözümü, kapsül/zemin sorguları ve katmanlı collider indeksi ile değişecek. Ortak komut ve savaş olayları bu değişimden bağımsız kalmalı.

Kül Mahzeni’nin kararlı sahne kimliği vardır. Üretimde fizik verilerini `sceneId/chunkId/level` üzerinden bölerek yükle, komşu alan çatışmalarını dünya koordinatlarında çöz. Renderer sahne türüne göre yeni yapıcılar bağlayabilmeli. Kimlikler ve yeniden yüklenen nesne durumları dünya kaydıyla eşleşmeli. Yerel IndexedDB tercihlerinin kayıt migrasyonu karakter ve dünya alanlarına örnek sağlar. Karakter/dünya veritabanı ve chunk streaming planlanıyor.
