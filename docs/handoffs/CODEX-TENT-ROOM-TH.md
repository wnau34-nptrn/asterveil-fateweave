# Brief ถึง Codex: ด้านในเต็นท์พัก (ART-PET-HOME-005)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-03) · ยังไม่ได้สร้างภาพ · เจ้าของ 2026-12-03: ห้องไม่ใช่ “ห้องสัตว์เลี้ยง” แล้ว แต่เป็นห้องภายในเต็นท์ ชื่อ “เต็นท์พัก” (“ตามนั้น”) ประตูหน้าค่ายเป็นกรอบประตูที่ธงของเต็นท์กลางพร้อมป้าย “ทางเข้า”

**ลำดับกับ ART-PET-HOME-004** (ฉากหลังซื้อได้ 3 ฉาก ยามพลบค่ำ/สวนมิ้นต์/ชมพูกลีบกุหลาบ, [คิว §37](CODEX-ART-QUEUE-TH.md)): ส่ง 005 ก่อน แล้วให้ 004 วาดสามฉากจากภาพเต็นท์ที่เจ้าของเลือก ไม่ใช่จากห้องไม้เดิม ระหว่างนี้เกมใช้ฟิลเตอร์สี (`home.backdrops[].tone`) ทับภาพฐานได้ทั้งห้องไม้และเต็นท์

งานนี้เปลี่ยนเฉพาะภาพพื้นหลังห้อง `room_bg` (ปัจจุบันเป็นห้องไม้หน้าต่างกระจก จาก ART-PET-HOME-001) พร็อพ เฟอร์นิเจอร์ ตัวละคร พื้นที่เดิน และกติกาห้องไม่เปลี่ยน การเลือกภาพเป็นของเจ้าของ ผล CI/เทสต์ไม่ใช่การอนุมัติ

```text
เป้าหมาย: ภาพพื้นหลังแนวตั้ง “ด้านในเต็นท์พัก” แทน public/assets/pets/home/room_bg.webp ให้ต่อเนื่องกับประตูเต็นท์ในค่าย
บริบทเกมและไฟล์ที่ตรวจแล้ว: src/ui/pet-home.ts (.home-backdrop ใช้ HOME_ART.room จาก src/ui/pet-art.ts), src/core/world/pet-home.ts (HOME_FLOOR x 7–93 % y 50–79 % ของกรอบ 390×844, ทางเข้า HOME_SPAWN x50 y76), src/content/world/rules.ts home (ตาราง 12×6, รัง col0–3 row0, ช่องประตู col5–6 row5); ฉากค่าย public/assets/lobby/lobby_bg.webp (เต็นท์ผ้าครีม ขอบเขียวหัวเป็ด ธงเขียวหัวเป็ดลายทอง)
ภาพอ้างอิงที่แนบ/เข้าถึงได้: public/assets/pets/home/room_bg.webp (ห้องเดิม: ใช้ขนาด เส้นผนัง-พื้น และโทนแสง), docs/validation/pets/pet-door/camp-door-390.png (ประตูเต็นท์ในค่าย), public/assets/lobby/lobby_bg.webp (ผ้าเต็นท์และธงที่ต้องเข้ากัน), docs/validation/pets/pet-home/home-visit-390.png (ห้องในเกมพร้อมพร็อพและ HUD)
ข้อกำหนดที่ยืนยันแล้ว: semi-chibi ของเกม (เส้นขอบชัด สีอิ่ม เงา cel); เป็นด้านในเต็นท์ผ้า ไม่ใช่บ้านไม้; ไม่มีตัวละคร สัตว์ ตัวอักษร หรือ UI; HUD เป็น DOM
สมมติฐานและข้อมูลที่ยังขาด: ใช้พร็อพเดิม (รัง โต๊ะ ม้านั่ง พรม) ต่อได้ ถ้าเจ้าของอยากเปลี่ยนรังให้เข้าธีมเต็นท์ ให้เป็นงานแยก; ห้องเดียว ไม่มีธีมให้เลือก
ท่า ทิศ จำนวนเฟรม และจังหวะ: ภาพนิ่ง (ตะเกียงกะพริบทำด้วยโค้ดถ้าต้องการภายหลัง)
ขนาดเฟรม จุดยึด และรูปแบบไฟล์: room_bg.png 780×1688 ทึบ (2× ของ 390×844); ผนังผ้าครึ่งบนจบที่เส้นพื้น y≈844 px เหมือนห้องเดิม; พื้นเดินได้ y 844–1334 px โล่ง; y 1334–1688 พื้นต่อเนื่องเรียบ (HUD วางทับ)
คำอธิบายด้านภาพ: มองจากในเต็นท์ใหญ่ ผ้าใบสีครีมโค้งขึ้นสู่เสากลางไม้ ขอบผ้าและแถบผ้าสีเขียวหัวเป็ดขลิบทอง (เข้ากับเต็นท์ข้างนอก) ผนังหลังมีช่องเปิดผ้าม่านผูกรวบสองข้าง มองเห็นท้องฟ้ายามเย็นและทะเลสาบไกลๆ แทนหน้าต่างกระจก ธงเขียวหัวเป็ดลายทองแขวนเสา ตะเกียงทองแขวนจากคานสองดวง พวงธงสามเหลี่ยมเล็กพาดเพดาน หีบไม้และชั้นวางของเตี้ยชิดผนังขวา (อยู่บนผนัง ไม่ล้ำลงพื้น) พื้นเป็นแผ่นไม้ปูทับดินพร้อมพรมผืนใหญ่ขอบทองบางๆ แสงอุ่นจากตะเกียงผสมม่วงสนธยา
Prompt สำหรับเครื่องมือสร้างภาพ: ดูบล็อก copy-ready ด้านล่าง
งานปรับ asset และ metadata: prompts.json, seeds.json, validation.json (SHA-256 ทุกไฟล์), preview 390px, NOTES.md, สคริปต์ handoff ที่ทำซ้ำได้
งานนำเข้าเกมและการเปลี่ยนสถานะ: Claude แปลง lossless webp แทน public/assets/pets/home/room_bg.webp (เปลี่ยน hash ใน pet-art.ts) แล้วถ่าย 390px ให้เจ้าของดู ไม่ใช่งาน Codex
เกณฑ์ตรวจรับ: อ่านออกว่าเป็น “ในเต็นท์” ที่ 390px; ผ้า/ธงเข้ากับเต็นท์ในค่าย; พื้น y 844–1334 โล่ง ไม่มีของวางบนพื้น; เส้นผนัง-พื้นที่ y≈844; ไม่มีตัวอักษร/UI/ลายตารางปลอม; พร็อพเดิมวางแล้วกลืนกับฉาก
ขอบเขตงานที่ผู้ใช้อนุญาต: branch art/art-pet-home-005 จาก feature/fateweave-initial-prototype ไฟล์เฉพาะ incoming/ART-PET-HOME-005/ ห้ามแตะ src/ tests/ public/ .github/ หรือภาพเดิม เปิด PR ไม่ merge
```

