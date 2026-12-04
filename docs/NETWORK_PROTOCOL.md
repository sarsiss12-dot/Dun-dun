# Ağ protokolü · V5 ve önceki sürümler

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

## Protokol 3

Uygulandı. Oda ilk bağlantıda, reconnect ve epoch değişiminde tam snapshot gönderir. Yaklaşık saniyede bir tam görüntü güvenli taban sağlar. Ara paketler baseline ve sequence, değişen bileşenler, aktör alan maskesi, spawn/despawn ve olay ID’lerini taşır. Baseline eksilirse istemci `resync` istemi gönderir. HTTP sağlık yanıtı sürüm 3 bildirir. V1/V2 oyun bağlantısı mevcut hata ve güncelleme akışıyla ayrılır.

Kimlik. `welcome` oyuncu ID, oda kodu, token ve sunucunun UUID olarak ürettiği misafir karakter, oturum ve dünya ID’sini taşır. Sunucu bellek adaptörü tek oturum kilidini sahipliğe göre denetler. Yerel kayıt ve istemci seçtiği karakter ID’si online veri kaynağı olarak kullanılmaz. Kazanılan XP ölüm hedefi başına tek otoriter olaydan gelir. Bütün oyuncular öldüğünde sonuç başarısızdır. Oda çıkışı başarı kaydeder. Ölü oyuncu kamerada yaşayan takım arkadaşlarını izler.

Kısmen uygulandı. `snapshotAck` kabul edilir. Kodlama tabanı WebSocket’te başarıyla sıraya konmuş son snapshot’tır. Yeniden eşitleme eksik taban ve periyodik tam snapshot ile yapılır. Oda bazında hata yakalanır. Uzatılmış RTT matrisi, dört fiziksel istemci, kalıcı hesap depolama, online ekipman, para transferi ve WAN soak bekliyor.

## Protokol 4 · Alpha.5

**Uygulandı.** Eski sürüm reddedilir. İsteğe bağlı `characterId` ve ev sahibi `worldId` yalnızca doğrulanmış cookie ile yüklenir. `camp` aşaması, `route` önerisi, `camp-return`, mana alanları ve otoriter yetenek niyeti protokol 4’e eklendi. Alpha.4’ten gelen tam snapshot/delta/resync, input ACK ve reconnect korunur.

**Kısmen uygulandı veya planlandı.** Çevrimiçi eşya transferi ve kalıcı aktif sefer protokole bağlı değildir. Sıralı WebSocket ve uygulama düzeyinde delta atlama farklı test koşullarıdır.

## Protokol 5 · Alpha.6

Hareket komutu sayısal ve ±0,85 radyan aralığında isteğe bağlı atış eğimi taşır. `primary` ve `secondary` yetenek niyetidir. Kaynak, hasar veya eşya miktarı komutlarda kabul edilmez. Snapshot mermileri ve anatomik kayıp maskesini taşır. Delta mermi dizisini ve temizlenince boş dizi taşır. Bağlantı ilk durumda tam snapshot alır.

`inventory` özel envanter görünümü ister. `economy` komutu UUID işlem kimliği ve dar bir işlem şeması taşır. `trade` davet, kabul, teklif, iptal ve onaydan oluşur. Onay teklif revizyonuna bağlıdır. Sunucu istasyona uzaklık, kimlik, oda, aşama ve sahipliği yeniden denetler. Profil API’si kimliği doğrulanmış oyuncuya ait kurtarılabilir seferleri gösterir. Kat tanımı v3 veya v4 ile checksum üzerinden doğrulanır.

Dört fiziksel cihaz ve gerçek WAN bekler. Simüle edilen RTT, jitter ve atlanan deltalara ait veri [ağ raporunda](../reports/ALPHA6-MULTIPLAYER.md).

## Protokol 6

Protokol 5 istemcisi güncelleme gerektiren protokol hatası alır. Delta yaması 32 bit sınırını aşan alanlar için güvenli JavaScript tamsayısıyla bit basamaklarını hesaplar. Germe sayacı, silah ailesi ve serbest aktif yuva görünümü aktarılır. İstemci germe niyeti olarak hold/release/cancel yollar. Ok, kaynak ve menzil hesabı sunucuda kalır.

Miktarlı ticaret, depo ve tüccar komutlarında pozitif sınırlandırılmış tamsayı bulunur. Eski miktarsız kayıtlar tek birim ya da tam eşya hareketi varsayımını korur. Takas onayı teklif sürümüne bağlıdır. Journal hassas değişikliklerin snapshot ve envanter yanıtlarından önce tamamlanmasını sağlar.

## Protokol 7 · Alpha.8

Aktör delta listesine çağırma bağlantısı, düşman alarm durumu ve boss fazı eklendi. Maskeler 32 bit üstünde sayısal alan olarak işlenir. Çağrı `spawn` ve `remove` ile yayımlanır. İstemcide oda token’ı, cookie veya paket gövdesi yazılmadan bağlantı evreleri, RTT, snapshot yaşı, resync, tick, sürüm ve kip indirilebilir. V6 bağlantısı protokol uyarısı alır. Tek süreçli oda otoritesi korunur. [Üretim co-op testi](../reports/ALPHA8-MULTIPLAYER.md)

## Alpha.9

Alpha.9 protokol 7'yi sürdürür. NPC görsel ömrü snapshot'taki mevcut `action` ve `elapsed` alanlarını kullanır. Yerdeki eşya durumu `drops` üzerinden otoriter gelir. Yeni kamera, joystick ve görsel efektler ağdan model durumu taşımaz.

## Alpha.13

Protokol 8 istekte isteğe bağlı `guest` ve `setup`, snapshot/delta içinde `roomInfo` ve `temporaryRpg` taşır. Eski sürüm anlaşılır güncelleme hatası alır. Yeni katılımı kapatma yetkisi ev sahibindedir. Mevcut reconnect anahtarı davet URL’sinden ayrı tutulur. Katılma, lobi ve Abyss aşamalarına açıktır. [Teslimat ve doğrulama](../reports/ALPHA13-SUMMARY.md)
