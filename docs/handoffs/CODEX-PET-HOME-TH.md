# Brief ถึง Codex: บ้านสัตว์เลี้ยง (ART-PET-HOME-001 / 002)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-03) · ยังไม่ได้สร้างภาพ · แผน [PET_HOME_PLAN_TH.md](../design/PET_HOME_PLAN_TH.md) · กติกา prompt [ANIMATION_PROMPT_QUALITY_TH.md](ANIMATION_PROMPT_QUALITY_TH.md)

ส่งทีละงาน 001 ก่อน แล้ว 002 เมื่อเจ้าของเลือกภาพห้องแล้ว การเลือกภาพและอนุมัติ motion เป็นของเจ้าของ ผล CI/เทสต์ไม่ใช่การอนุมัติ

## ART-PET-HOME-001 — ห้องและพร็อพ

```text
เป้าหมาย: ฉากบ้านสัตว์เลี้ยงแนวตั้งแทนห้องที่วาดด้วย CSS ใน src/ui/pets.css (H1) พร้อมพร็อพแยกชั้นที่ตัวละคร/สัตว์เดินอ้อมได้
บริบทเกมและไฟล์ที่ตรวจแล้ว: src/ui/pet-home.ts (ห้อง DOM), src/core/world/pet-home.ts (HOME_FLOOR x 7–93 % y 50–79 %, HOME_PROPS: nest x7–36 y50–56, table x46–66 y50–54, bench x72–93 y50–59; เป็น % ของกรอบ 390×844), public/assets/pets/pet_den.webp (รังเดิม 512×256 สองช่อง)
ภาพอ้างอิงที่แนบ/เข้าถึงได้: docs/validation/pets/pet-home-concept/home-portrait.png (ทิศทางเท่านั้น ไม่ลอกสัตว์/ตัวละครในภาพ), docs/validation/pets/pet-home/home-pets-390.png (ห้อง H1 ปัจจุบัน)
ข้อกำหนดที่ยืนยันแล้ว: สไตล์ semi-chibi ของเกม (เส้นขอบชัด สีอิ่ม เงา cel; อ้างอิง foe_mirror_shade, foe_hunter, foe_ruin_bat, foe_water_spirit) โทนอบอุ่นไม้+ม่วงสนธยา; ไม่มีตัวละคร สัตว์ หรือตัวอักษรในภาพ; HUD เป็น DOM จึงห้ามวาดปุ่ม
สมมติฐานและข้อมูลที่ยังขาด: ห้องเดียวก่อน (ยังไม่มีธีม); เฟอร์นิเจอร์ร้านเป็นงาน 003 หลังเจ้าของตอบเรื่องร้าน
ท่า ทิศ จำนวนเฟรม และจังหวะ: ภาพนิ่ง; ตะเกียง/หน้าต่างกะพริบทำด้วยโค้ด
ขนาดเฟรม จุดยึด และรูปแบบไฟล์: room_bg 780×1688 PNG ทึบ (พื้นไม้โล่งในช่วง y 844–1334 px ให้เดิน, ส่วนล่าง 1334–1688 เป็นพื้นต่อเนื่องเรียบ เพราะ HUD วางทับ); props แยกไฟล์ RGBA จริง: nest_empty / nest_egg 512×256, table_fruit 384×192, bench 448×224, rug_a 768×320, rug_b 448×192 — เท้าพร็อพแตะขอบล่างของภาพ กึ่งกลางแนวนอน
คำอธิบายด้านภาพ: ห้องไม้โถงสูง หน้าต่างโค้งกลางมองเห็นทะเลสาบ/ปราสาทลอยยามเย็น เถาดอกไม้ม่วงห้อยจากคาน ตะเกียงทองสองข้าง ธงรูปอุ้งเท้าน้ำเงินทอง ชั้นหนังสือขวา พื้นไม้กระดานแนวนอน
Prompt สำหรับเครื่องมือสร้างภาพ: "Portrait 9:19.5 cozy fantasy pet house interior, semi-chibi game art, clean outlines, saturated cel shading, warm wooden hall, tall arched window centered on upper half showing a sunset lake with floating castle, purple wisteria vines on beams, two golden wall lanterns, blue banner with gold paw emblem, bookshelf on the right wall, empty polished plank floor filling the lower half, no characters, no animals, no text, no UI" + prompt แยกต่อพร็อพ "isolated <prop>, same style, transparent background, front three-quarter view, soft contact shadow"
งานปรับ asset และ metadata: seeds.json/prompts.json/validation.json (SHA-256 ทุกไฟล์), preview 390px ที่วางพร็อพตามกรอบ HOME_PROPS, NOTES.md
งานนำเข้าเกมและการเปลี่ยนสถานะ: Claude แปลงเป็น webp lossless ใน public/assets/pets/home/ และแทน CSS ห้อง (ไม่ใช่งาน Codex)
เกณฑ์ตรวจรับ: พื้นเดินได้โล่งตามช่วง; ไม่มีตัวอักษร/ลายตารางปลอม; alpha จริงที่พร็อพ; เท้าพร็อพตรงกรอบชน; อ่านออกที่ 390px; semi-chibi เข้ากับสัตว์ใน pets.webp
ขอบเขตงานที่ผู้ใช้อนุญาต: branch art/art-pet-home-001 จาก feature/fateweave-initial-prototype ไฟล์เฉพาะ incoming/ART-PET-HOME-001/ ห้ามแตะ src/ tests/ public/ .github/ หรือภาพเดิม เปิด PR ไม่ merge; push ด้วย git ปกติแล้ว fetch กลับตรวจ SHA-256 และ decode ด้วย Pillow
```

