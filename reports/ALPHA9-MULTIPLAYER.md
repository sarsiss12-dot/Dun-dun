# Alpha.9 · Co-op dayanıklılık

Son işlevsel commit `85a9930706d939789e8c11af1a12a501b33999c0` ile dört WebSocket istemcisi 30 dakika 38 saniye çalıştı. 24 oda sıfırlaması ve 23 yeniden bağlantı sonunda tüm istemcilerin graph checksum'ı eşleşti. Yerel uygulama seviyesinde 0/50/100/200/400 ms RTT, jitter ve delta atlama uygulandı. Konuk paket sayaçları bağlantı başına tutulur. [Nihai kod ham koşusu](alpha9-soak-final.json)

Ayrı yedi dakikalık SQLite senaryosu ilk UI checkpoint'inde dört doğrulanmış profili, Abyss portalı, yoldaş, miktarlı işlem, sert süreç kaybı ve 14 yeniden bağlantı ile sınadı. Tarayıcıdan çevrimiçi kayıt, aynı karakterle giriş, tam ekran beş istasyon ve çift taraflı takas geçti. HTTP/HTTPS ve WSS aynı yerel sözleşmeyi korudu. [SQLite dört doğrulanmış oyuncu](alpha9-durable-soak.json) · [Tarayıcı profili ve takas](alpha9-profile-browser.json) · [Yerel HTTPS/WSS](alpha9-local-tls.json)

Üç karışık lobi çalışması iki üretim Chromium istemcisi ve iki protokol eşini bağladı. Ev sahibi ve misafir dönüşü, tam durum, seed/graph ve eski istemci reddi geçti. [Deneme 1](alpha9-lobby-1.json) · [Deneme 2](alpha9-lobby-2.json) · [Deneme 3](alpha9-lobby-3.json)

Fiziksel WAN ve dört tarayıcıyla uzun test açık. Tüm ölüm, diriltme, takas, ekipman ve boss eylemleri tek yarım saatlik doğrulanmış senaryoda birleşmedi.
