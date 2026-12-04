# Alpha.13 · Multiplayer ve kalıcılık

Ağ 8 yeni seçim ve oda alanlarını taşır. Eski istemci yeniden güncelleme uyarısı alır. Geçici seferler RAM, doğrulanmış seferler yetkili SQLite/PostgreSQL alanındadır. Sunucu otoriter sonuç, sahiplik ve eşzamanlı oturum koruması korunur. [Depolama yaşam döngüsü](alpha13-raw/storage.json) · [Yerel PostgreSQL 17.12 hata kurtarma](alpha13-raw/postgres-recovery.json)

Dört WebSocket ile 1837,65 saniye, 24 oda sıfırlaması, 23 yeniden bağlantı. Yerel uygulama katmanı 0/50/100/200/400 ms RTT, jitter ve delta atlama kullandı. En uzun yeniden bağlantı 619,9 ms. Son istemci `WorldPreset` düzeltmesinin ardından sunucu `dist/server` dosyaları SHA-256 ile bayt düzeyinde doğrulandı. [Ham koşu](alpha13-raw/soak-4ws.json)

İki telefon viewport’lu gerçek giriş testlerinde geçici ve ayrı kalıcı profilli oyun açıldı. Canlı Render üretim PostgreSQL, gerçek WAN, kurulu PWA ve fiziksel Android ayrı saha doğrulaması bekler. [Geçici üretim](alpha13-temporary-flow.json) · [SQLite üretim](alpha13-verified-flow.json)

Ayrı dört istemcili geçici V2 testinde seed 32 ve `36db5f94` checksum’ı ortak portalda eşleşti. Üye sınırı, ev sahibine özel davet kilidi, kilitliyken mevcut üyeye reconnect ve gerçek geçici sunucu restart’ından sonra oda kaybı doğrulandı. [Dört geçici gezgin](alpha13-raw/temporary-network.json)

Son sunucu kodunda SQLite ve yerel PostgreSQL için SIGKILL ve SIGTERM senaryoları tekrar geçti. Eşya, sarf ve sefer kimliği geri geldi, geçerli önceki işlem korundu. [SQLite SIGKILL](alpha13-raw/sqlite-crash.json) · [SQLite SIGTERM](alpha13-raw/sqlite-term.json) · [PostgreSQL SIGKILL](alpha13-raw/postgres-crash.json) · [PostgreSQL SIGTERM](alpha13-raw/postgres-term.json)
