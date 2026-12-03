# LIFE-002 · คลิปท่าชนะสำหรับอนุมัติ motion

คลิป Chromium ที่ viewport 390 × 844 ใช้ฉากต่อสู้ UI และตัวตัดสินผลของเกมจริงกับศัตรู 1 HP สำหรับทดสอบ คลิปเริ่มจากท่ายืน ผ่านการโจมตีครั้งสุดท้าย แล้วค้างที่ท่าชนะ

- [Kael R4b](victory-kael-390.mp4)
- [Wynne R4](victory-wynne-390.mp4)
- [Astrid R5](victory-astrid-390.mp4)

ท่ายืนเดิมเป็นเฟรมแรก จากนั้นเกมเล่นท่าชนะ 5 เฟรม × 140 ms ครั้งเดียวแล้วค้างเฟรมท้าย จับภาพพร้อม timestamp จริงผ่าน CDP คลิป fixture ไม่มีเสียง และใช้ Chromium emulation

| ฮีโร่ | สเกลเทียบ seed | ขนาดดาวน์โหลด atlas | ขนาดหลังถอดรหัส |
| --- | ---: | ---: | ---: |
| Kael | 0.41952 | 185,380 B | 632,736 B |
| Wynne | 0.42084 | 217,536 B | 526,416 B |
| Astrid | 0.42001 | 216,077 B | 561,904 B |

อ่านภาพจาก [PR ภาพ #384](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/384) ที่ commit `4ffe97e` ตรวจ SHA-256 และขนาดครบ 145 รายการของ manifest ที่ใช้โดยตรง (แพ็กหลัก, R4 และ R5) เปิด PNG ครบ และตรง seed ในเฟรมแรกของแต่ละตัว สเกลหนึ่งค่าต่อตัวและเส้นพื้นเดียวกับท่ายืน ตรวจ alpha แล้วภาพไม่ถูกตัด [ผลวัด atlas](atlas-measurements.json)

เทสต์ Chromium ตรวจการค้างเฟรมท้ายและ reduced motion ผ่าน 2 กรณี เทสต์โหลด atlas ผ่าน 4 กรณี มีการตรวจคลิปทั้งสามที่ความกว้าง 390 px ด้วย FFmpeg เจ้าของดูคลิปแล้วตอบ “อนุมัติ” เมื่อ 29 พ.ย. 2026 ครอบคลุม Kael R4b, Wynne R4 และ Astrid R5

## ทำซ้ำ

```sh
python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/build_victory.py . --life002-trial /path/to/art-checkout/incoming/ART-UNIT-ANIMATION-LIFE-002 --write
FX_CLIPS=1 npx playwright test tests/browser/hero-life-clips.spec.ts --grep 'victory-(kael|wynne|astrid)' --output=test-results/life002-trial
python3 tests/browser/fixtures/encode-hero-life-clips.py test-results/life002-trial docs/validation/hero-life-2026-11-27/life002-trial
```
