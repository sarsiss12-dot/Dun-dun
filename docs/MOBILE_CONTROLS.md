# Android kontrolleri

Android birincil platformdur. Mobil oynanış yatay ekranda gerçekleşir. Hareket, kamera sürükleme ve savaş ayrı pointer kimlikleriyle işlenir. Kısa saldırı hafif, 320 ms tutuş ağır saldırı. 190 ms’den kısa savunma dokunuşu parry, tutuş bloktur. Yakında uygun nesne varsa etkileşim belirir. Kamera kontrolü savaş kümesinden ayrı başlar ve düzenlenebilir.

HUD editörü şu anda ortak HUD veya ayrı FPS/TPS düzeni seçer. Joystick boyutu, opaklık ve ölü bölge, genel ölçek, düğme başına boyut/opaklık ve normalize konum saklanır. Önizleme çakışan tuşları bildirir. CSS safe-area ve düğme yarıçapıyla kenarları sınırlar. Modal, pointer cancel, görünürlük ve focus değişiminde giriş durumu temizlenir.
