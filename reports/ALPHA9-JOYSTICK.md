# Alpha.9 · Joystick

Yeni ayarda Hibrit varsayılan. Görünen joystick yarıçapının 1,85 katı içinde ilk dokunuş parmağın altında görsel merkez açar. Ölü bölgeden önce komut sıfırdır. Dinamik kip ekranın sol alt bölgesini kullanır. Sabit kip eski davranışı sürdürür. HUD düzenleyicisinden kip, boyut ve hibrit yarıçap seçilebilir. Eski tercih şeması 5'e taşınır ve önceki yerleşim Sabit kipte açılır.

Sol hareket ve sağ bakış farklı pointer kimliği kullanır. Üçüncü temas normal savaş kontrolündedir. Analog büyüklük ve ölü bölge otoriter hareket komutunun mevcut yoluna gider. Pointer iptali, odak kaybı, tam ekran, yön veya modal geçişi ilgili girdileri temizler.

Fiziksel çentik ölçüsü, uzun parmak erişimi, kurulu PWA ve telefon ergonomisi [saha adımlarında](ALPHA9-FIELD-TEST.md) açık.

844×390 Chromium emülasyonunda 20 merkez dışı yeniden dokunma ilk komutu sıfır tuttu. Sabit, Dinamik ve Hibrit arasında seçim ve yeniden yükleme çalıştı. Hareket, sağ kamera ve üçüncü parmak saldırısı aynı anda işlendi. İptal ve odak kaybında joystick sıfırlandı. Eski v4 yerleşimiyle merkez konumu korundu. İlk hareket denemesinde uzun ayar turu sırasında laboratuvar karakteri öldüğü için hareket ölçülemedi. Aynı girdi testi canlı laboratuvar turunda tekrarlandı. [Ham dokunma kanıtı](alpha9-joystick.json) · [Gerçek dokunma klibi](alpha9-joystick.webm) · [HUD düzenleyici](screenshots-alpha9/touch/hybrid-editor.png)
