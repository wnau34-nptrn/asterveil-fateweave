# ท่ายืนวนลูปของมิรา การ์แรน แบรนน์ เซฟา โทมา โคริน และเซริส (LIFE-001 W1e) — 2026-12-03

เจ้าของสั่ง “ทำท่ายืนอีก 7 ตัวที่เหลือต่อเลย” ใช้เครื่องมือและจังหวะเดียวกับ [W1c](../w1c-trio-idle/README_TH.md) และ [W1d](../w1d-idle/README_TH.md) ที่เจ้าของอนุมัติแล้ว (ดัดเฟรม 0 ในเกม ไม่วาดใหม่ 8 เฟรม × 400 ms) **รอเจ้าของตรวจคลิป**

## คลิป

ฝั่งหนึ่งยืนได้ 5 ตัว จึงแบ่งเป็นสองฉาก (เอกิสอยู่ด้วยเพื่อเทียบ)

- [idle-w1e-a-390.mp4](idle-w1e-a-390.mp4) และ [idle-w1e-a-closeup-2x.mp4](idle-w1e-a-closeup-2x.mp4): มิรา การ์แรน แบรนน์ เซฟา
- [idle-w1e-b-390.mp4](idle-w1e-b-390.mp4) และ [idle-w1e-b-closeup-2x.mp4](idle-w1e-b-closeup-2x.mp4): โทมา โคริน เซริส

| ตัว | ส่วนที่ขยับ | ไม่ขยับ |
| --- | --- | --- |
| มิรา | เปียผม ไหล่ ผ้าคลุมซ้าย | หน้า มือ ธนู ขา |
| การ์แรน | ผมด้านบน ไหล่ ริบบิ้นที่หอก | หน้า มือ ด้ามหอก โล่ |
| แบรนน์ | ผมด้านบนและด้านซ้าย ไหล่เกราะ ผ้าคาดหน้า | หน้า เครา ค้อน มือ |
| เซฟา | ผม ไหล่ ผ้าพันคอ ชายผ้าเอว | หน้า มือ มีด |
| โทมา | ผมด้านบน ไหล่ ผ้ากันเปื้อน | หน้า แว่น ขวดยา มือ |
| โคริน | ผมด้านบน ไหล่ ผ้าหน้า ชายเสื้อซ้าย พู่ลูกประคำ | หน้า มือ |
| เซริส | ผม เปีย ไหล่ ริบบิ้นสองข้าง ชายกระโปรง | หน้า มือ เท้า |

ระยะขยับในเกม 0.7–2.4 px บนเฟรม 512 Jacobian ต่ำสุด 0.71 atlas เสริม `<sheet>_idle` ตัวละ 100–240 KB (โครินคือ sheet `metta` เซริสคือ `lalin`)

## วิธีทำซ้ำ

1. `python3 -I incoming/ART-UNIT-ANIMATION-LIFE-002/w1e-idle/tools/warp_idle_w1e.py` (mask รายตัวบน seed ของ LIFE-002)
2. `python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/build_idle_w1c.py . --w1e --write`
3. `FX_CLIPS=1 npx playwright test tests/browser/hero-life-clips.spec.ts -g idle-w1e --output=test-results/hero-life-clips` แล้ว `python3 tests/browser/fixtures/encode-hero-life-clips.py test-results/hero-life-clips docs/validation/hero-life-2026-11-27/w1e-idle`
