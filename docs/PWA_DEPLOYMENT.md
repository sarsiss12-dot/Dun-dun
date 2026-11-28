# Tam ekran ve PWA

Ana menü ve duraklatma ayarlarında **Tam ekran** bulunur. PC’de U, tarayıcının F11 kısayolundan bağımsız çalışır. Desteklenen dokunmatik tarayıcılarda tam ekran sonrası landscape yön kilidi denenir. Portre uyarısı ve yerel simülasyonun durması geri dönüş yoludur.

Manifest HTTPS veya localhost üzerinde, landscape standalone, 192 ve 512 piksel özgün ikonlarla sunulur. Kurulum olayı yoksa arayüz tarayıcı menüsünü tarif eder. Service worker navigasyonu ağdan alır, yalnızca hash’li JS/CSS’i önbelleğe alır. Health ve WebSocket ağda kalır. Yeni sürüm bildirimi oturumu kendiliğinden yenilemez. Boş ağda açılış çevrimdışı bilgi verir. IndexedDB tercih deposu korunur.

Render Frankfurt Free yapılandırma dalı `codex/abyss-camera-coop-dungeon0`. Node 22.22.0, `NPM_CONFIG_INCLUDE=dev`, build `npm ci && npm run build`, start `npm start`, sağlık `/health`. Gerçek kurulum, Android orientation lock ve deploy durumunu hedef cihazda doğrula.
