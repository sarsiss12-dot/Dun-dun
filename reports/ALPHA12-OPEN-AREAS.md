# Alpha.12 · Açık alanlar

Bu liste gizlenmeden bırakılan işlerdir. Kanıt olmadan hiçbiri tamamlandı sayılmaz.

| Alan | Durum | Neden / sonraki adım |
|---|---|---|
| Fiziksel Android, kurulu PWA, WAN | Yapılmadı | Cihaz yok. [Saha kılavuzu](ALPHA12-FIELD-TEST.md) hazır. PWA `display-mode` Chromium'da emüle edilemedi. |
| Üretim PostgreSQL ve dağıtık oda sahipliği | Bloke (DB-002) | Yetkili üretim deposu yok. Gerçek PG kontratı yalnız `ABYSS_TEST_DATABASE_URL` verilirse çalışır. Emülatör kanıt sayılmaz. |
| Canlı Render | Dokunulmadı | `render.yaml` yeni dalı gösterir. Deploy yapılmadı, kullanıcı kararı. |
| 3D item silüetleri, materyal, rarity (ART-008) | Planlandı | Karşılaştırma önce yapıldı. Model ve ikon A/B sonraki faz. |
| Karakter oranları, kıyafet skinning, retarget (ART-004/007, ANIM-003) | Açık | Kod değişikliği yok. Boy şikâyeti saha sonucu olmadan kapatılmadı. |
| Oda mimarisi, ikinci merdiven, düşme/kurtarma, yeni tehlikeler (WORLD-007) | Kısmi | Yalnız koridor motifleri yapıldı. Graph değişmedi. |
| Yoldaş bekle/takip/destek komutu (SUM-001) | Açık | Protokol ve otorite işi. Bu fazda tehdit payı dışında değişiklik yok. |
| NPC diyalog akışı ve öğretici | Kısmi (NPC-001) | Kısa ipucu kartları var. Bağlamsal akış ve görsel kart yok. |
| Altı biyom müziği yenileme, uzun ses heap testi | Açık | Yeni malzeme vuruş katmanı dışında ses işi yok. |
| Parti altın bildiriminin oyun içi ekran görüntüsü | Açık | Metin birim testte doğrulandı. |
| Boss videosu ve özel boss modeli | Açık | Simülasyon, telegraph ve birim testleri var. |
| Derinlik 20–50 ekipmanlı insan karşılaşması | Açık | Bot ölçümü [denge raporunda](ALPHA12-BALANCE.md). Bot sonucu insan başarısı değildir. |
| 740×360'ta joystick ile mini harita çakışması | Açık (Alpha.11'den) | HUD düzenleyicide taşınabilir, varsayılan düzen düzeltilmedi. |
