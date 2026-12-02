# Alpha.10 · Boss dengesi

Üç boss, mevcut faz davranışlarıyla korundu: Mezar Muhafızı (üçlü savuruş, yere vuruş), Çürümenin Efendisi (faz 2'de iki çürük çağrısı, zehirli dalga), Lanetli Başrahip (menzilli lanet, faz 2'de geri adım). Minion kotası, boss oda kapısı, tekil boss ödül kimliği, diriltme ve reconnect/restore sözleşmesi değişmedi.

## Değişiklikler

| Kural | Alpha.9 | Alpha.10 |
| --- | --- | --- |
| Boss canı (1/2/3/4 kişi) | 1 / 1,16 / 1,32 / 1,48 | 0,80 / 1,15 / 1,55 / 2,05 |
| Boss hasarı | 1 / 1 / 1 / 1 | 0,84 / 0,94 / 1,02 / 1,12 |
| Vuruş boss hazırlığını keser | Her isabette | Solo'da evet. Partide hazırlık sürer, yalnız duruş kırılınca sendeler |
| Çürümenin Efendisi | 284 can | Can ×0,90, hasar ×0,92 |

Zırh, saldırı başlamadan önceki boşta durumu etkilemez. Duruş kırmak (ağır saldırı, kalkan darbesi) her parti boyutunda boss'u sendeletir.

## Ölçüm (tecrübeli bot, referans seed'ler)

| Boss | Parti | Eski oyun: öldürülen / ulaşılan, medyan sn, boss kaynaklı ölüm | Yeni oyun |
| --- | ---: | --- | --- |
| Mezar Muhafızı | 1 | 19/23, 12,5 sn, 3 | 19/20, 9,2 sn, 1 |
| | 2 | 8/8, 13,1 sn, 1 | 12/15, 16,7 sn, 10 |
| | 3 | 18/18, 10,3 sn, 0 | 16/21, 12,6 sn, 20 |
| | 4 | 13/13, 10,8 sn, 0 | 17/17, 15,1 sn, 14 |
| Çürümenin Efendisi | 1 | 6/15, 29,7 sn, 7 | 6/26, 19,4 sn, 17 |
| | 2 | 3/4, 13,2 sn, 2 | 4/9, 18,9 sn, 10 |
| | 3 | 5/5, 11,9 sn, 0 | 2/3, 21,8 sn, 3 |
| | 4 | 4/4, 12,1 sn, 1 | 4/4, 19,8 sn, 3 |
| Lanetli Başrahip | 1 | 6/7, 21,7 sn, 0 | 3/8, 15,2 sn, 5 |
| | 2 | 3/5, 15,6 sn, 7 | 3/4, 20,4 sn, 2 |
| | 3 | 7/7, 12,8 sn, 0 | 2/4, 47,4 sn, 8 |
| | 4 | 5/5, 7,4 sn, 0 | 5/6, 12,2 sn, 9 |

Eski oyunda kalabalık parti boss'larını 7–12 sn'de ölüm almadan eritiyordu. Yeni oyunda 3–4 kişilik boss savaşı 12–22 sn sürüyor ve oyuncu ölümleri, dolayısıyla diriltme ihtiyacı geri geliyor. Solo'da Mezar Muhafızı erişilebilir, Çürümenin Efendisi solo'nun en büyük duvarı olmaya devam ediyor (bot için 6/26). Başrahip solo örneği küçük (8 ulaşım). Boss savaşı başına süre ve ölümler ham veride `boss[].seconds` ve `players[].deaths` alanlarında.

## Açık

- Çürümenin Efendisi solo için hâlâ sert. Sonraki aday: solo'da faz 2 çağrısını bir minyona düşürmek (parti boyutu bayrağıyla).
- Boss başına özel ganimet görsel kimliği ve "garanti" etiketi kullanılmıyor. Ödül/risk oranı ve boss ganimeti için yeni görsel iş yapılmadı.
- Video kaydı yok. Kanıt simülasyon ölçümü ve birim testi (`party boss armor …`).