## ART-PET-HOME-002 — ท่าผู้เล่นในบ้าน (เดิน/นั่ง/ดีใจ)

```text
เป้าหมาย: ท่าวาดจริงแทนท่าที่ทำด้วย CSS (เด้ง/ย่อตัว) ของตัวละครที่เดินในบ้าน
บริบทเกมและไฟล์ที่ตรวจแล้ว: ตัวในบ้าน = Aegis `guardian` (src/game/visuals/assets.ts actorArt guardian = units frame 0); ท่า victory ของ Aegis R3 (LIFE-001) และ idle W1b มีแล้ว ใช้เป็นแบบความต่อเนื่องของชุด/อาวุธ
ภาพอ้างอิงที่แนบ/เข้าถึงได้: seed = ช่อง units frame 0 ในเกม (cell 512, หันขวา, เส้นพื้น y≈497)
ข้อกำหนดที่ยืนยันแล้ว: semi-chibi เดิมของ Aegis ห้ามเปลี่ยนชุด โล่ ดาบ หรือสัดส่วน; หันขวา (เกมกลับด้านเอง)
สมมติฐานและข้อมูลที่ยังขาด: ถ้าเจ้าของเลือกให้ผู้เล่นเลือกฮีโร่เอง งานนี้จะขยายเป็นทุกคลาสทีละชุด (ยังไม่สั่ง)
ท่า ทิศ จำนวนเฟรม และจังหวะ: walk 6 เฟรม loop (~0.6 วินาที/รอบ), sit 2 เฟรม (ย่อลง → นั่งค้าง บนเบาะต่ำ ไม่วาดเก้าอี้), cheer 6 เฟรม (ย่อ → กระโดดชูดาบ → ลง → ยืน) เล่นครั้งเดียว
ขนาดเฟรม จุดยึด และรูปแบบไฟล์: หนึ่ง strip ต่อท่า cell 512×512 RGBA, เส้นพื้น y≈497 ทุกเฟรม (ยกเว้นช่วงลอยของ cheer), ขนาดตัวเท่า seed ทุก strip, ช่องว่างโปร่งใสระหว่างเฟรมกว้างจริง ไม่ตัดดาบ/ผม
คำอธิบายด้านภาพ: เดินสบาย ๆ ในบ้าน ผ้าคลุมพลิ้วเล็กน้อย; นั่งพักยิ้ม; ดีใจกระโดดเล็กชูดาบ ไม่มีแสง VFX ใน body strip
Prompt สำหรับเครื่องมือสร้างภาพ: "Same character as seed, semi-chibi, clean outline, saturated cel shading, side view facing right, transparent background, <pose> animation strip, consistent scale and ground line, no effects, no text"
งานปรับ asset และ metadata: seeds/raw strips/preview 390px/prompts.json/seeds.json/strips.json/validation.json/NOTES.md/สคริปต์ handoff
งานนำเข้าเกมและการเปลี่ยนสถานะ: Claude แพ็ก atlas lossless (scripts/repack-atlas-lossless.py) โหลดเฉพาะตอนเปิดบ้าน และตรวจ scripts/unit-anatomy-audit.py
เกณฑ์ตรวจรับ: ตามรายการ "เกณฑ์ตรวจรับ" ใน ANIMATION_PROMPT_QUALITY_TH.md + เท้าไม่ไถลเมื่อเดินที่ความเร็ว 26 %/วินาทีของกรอบ
ขอบเขตงานที่ผู้ใช้อนุญาต: branch art/art-pet-home-002 เหมือน 001 เปิด PR ไม่ merge
```
