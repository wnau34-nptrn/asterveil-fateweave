# PET-5 — สัตว์เลี้ยงในศึก (390px)

2026-11-28 · ไม่เปลี่ยนกฎ/เซฟ (ยัง v72) · ภาพจาก ART-PET-004 (PR #398; SHA-256 ตรง `validation.json` ทุกไฟล์)

เจ้าของ 2026-11-29 “อนุมัติ คลิป PET-5”

| ไฟล์ | เห็นอะไร |
|---|---|
| `meadow_fox-motion.webm/.png` | จิ้งจอก: เสี้ยวทอง + รอยเล็บบนศัตรู HP น้อยสุด ป้าย “สัตว์งับ −n” |
| `rift_crystal_moth-motion.*` | มอธ: ผลึกลิลลี่เหนือหัวศัตรู HP มากสุด (expose, ไม่ใช่ Mark) |
| `thicket_piglet-motion.*` | ลูกหมู: ใบมอสรอบฮีโร่ HP% น้อยสุด |
| `fort_gargoyle_pup-motion.*` / `-reduced.*` | การ์กอยล์: โล่หินรอบฮีโร่; reduced = ภาพนิ่งช่วง peak |
| `forest_lantern_owl-motion.*` | นกฮูก: โคมอำพัน + ขนบนฮีโร่ที่สกิลรอนานสุด (ฉากทดสอบ `every=1` + ฮีโร่ใช้สกิลมีคูลดาวน์ไว้แล้ว เพราะนกฮูกช่วยได้ก็ต่อเมื่อมีสกิลที่กำลังพัก — ตรงกับผล sim ว่าช่วยน้อย) |
| `gate_starveil_slime-motion.*` | สไลม์: ละอองมินต์ที่ฮีโร่ทุกคนที่ยังยืน |

- สัตว์ยืนมุมซ้ายล่างของสนาม (ไม่รับแตะ) ท่า idle; เปลี่ยนเป็นท่า `assist` ตอนที่ event ของสัตว์ (`sourceId` `pet`) เล่นจริง · ชิป “สัตว์ n/3” ในหัวศึก
- เอฟเฟกต์ prepare → peak → fade วาดบนผู้รับจริงของ event; ไม่มี event ของสัตว์ = ไม่วาด · ลดการเคลื่อนไหว = ภาพ peak นิ่ง
- คลิปเป็นภาพจับเฟรมจริงของ Chromium จำลอง 390×844 (ไม่ใช่มือถือจริง) สร้างใหม่ด้วย `PET_CLIPS=1 npx playwright test tests/browser/pet-assist.spec.ts`
- ฉากทดสอบ: `tests/browser/fixtures/pet-assist.html?pet=&assist=&every=&warm=` (QA เท่านั้น)
