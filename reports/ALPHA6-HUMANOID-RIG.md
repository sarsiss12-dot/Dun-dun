# Alpha.6 humanoid modeli

Altı ırkın mevcut ortak anatomisine ağırlıklı kumaş ve yaka eklendi. Gövde mesh’i pelvis, omurga, göğüs, iki omuz ve kalça düğümlerinden ağırlık alır. Yaka göğüs ve baş ile bükülür. Dirsek/diz skinning’i, pelerin, modüler el/ayak parçaları ve anatomik ekipman bağlantıları korundu. Test, bir omuz döndüğünde gerçek vertex konumunun değiştiğini ve ağırlıkların toplamının bir olduğunu doğrular.

Miğfer/başlık, zincir, omuzluk, bileklik, tozluk, bot ve pelerin prosedürel geometriyle görünür. Tester, sağ ana el ve sol kalkanı farklı açı ve FPS görünümünde kontrol eder. Baş, uzuvlar ve ekipman ayrı parçalar olarak çalışır. Altı ırkın tamamı için tek tam gövde skeleton, ayrı yüz yenilemesi, tam retarget, iki el IK ve donanım skinning maliyeti açık. Ekipman değişimi sunum modelini yenileyebilir.

[Birim testi](../tests/rig-alpha6.test.ts) · [Ön görünüm](screenshots-alpha6/rpg/12-right-sword-left-shield-front.png) · [Arka görünüm](screenshots-alpha6/rpg/13-right-sword-left-shield-back.png)
