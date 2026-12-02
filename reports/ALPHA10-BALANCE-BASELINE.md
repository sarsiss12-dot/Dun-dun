# Alpha.10 · 58 rotanın teşhisi ve bot güvenilirliği

**Önemli:** Bu dosyadaki bütün başarı oranları otomatik bot ölçümüdür. İnsan oyuncunun başarı oranı değildir.

## Yeniden üretim

`tests/alpha9-full-routes.mjs`, Alpha.9 sürümü ve aynı seed'lerle (23, 91, 134) yeniden çalıştırıldı. 58 denemenin 58'inde sonuç ve sefer süresi Alpha.9 raporundaki ham veriyle birebir aynı çıktı: solo 0/19/2, ikili 1/16/2, dörtlü 14/1/3, en ileri derinlik 7. Koşu 31 saniye sürdü. Simülasyon belirlenimcidir. Önceki 270 karşılaşmalık örnek bu kıyasa karıştırılmadı.

## Olay bazlı izleme

Yeni koşucu `tests/alpha10-routes.mjs`, her oyuncu için her tick'teki gerçek can değişimini o tick'in vuruş olaylarına bağlar. Kaydedilenler: hasar kaynağı (düşman rolü, tuzak, durum etkisi), ölüm anındaki eylem, stamina ve yakındaki düşmanlar, dodge/blok/parry sayısı ve başarılı blok/parry, sarf kullanımı, altın kaynağı (düşman/sandık/diğer), toplama sayısı, stamina tükenme süresi, aynı anda çevreleyen düşman sayısı, diriltme, boss ilk vuruş ve ölüm tick'i, oda sayısı, rota ilerlemesi, takılma olayları, hazırlık defteri (tamir, sarf, çanta, satış). Sonuçlar gerçek SQLite checkpoint ve sonuç işleminden geçer. Aynı sonucun ikinci kez yazılması her terminal denemede reddedilir. Kalan altın, onaylı %100/%50 kuralıyla her denemede doğrulanır.

Zaman aşımı ölüm sayılmaz. İki tür ayrılır: **bot-stall** (60 sn boyunca rota ilerlemesi yok ve hiçbir düşman can kaybetmiyor) ve **bot-timeout** (240 sn sınırı). İkisinde de sefer journal'da etkin kalır. Oyuncu geri dönüp sürdürebilir, bu yüzden zincir orada biter.

## Botlar

Botlar yalnız gerçek giriş paketini (`room.input`) ve oyuncunun ekranda görebileceği bilgiyi kullanır: görünür düşman (14 m, görüş hattı, aynı kat), hazırlık pozu, yön ve menzil, kendi can/stamina/mana ve çanta. Bedava şifa, ışınlanma, hasar bağışıklığı, gizli düşman bilgisi veya test zaferi yok.

| Politika | Savunma | Şifa | Davranış |
| --- | --- | --- | --- |
| `alpha9` | Yalnız "guarded" seed'lerde, 6 tick kala | %39 canda, güvenlik kontrolü yok | 5,1 m görüş, her 7 tick saldırı, sabit yürüyüş |
| `novice` (acemi) | Yok | %25 | Saldırıyı sürdürür, yetenek kullanmaz, en yakın ganimeti alır |
| `guarded` (savunmacı) | Hazırlıkların %70'i | %40 | Yetenek kullanır |
| `tactical` (tecrübeli) | Bütün görünür hazırlıklar: kalkan, yana dodge, parry, mermiye yan adım | %48, yakında kimse saldıramıyorsa | Kendi vuruşu önce isabet edecekse keser, düşman toparlanırken cezalandırır, stamina histerezisi, çevrelenince geri çekilme, menzilliye öncelik, ulaşılamayan hedefi bırakma, takılınca yan adım, grup uyumu |

Hazırlık: `alpha9` hazırlığı yalnız tek sargı ve 400 g çanta alır. Alpha.10 hazırlığı fazla ekipmanı satar, boş zırh yuvasını kuşanır, sıradaki çantayı +20 g tamir rezerviyle alır, can iksiri/sargıyı gerçek sarf sınırına kadar doldurur. "Yeni bot" iki değişikliği birlikte kapsar.

