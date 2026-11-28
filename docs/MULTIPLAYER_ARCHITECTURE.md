# Otoriter co-op

`Room` tek bir `Simulation` örneğine sahiptir. Dedicated Node süreci hareket, stamina, hasar, düşman seçimi, ölüm, kırılma, ganimet ve dünya etkileşimini işler. Ev sahibi hazır oyuncularla başlatabilir ve test odasını sıfırlayabilir. Oyuncu düşmanla ölürse yeni komutlar eylem üretemez. Oda reseti bütün aktörleri ve nesneleri başlangıç durumuna alır.

`Connection` girdi sırası, ACK, RTT, bekleyen komutlar ve reconnect’i yönetir. İstemci yeni snapshot üzerine onaylanmamış yerel hareketi tekrar uygular. Küçük farklar katı gövde sorgusundan geçirilerek yumuşatılır, büyük farklar doğrudan düzeltilir. `SnapshotTimeline` uzak gövdelerin iki son konumu arasında interpolasyon yapar ve yeni veri gelmezse son konumda bekler. Görsel efektler artan olay ID’siyle bir kere oynatılır. Uzak eylem pozları tam snapshot’tan, hareket interpolasyon tamponundan gelir.

Her odada oyuncular aynı dünya tanımını görür. Prosedürel kayıt seed ve jeneratör sürümüyle tanımlanır, istemci checksum doğrular. Sandık ve kırılabilir ödüller tek simülasyon adımında üretilir, ilk geçerli etkileşim ganimeti atomik olarak kaldırır. Yeniden bağlanan oyuncu kalan ganimeti alır.

Render Free RAM odaları süreç yeniden başladığında kapanır. Kalıcı karakter ve oda kurtarma, bölünmüş sunucu, delta snapshot, gelişmiş tehdit tablosu, seyirci, dirilme ve Abyss ödül aktarımı sonraki fazlardadır. Protokol ve hata modeli ayrı belgelenir. [Ağ protokolü](NETWORK_PROTOCOL.md)
