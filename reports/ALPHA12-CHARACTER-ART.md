# Alpha.12 · Karakter oranları ve kıyafet animasyonu

Durum: **açık (ART-004, ART-007, ANIM-003)**. Bu fazda karakter oranı, kıyafet skinning'i veya yürüyüş için kod değişikliği yapılmadı.

Tek ilgili değişiklik sunum tarafında: silah geri tepme pozu (`pose.ts` `kick` ve `recoil`). Ayrıntı [ALPHA12-COMBAT.md](ALPHA12-COMBAT.md) içinde.

## Mevcut ölçü (Alpha.9, eş ölçek)
İnsan 1,798 · elf 1,933 · cüce 1,498 · ork 1,954 · Külsoylu 1,834 · sürüngen 1,728 m.

Kullanıcının Alpha.7 ork, cüce ve uzun boy şikâyeti için yeni fiziksel onay yok. **Saha sonucu olmadan kapatılmadı.**

## Sonraki iş (öncelik sırası)
1. Aynı ışık, kamera ve ölçekte altı ırk A/B: cüce kompakt gövde, ork boyun, çene ve omuz. Kök ölçeğiyle ezme ya da uzatma yapılmayacak.
2. Esnek kıyafet skinning'i: omuz, bel/kalça, diz/dirsek ağırlıkları. Rijit plaka rijit kalabilir.
3. Saç, sakal ve miğfer; pelerin ve kuyruk; FPS clipping.
4. 40 aktör LOD ve GPU maliyeti.

Hitbox ve menzil görsel değişimden bağımsız kalmalı: görsel ölçek gameplay menzilini değiştirmez.