Bot geliştirme sırasında bulunan ve düzeltilen bot hataları: bot 9,5 m menzilli warlock'u 9 m görüşle göremiyordu. Düşman hazırlığı bizimkinden önce isabet edecekken saldırı başlatıyordu. İki düşmanda sürekli geri çekiliyordu. Ritüel kavşağında iki üye birbirini bekleyip kilitleniyordu. Boss yaşarken çıkışta bekliyordu. Bu hatalar oyun dengesine yazılmadı.

## Kök nedenler

**1. Alpha.9 solo sıfırının ana nedeni bottu.** Aynı eski oyunda yeni bot solo %0 → %29, ikili %6 → %78, üçlü %78 → %100 başarı aldı ([tam tablo](ALPHA10-SOLO-COOP.md)). Eski bot solo'da 59 ölümün 36'sını warlock'a verdi. Bunların hepsi seed 134 Ritüel Tapınağı derinlik 1'deydi. Bot görüş mesafesi warlock menzilinden kısaydı ve aynı başarısız rota her denemede aynen tekrar etti.

**2. Normal düşmanlar parti boyutuyla hiç ölçeklenmiyordu.** Kodda yalnız boss canı üye başına %16 artıyordu (`room.ts`, sefer başında). Yeni botla eski oyunda üçlü ve dörtlü 30/30 ve 22/23 başarı, sefer başına 0–0,09 ölüm. Boss medyanı 10–11 sn.

**3. Her vuruş boss hazırlığını kesiyordu.** `harm()` her isabette `hit` başlatıyordu. Kalabalık parti boss'u art arda sendeletip saldırı yapmadan eritebiliyordu.

**4. Kökler arası adaletsizlik.** Yeni botla solo: Öğrenci 23/36, Çiftçi 8/36, Serseri 0/36. Serseri saniyede 3,7–5,2 hasar verirken Çiftçi ve Öğrenci 6,6–8,3 verdi. 0,99 menzilli hançer onu her düşmanın menziline sokuyordu.

**5. Grup altını ilk alana gidiyor.** Eski oyunda 3–4 kişide oyuncuların %19–27'si seferden sıfır altınla çıktı. Altının %82–92'si düşmanlardan, kalanı sandıktan geliyor ([ekonomi](ALPHA10-ECONOMY.md)).

**6. 400 g çanta eski botta hiç alınmadı.** Eski bot hiç rota bitiremediği için sefer başına medyan 17–24 g kalıyordu. Yeni botla başarılı solo karakterler ilk çantayı 6–9. denemede aldı.

**7. Sarf ekonomisi.** Yeni karakter 0 altın ve 0 sarfla başlar. Bot ilk seferde sarfsız girer. Bu bir softlock değil: ölümde altının yarısı korunur ve sonraki denemede sargı alınabilir.

**8. Dikkat edilmesi gereken ölçüm etkisi.** Başarısız sefer aynı derinlikte aynı seed'i tekrar ettiği için belirlenimci bot aynı ölümü 12 kez yaşayabilir. Solo başarı oranı bu yüzden seed ve köke çok bağlıdır. Zincir başına ulaşılan derinlik ayrıca raporlandı.

## A/B ayrıştırması

| Kol | Bot | Oyun | Solo | İkili | Üçlü | Dörtlü |
| --- | --- | --- | ---: | ---: | ---: | ---: |
| A | eski | eski | 0% (0/59) | 6% (1/17) | 78% (7/9) | 100% (11/11) |
| B | eski | yeni | 0% (0/58) | 4% (1/23) | 8% (1/12) | 36% (4/11) |
| C | yeni | eski | 29% (31/108) | 78% (14/18) | 100% (30/30) | 100% (22/22) |
| D | yeni | yeni | 33% (28/86) | 58% (19/33) | 71% (20/28) | 93% (26/28) |

Bot iyileştirmesi solo ve ikiliyi büyük ölçüde açtı (A → C). Yeni denge kalabalık partiyi zorlaştırdı ve solo'yu hafifçe kolaylaştırdı (C → D). Eski bot yeni dengede gruplarda daha çok öldü (A → B), yani denge değişikliği zayıf oyuncu için grup zorluğunu da artırdı. Ham veriler: [alpha10-raw](alpha10-raw/).
