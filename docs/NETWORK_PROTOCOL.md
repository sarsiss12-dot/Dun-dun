# Ağ protokolü 2

Aynı origin üzerindeki `/ws` yolu kullanılır. HTTPS sayfası WSS seçer. Taşıma UTF-8 JSON, 60 Hz simülasyon ve 20 Hz tam snapshot kullanır. Oda başına dört oyuncu, süreç başına 32 oda ve 128 bağlantı sınırı vardır.

| Yön | Mesaj | Alanlar ve davranış |
| --- | --- | --- |
| İstemci → sunucu | `join` | `v=2`, `mode=create/join/resume`, `room`, `name`, `kit`; yaratırken isteğe bağlı `world=lab/dungeon`, `seed`; dönerken `token` |
| Sunucu → istemci | `welcome` | `v`, `id`, `room`, süreli dönüş `token` |
| İstemci → sunucu | `ready/start/reset/leave` | Hazır durumu, ev sahibince başlatma ve reset veya odadan ayrılma |
| İstemci → sunucu | `input` | Artan `sequence`, dünya `epoch`, `snapshotAck`, normalleştirilen `x/z`, isteğe bağlı yatay `facingYaw` ve `targetId`; `attack/block/parry/dodge/interact/sprint/walk` |
| Sunucu → istemci | `snapshot` | `sequence/tick/epoch`, oda/ev sahibi/aşama, üyeler, aktörler ve aktör başına son işlenen `ack`, dünya tanımı, kapı/anahtar/çıkış, kırılan nesneler, ganimet, kimlikli son olaylar ve tick süresi |
| İki yön | `ping/pong` | Taşıma ping/pong ve uygulama düzeyinde `nonce` ile RTT gözlemi |
| Sunucu → istemci | `error` | `protocol/room/full/capacity/session/host/ready/input` |

İstemci konum, hasar veya ödül yollamaz. Sunucu komutu kendi oda ve oyuncu kimliğiyle ilişkilendirir. Uygunsuz enum, sayılar ve sıra numaraları reddedilir. Paket sınırı 1 KiB, bağlantı başına hız sınırı saniyede 140, giriş kuyruğu 24 komuttur. Tek seferlik eylemler kalıcı tutulmaz. Sürekli hareket ve blok yaklaşık 367 ms içinde zaman aşımına uğrar. Dünya reseti yeni epoch üretir. Olay kimlikleri oda ömründe artar.

Kopan oyuncu 30 saniye içinde aynı dönüş token’ıyla bağlanabilir. Aynı token aktif bir kontrolcü varken reddedilir. Dönüşte tam dünya snapshot’ı, değişmiş düşmanlar, HP, kapılar ve ganimet alınır. V1 istemci V2 odasına katılamaz. Oda bellektedir ve süreç kapanınca sona erer.

FPS/TPS ve grafik tercihi yereldir. Yatay facing niyeti sunucuda atanır, hedef kilidi menzil ve görüş hattıyla doğrulanır. Saldırı başlayınca açı sabitlenir. Yerel pose/hareket öngörüsü ACK alana kadar tutulur, sunucu ganimet ve HP’yi belirler. Tam snapshot ve kısıtlı olay geçmişi P3 temelidir. Delta, ayrı kalıcı hesap kimliği ve imzalı ekonomiye geçiş açık.

Oda kodu bir buluşma kodudur. Online karakterler gelecekte sunucuda oluşturulacak. Çevrimdışı altın ve eşya ID’leri doğrulanabilir bir aktarım modeli gerektirir. İlk güvenli tasarım görünümü aktarırken online ilerlemeyi ayrı başlatır. P7 takası atomik işlem ve idempotency anahtarları gerektirir.
