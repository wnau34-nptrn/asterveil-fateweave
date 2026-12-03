# LIFE-002 R8 · คลิปท่าชนะ 4 ตัวสำหรับอนุมัติ motion — 2026-12-03

R8 ([PR ภาพ #384](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/384) commit `3d6e6e2`) แก้มิรา โทมา โคริน เซริส ตามบรีฟ “ชุด 2 R8” หลังเจ้าของส่งกลับจาก [R7](../life002-r7/README_TH.md) เจ้าของดูคลิปแล้วตอบ “อนุมัติทั้ง 4 ตัว เอาเข้าเกม” (2026-12-03)

คลิป Chromium 390 × 844 ฉากต่อสู้จริง: ท่ายืน → ตีครั้งสุดท้าย → ท่าชนะ 5 เฟรม × 140 ms แล้วค้างเฟรมท้าย

| ตัว | คลิป | ท่าค้าง |
| --- | --- | --- |
| มิรา | [victory-mira-390.mp4](victory-mira-390.mp4) | ชูกำปั้นเหนือหัว ยิ้ม |
| โทมา | [victory-toma-390.mp4](victory-toma-390.mp4) | ยกขวดยาขึ้นสูงแล้วค้างข้างหน้า (ชูนิ้วโป้งเห็นไม่ชัด) |
| โคริน (`metta`) | [victory-metta-390.mp4](victory-metta-390.mp4) | ดึงหมัดกลับเป็นท่าคารวะ เห็นหน้า |
| เซริส (`lalin`) | [victory-lalin-390.mp4](victory-lalin-390.mp4) | ยกพัดสองข้างเป็นรูปตัว V |

ตรวจ SHA-256 ครบ 75 ไฟล์ตาม validation.json ของ R8 เฟรมแรกตรง seed atlas เสริม `<sheet>_victory` ตัวละ 219–276 KB

ทำซ้ำ: `python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/build_victory.py . --write --life002-r8 <art checkout>/incoming/ART-UNIT-ANIMATION-LIFE-002/r8` แล้ว `FX_CLIPS=1 npx playwright test tests/browser/hero-life-clips.spec.ts --grep 'victory-(mira|toma|metta|lalin)' --output=test-results/r8` และ `python3 tests/browser/fixtures/encode-hero-life-clips.py test-results/r8 docs/validation/hero-life-2026-11-27/life002-r8`