## Prompt copy-ready (ART-PET-HOME-005)

```text
CODEX ART TASK — ART-PET-HOME-005 (art only): the rest tent interior (replaces the pet-home room background)

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md and docs/handoffs/CODEX-TENT-ROOM-TH.md first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-005 from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-005/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge.

CONTEXT: the owner turned the pet home into the inside of the camp tent, named “เต็นท์พัก” (rest tent). In the camp the player now enters through a doorway at the middle tent (docs/validation/pets/pet-door/camp-door-390.png). The room keeps everything else: the player's hero and pets walk on the floor and the existing props (nest, table, bench, rugs) and DOM HUD are placed on top. Current background to replace: public/assets/pets/home/room_bg.webp (a wooden house with a glass window — wrong for a tent). In-game view with props and HUD: docs/validation/pets/pet-home/home-visit-390.png. Outside tent to match: public/assets/lobby/lobby_bg.webp (cream canvas, teal trim, teal banners with a gold emblem).

DELIVER:
1. room_bg.png — 780×1688 opaque (2× of 390×844), same layout as the current room_bg: back wall in the upper half meeting the floor at y ≈ 844 px; walkable floor y 844–1334 px completely empty; y 1334–1688 plain continuous floor (the HUD sits there).
   Picture: inside a large fantasy camp tent at dusk. Cream canvas walls and a sloped canvas ceiling rising to a central wooden pole and beams; teal canvas trim and bands with thin gold edging matching the camp tents; in the middle of the back wall an open tent flap tied back on both sides, showing a purple-orange sunset sky over a distant lake (instead of a glass window); a teal banner with a gold emblem hanging on a pole; two golden lanterns hanging from the beams giving warm light; a small string of triangular pennants under the ceiling; a low wooden chest and a short shelf with jars against the right wall (on the wall line, not on the floor). Floor: wooden boards laid over packed earth, warm and readable, planks running left-right. No characters, no animals, no text, no UI, no buttons.
2. Two variants R1 and R2 of room_bg.png (R1 recommended: the tied-back flap centred; R2: flap slightly left with the banner pole right) so the owner can pick. This is the base “warm” backdrop (`home.backdrops` id warm); the three bought backdrops of ART-PET-HOME-004 will be repainted from the picked tent later, so keep the composition simple to recolour.
3. preview-390/ — each variant at 390×844 with the current props (incoming/ART-PET-HOME-001 nest_empty, table_fruit, bench, rug_a) placed on the floor as in home-visit-390.png, for the owner.

STYLE: the game's semi-chibi art — clean outlines, saturated cel shading (compare foe_mirror_shade, foe_hunter, foe_ruin_bat, foe_water_spirit and public/assets/pets/pets.webp); warm lantern light mixed with purple dusk. Original art only.

FILES: prompts.json, seeds.json, validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Gates: exactly 780×1688, opaque, no text anywhere, floor band y 844–1334 empty, the wall/floor line at y ≈ 844. Push with normal git, fetch back, verify every SHA-256 and decode every PNG with Pillow.

APPROVAL: the owner picks R1 or R2; CI or tests are not approval. Claude converts the pick to lossless webp at public/assets/pets/home/room_bg.webp.
