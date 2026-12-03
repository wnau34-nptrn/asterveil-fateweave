# LIFE-002 R7 · คลิปท่าชนะ 7 ตัวสำหรับอนุมัติ motion — 2026-12-03

เจ้าของสั่ง “เอาเข้าเกมทั้ง 7 ตัวแล้วทำคลิปให้ดู” หลัง Codex ส่ง R7 ([PR ภาพ #384](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/384) commit `c0e0980`) เจ้าของดูผลตรวจแล้วตอบ “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้” (2026-12-03): **การ์แรน แบรนน์ เซฟา เข้าเกม** ส่วนมิรา โทมา โคริน เซริส ส่งกลับให้ Codex แก้ใน R8 (ดู `docs/handoffs/CODEX-HERO-LIFE-TH.md`) คลิปของสี่ตัวนั้นเก็บไว้เป็นประวัติรีวิว

คลิป Chromium 390 × 844 ฉากต่อสู้จริง ศัตรู 1 HP: ท่ายืน → ตีครั้งสุดท้าย → ท่าชนะ 5 เฟรม × 140 ms แล้วค้างเฟรมท้าย

| ตัว | คลิป | สถานะจาก Codex | ความเห็น Claude |
| --- | --- | --- | --- |
| มิรา | [victory-mira-390.mp4](victory-mira-390.mp4) | pass | ขยับน้อยมาก ไม่ได้ยกกำปั้นตามบรีฟ |
| การ์แรน | [victory-garran-390.mp4](victory-garran-390.mp4) | pass | ยกโล่ขึ้นอก อ่านออก โล่บังคางเล็กน้อย |
| แบรนน์ | [victory-brann-390.mp4](victory-brann-390.mp4) | candidate | ยกค้อนหัวเราะ ชัด (Codex: รอยต่อที่ด้าม) |
| เซฟา | [victory-sefa-390.mp4](victory-sefa-390.mp4) | candidate | ไขว้กริช ชัด (Codex: ด้ามกริชดูหลุดมือในเฟรม 3) |
| โทมา | [victory-toma-390.mp4](victory-toma-390.mp4) | pass | ขวดยาขยับน้อย ไม่มีชูนิ้ว |
| โคริน (`metta`) | [victory-metta-390.mp4](victory-metta-390.mp4) | candidate | เปลี่ยนท่ากระโดดจากเฟรมแรก ก้มหน้าจนเห็นหน้าน้อย |
| เซริส (`lalin`) | [victory-lalin-390.mp4](victory-lalin-390.mp4) | candidate | กางพัดกว้างขึ้น ขยับน้อย |

ตรวจ SHA-256 ครบ 116 ไฟล์ตาม validation.json ของ R7 เฟรมแรกตรง seed ทุกตัว atlas เสริม `<sheet>_victory` ตัวละ 196–265 KB เส้นพื้นที่มองเห็นอยู่แถว 496 เท่าท่ายืน

ทำซ้ำ (เฉพาะสามตัวที่อนุมัติ, `R7_SHEETS` ใน build_victory.py): `python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/build_victory.py . --write --life002-r7 <art checkout>/incoming/ART-UNIT-ANIMATION-LIFE-002/r7` แล้ว `FX_CLIPS=1 npx playwright test tests/browser/hero-life-clips.spec.ts --grep 'victory-(mira|garran|brann|sefa|toma|metta|lalin)' --output=test-results/r7` และ `python3 tests/browser/fixtures/encode-hero-life-clips.py test-results/r7 docs/validation/hero-life-2026-11-27/life002-r7`
