# PET-HOME H1 — บ้านสัตว์เลี้ยง (ระยะแรก ทำบนเครื่อง)

เจ้าของสั่ง 2026-12-03 “ตามที่แนะนำ เปิดงานบ้านสัตว์เลี้ยง” · แผน [PET_HOME_PLAN_TH.md](../../../design/PET_HOME_PLAN_TH.md)

ภาพ Chromium 390 × 844 จาก `tests/browser/pet-home.spec.ts` · ห้องและพร็อพจาก ART-PET-HOME-001 (Codex PR #421) เจ้าของ 2026-12-03 “รับทั้งชุด แล้วนำเข้าเกมแทนห้องที่วาดด้วย CSS เลย” — แปลง WebP lossless (ตรงพิกเซล) ที่ `public/assets/pets/home/` รวม ~2.2 MB (ห้อง 1.24 MB) โหลดเฉพาะเมื่อเปิดบ้าน:

| ไฟล์ | สิ่งที่เห็น |
| --- | --- |
| [home-pets-390.png](home-pets-390.png) | สัตว์ 4 ตัวในห้อง ป้ายไข่รอฟักบนปุ่มฟักไข่ |
| [home-cheer-mood-390.png](home-cheer-mood-390.png) | ท่าดีใจ สัตว์ใกล้ ๆ ขึ้น ✨ แตะหมูมอสขึ้น ❤️/🎵 |
| [home-feed-390.png](home-feed-390.png) | แผงให้อาหารจากด้านล่าง ใช้คำสั่งเดิม (ทอง 100 → 85) |
| [home-hero-pick-390.png](home-hero-pick-390.png) | OD-64 เลือกฮีโร่ที่เดินในบ้าน (เลือก Eira) |
| [home-motion-390.png](home-motion-390.png) | เปิดการเคลื่อนไหว: สัตว์ 5 ตัวเดิน/วิ่ง/พัก ผู้เล่นเดินไปจุดที่แตะ |

ทดสอบ: typecheck, lint, vitest ทั้งหมด (รวม `tests/pet-home.test.ts`), build, Playwright `pet-home`, `pets-camp-map`, `pet-feed` (Chromium เท่านั้น ยังไม่ได้ตรวจ Safari/อุปกรณ์จริง)

ไม่เปลี่ยนเซฟ (v74) กฎ หรือตัวเลข · รายชื่อสัตว์ที่เรียกกลับรังเก็บในเครื่อง (`asterveil.fateweave.petHome.recalled`)
