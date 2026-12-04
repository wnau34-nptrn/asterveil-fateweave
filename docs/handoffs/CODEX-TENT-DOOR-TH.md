# Brief ถึง Codex: ประตูทางเข้าเต็นท์พัก (ART-PET-HOME-006)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-04) · ยังไม่ได้สร้างภาพ · เจ้าของ “ทำ brief ประตู”

ประตูในค่ายตอนนี้เป็น SVG วาดด้วยโค้ด (`PET_DOOR_FRAME` ใน `src/ui/lobby-ui.ts`, CSS `.pet-door` ใน `src/ui/pets.css`) สีเรียบไม่เข้ากับภาพวาดค่าย งานนี้แทนเฉพาะภาพกรอบประตูและแผ่นป้าย ตำแหน่ง ขนาด การกด ป้ายข้อความ “ทางเข้า” (DOM) badge ไข่ และสัตว์ที่นั่งหน้าประตูคงเดิม ด้านในห้องเปลี่ยนธีมได้ (004/005) ประตูจึงต้องไม่บอกฉากข้างใน การเลือกภาพเป็นของเจ้าของ ผล CI/เทสต์ไม่ใช่การอนุมัติ

```text
เป้าหมาย: ภาพวาดกรอบประตูโค้งและแผ่นป้ายเปล่าแทน SVG ที่ประตูเต็นท์กลางในค่าย ให้กลืนกับภาพค่าย
บริบทเกมและไฟล์ที่ตรวจแล้ว: src/ui/lobby-ui.ts (PET_DOOR_FRAME, PET_DOOR_AT = จุด (1074, 612) ของ lobby_bg 2400×1000 = กึ่งกลางล่างของประตู, place() ปรับขนาดตาม scale ของฉาก), src/ui/pets.css (.pet-door กว้าง 130 หน่วยภาพค่าย สัดส่วน 130:176, .door-sign ที่ left 86 % top 38 %, .door-pet กึ่งกลางล่าง); บนมือถือ 390×844 ประตูกว้าง ≈110 CSS px สูง ≈149
ภาพอ้างอิงที่แนบ/เข้าถึงได้: docs/validation/pets/pet-door/camp-door-390.png (ประตู SVG ปัจจุบันในเกม), public/assets/lobby/lobby_bg.webp (ฉากค่าย ผ้าเต็นท์ครีม ขอบเขียวหัวเป็ด ธงลายทอง ตะเกียงทอง), incoming/ART-PET-HOME-001/room_bg.png (สไตล์ห้อง)
ข้อกำหนดที่ยืนยันแล้ว: semi-chibi/painterly cel เหมือนภาพค่าย; ไม่มีตัวอักษร ตัวเลข สัตว์ ตัวละครในภาพ; ข้อความ “ทางเข้า” และ badge เป็น DOM; ข้างในประตูเป็นแสงอุ่นเท่านั้น ไม่มีฉากห้อง
สมมติฐานและข้อมูลที่ยังขาด: ส่ง 3× ของขนาดหน่วยภาพค่าย (เผื่อจอ retina); ป้ายเป็นภาพขนาดคงที่ (ข้อความสั้น)
ท่า ทิศ จำนวนเฟรม และจังหวะ: ภาพนิ่ง (ตะเกียงกะพริบ/แสงกด hover ทำด้วยโค้ด)
ขนาดเฟรม จุดยึด และรูปแบบไฟล์: door_frame.png 390×528 RGBA (จุดยึด = กึ่งกลางขอบล่าง, ธรณีประตูแตะขอบล่าง); sign_plank.png 330×96 RGBA (ปลายลูกศรชี้ซ้ายแตะขอบซ้าย, พื้นที่ข้อความว่าง x 60–300 y 18–78)
คำอธิบายด้านภาพ: ดูบล็อก copy-ready
Prompt สำหรับเครื่องมือสร้างภาพ: บล็อก copy-ready ด้านล่าง
งานปรับ asset และ metadata: manifest.json, validation.json (SHA-256), preview-390/, NOTES.md, build_assets.py ถ้ามี post-process
งานนำเข้าเกมและการเปลี่ยนสถานะ: Claude แปลง WebP lossless แทน SVG และกรอบป้าย CSS, ถ่าย 390px ให้เจ้าของเลือก
เกณฑ์ตรวจรับ: ขนาดตรง; alpha จริง มุมโปร่ง; ธรณีแตะขอบล่าง; กลืนกับเต็นท์กลางใน preview; อ่านออกว่าเป็นประตูที่ 110 px; ไม่มีตัวอักษร
ขอบเขตงานที่ผู้ใช้อนุญาต: branch art/art-pet-home-006 จาก feature/fateweave-initial-prototype ไฟล์เฉพาะ incoming/ART-PET-HOME-006/ ห้ามแตะ src/ tests/ public/ .github/ docs/ หรือภาพเดิม เปิด PR ไม่ merge
```

## Prompt copy-ready (ART-PET-HOME-006)

```text
CODEX HANDOFF — ART-PET-HOME-006
Asterveil · Fateweave: painted entrance doorway for the rest tent (เต็นท์พัก) in the camp

GOAL: Replace the flat code-drawn SVG doorway in the camp with painted art that blends into the camp painting. The doorway stands in front of the middle tent of the camp backdrop, where its teal banner hangs; tapping it opens the player's room (เต็นท์พัก), whose inside is a themed backdrop the player can switch, so the doorway must not show any particular room.

REPO: wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-pet-home-006. Add files only under incoming/ART-PET-HOME-006/. Do not change src/, tests/, public/, .github/ or docs/. Push with normal git (no API image upload), fetch the branch back, compare SHA-256 of every file with validation.json (every file except validation.json itself) and fully decode every PNG. Never use files from asterveil-rise-beyond.

READ FIRST: AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-TENT-DOOR-TH.md. Current doorway in game: docs/validation/pets/pet-door/camp-door-390.png. Camp painting: public/assets/lobby/lobby_bg.webp (2400×1000; cream canvas tents, teal trim, teal banners with a gold emblem, golden lanterns, dusk light). The doorway's bottom centre sits at point (1074, 612) of that painting and it is 130 × 176 painting pixels; on a 390×844 phone it shows about 110 × 149 CSS px. Art style (owner rule): semi-chibi game world, clean outlines, saturated painterly cel shading matching the camp painting.

DELIVER:
1. door_frame.png — 390×528 RGBA (3× of 130×176), real alpha, transparent corners. A freestanding arched wooden doorway set into the front of a canvas tent: two carved wooden posts and a rounded arch with thin gold trim and a small carved keystone (a simple paw or star emblem, no letters), teal canvas flaps tied back to both posts matching the camp tents, a few leafy vines with tiny flowers along the arch, a small golden lantern hanging on each post, and two flat stone steps as the threshold touching the bottom edge, centred. The opening shows only a soft warm golden glow fading inward (light spilling out of a lit room) — no furniture, walls, window or scene inside. Leave the lower middle of the opening plain and dim enough that a small pet sprite (about 56 px at 3×168 px) sitting on the threshold stays readable. Soft contact shadow under the steps only.
2. sign_plank.png — 330×96 RGBA, real alpha. A small hanging wooden plank sign with gold-edged border and an arrow tip pointing LEFT (the tip touching the left edge), two short ropes rising from its top edge to the top of the image; the face is blank and evenly lit so Thai text in cream (#fff2cc) reads on it: keep x 60–300, y 18–78 free of carving and highlights. No letters, numbers or symbols.
3. Two variants R1 and R2 of door_frame.png (R1 recommended: warm walnut wood with gold trim, as described; R2: pale birch wood with teal-painted trim), same size and anchor; one sign_plank.png that fits both.
4. preview-390/ — for each variant: (a) the doorway composited onto lobby_bg.webp at the right place and scale for a 390×844 portrait phone (the camp scales the painting to the screen height, cover, vertical anchor 72 %, so the doorway is 0.844 × 130 painting px wide, bottom centre at the painting's (1074, 612)), with the sign plank to its right at the doorway's left 86 % / top 38 % and the word “ทางเข้า” laid over it in cream for the preview only; (b) the doorway alone at 110 px wide on dark and light grounds.

FILES: manifest.json (file, size, anchor, SHA-256), validation.json, NOTES.md with the generation prompts and any retries, build_assets.py if you post-process. Gates: exact sizes; real alpha with alpha = 0 at the four corners of door_frame.png; the threshold touches the bottom row; no text anywhere in the delivered PNGs (the preview overlay is allowed only in preview-390/).

NOT YOURS: WebP conversion, replacing the SVG and sign CSS, tests and in-game screenshots — Claude does these. Artwork selection and approval are the owner's decisions; technical checks are not approval. If a file fails a check, deliver your best version and say which check it fails.

RETURN: incoming/ART-PET-HOME-006/
```
