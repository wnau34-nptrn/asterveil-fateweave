# Brief ถึง Codex: ห้องโรงตีเหล็ก + ไอคอน HUD (ART-FORGE-ROOM-001)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-04) · ยังไม่ได้ส่ง · ยังไม่ได้สร้างภาพ

เจ้าของ 2026-12-04: “อยากให้หน้าโรงตีเหล็ก โรงอัพเกรดเป็นแบบหน้าเต้นท์ด้วยอ่ะ” โค้ดห้องทำแล้ว ([แผน](../design/FORGE_ROOM_PLAN_TH.md)) และตอนนี้ใช้ฉากที่ CSS วาดแทนชั่วคราว ภาพชุดนี้มาแทนฉากชั่วคราวกับไอคอนเส้นของ HUD ส่วน NPC ช่าง (ลุงบอร์ก) ใช้ atlas เดิมในค่าย `npcAtlasUrl('smith')` ไม่ต้องวาดใหม่

ตำแหน่งที่โค้ดใช้ (กรอบ 390×844 ภาพวาด 780×1688 = 2 เท่า): ช่างยืนกลาง x 50 % กว้าง 48 % สูงจาก y 11 % ถึง 33 % (เท้า ≈ y 32 % = 540 px ในภาพ) แผงงานเลื่อนขึ้นจาก y 31 % ถึงเหนือ HUD เมื่อเปิด หัวกระจก y 0–8 % HUD ล่าง ≈ 82 px สุดท้าย (y 1524–1688 ในภาพ)

```text
เป้าหมาย: ฉากในโรงตีเหล็ก 1 ภาพ (780×1688) + ไอคอน HUD 5 ปุ่ม (128×128) ให้หน้าโรงตีเหล็กเป็นห้องแบบเต็นท์พัก
บริบทเกมและไฟล์ที่ตรวจแล้ว: src/ui/forge-room.ts (FORGE_ROOM_ART, HUD 5 ปุ่ม), src/ui/forge-room.css (ตำแหน่งช่าง/แผง/HUD), src/ui/forge-workbench.ts (งาน 8 อย่าง)
ภาพอ้างอิง: docs/validation/forge-room/forge-room-folded-390.png และ forge-room-enhance-390.png (ฉากชั่วคราวในเกม), incoming/ART-PET-HOME-001/room_bg.png (สไตล์/ขนาด), public/assets/lobby/npc/ (atlas ช่าง), public/assets/lobby/lobby_bg.webp (โลกของเกม), incoming/ART-PET-HOME-003/icons/ ถ้ามีแล้ว (สไตล์ไอคอน HUD)
ข้อกำหนดที่ยืนยันแล้ว: semi-chibi ของเกม เส้นขอบชัด สีอิ่ม เงา cel; ไม่มีตัวละคร ตัวอักษร หรือ UI ในฉาก; ช่างเป็นภาพ DOM ทับ ห้ามวาดช่างลงฉาก
สมมติฐาน: R1 (แนะนำ) โรงตีเหล็กไม้-หินอบอุ่น เตาไฟซ้าย ทั่งขวาช่าง; R2 โรงตีเหล็กในถ้ำผลึก (แร่ดาวเรืองแสง) ให้เจ้าของเลือก
ท่า ทิศ จำนวนเฟรม: ภาพนิ่ง
ขนาด/จุดยึด/ไฟล์: forge_room.png 780×1688 RGB ทึบ; icons/forge_<id>.png RGBA 128×128 (safe area 112)
งาน metadata: manifest.json, validation.json (SHA-256), preview-390/, NOTES.md, build_assets.py ถ้ามี post-process
งานนำเข้า: Claude แปลง WebP lossless public/assets/forge/, ใส่ FORGE_ROOM_ART, ถ่าย 390px ให้เจ้าของดู
เกณฑ์ตรวจรับ: ขนาดถูก; จุดยืนช่างว่าง; แผงเปิดแล้วยังเห็นเตา/ทั่งด้านบน; โซนใต้แผงกลางเรียบ; ไอคอนอ่านได้ที่ 24–32 px
ขอบเขต: branch art/art-forge-room-001 จาก feature/fateweave-initial-prototype ไฟล์เฉพาะ incoming/ART-FORGE-ROOM-001/ เปิด PR ไม่ merge
```

## Prompt copy-ready (ART-FORGE-ROOM-001)

```text
CODEX HANDOFF — ART-FORGE-ROOM-001
Asterveil · Fateweave: the forge room (โรงตีเหล็ก) interior plate + five HUD button icons

GOAL: The forge now opens as a full-screen room like the rest tent (เต็นท์พัก): a painted interior, the smith standing at his anvil (drawn by the game from his existing camp sprite, NOT by you), a glass header, a bottom HUD of five buttons, and the forge panel sliding up from the bottom. Today the room is a CSS stand-in. Paint the real room plate and the five HUD icons.

REPO: wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-forge-room-001. Add files only under incoming/ART-FORGE-ROOM-001/. Do not change src/, tests/, public/, .github/ or docs/. Push with normal git (no API image upload), fetch the branch back, compare SHA-256 of every file with validation.json (every file except validation.json itself) and fully decode every PNG with Pillow. Never use files from asterveil-rise-beyond.

READ FIRST: AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-FORGE-ROOM-TH.md, src/ui/forge-room.css (positions), docs/validation/forge-room/*.png (the room in game today), incoming/ART-PET-HOME-001/room_bg.png (the approved room plate: size, outline weight, detail density), public/assets/lobby/npc/ (the smith atlas: his scale and palette). Art style (owner rule): semi-chibi game world, clean outlines, saturated cel/painterly shading.

1) forge_room.png — 780×1688 RGB, opaque, composed for a 390×844 phone frame (2×). Layout bands (y in the 1688 px image):
- 0–140: top of the back wall / rafters, dark enough for a glass header with light text over it.
- 140–560: the work wall, the part that stays visible while the panel is open. A big stone hearth with a glowing fire and a hood on the LEFT (about x 6–40 %), tools hanging on the wall (tongs, hammers), a bellows, a quench barrel. A heavy anvil on a stump on the RIGHT of centre (about x 58–82 %, top of the anvil near y 500). The game draws the smith centred at x 50 %, from y ≈ 185 to y ≈ 560, feet at y ≈ 540: keep that centre spot (x 30–70 %, y 180–560) free of tall objects so he stands in front of the wall, with plank floor under his feet from y ≈ 540.
- 560–1520: the workshop floor (visible only when the player folds the panel): warm planks / flagstones, with weapon racks, ore crates with blue star-ore, a grindstone and an armour stand along the LEFT and RIGHT edges only. The middle (x 20–80 %) stays calm and low-contrast.
- 1520–1688: plain floor behind the HUD.
- Warm firelight from the left hearth, soft blue glints from star ore. No characters, no text, numbers, signs with letters or UI.
- R1 (recommended): a timber-and-stone camp forge, warm orange light. R2: the same layout set in a crystal-mine cave forge (violet rock, glowing crystals) — deliver R2 too, the owner picks.

2) HUD icons — icons/forge_<id>.png, RGBA 128×128, glyph inside a 112×112 safe area, bold silhouette readable at 24–32 px on #0f1d31 and #3a2e12, same style family as the room, no text:
- forge_enhance — hammer striking with a small “+” spark (ตีบวก)
- forge_level — a gear piece with an upward arrow (เพิ่มเลเวล)
- forge_craft — a sword resting on an anvil (สร้างอาวุธ)
- forge_recycle — a broken piece turning back into ore, circular arrow (รีไซเคิล)
- forge_tasks — a tool board with hammer, tongs and a list (งานทั้งหมด)

DELIVERABLES: forge_room.png (R1), forge_room_r2.png (R2), icons/forge_{enhance,level,craft,recycle,tasks}.png, preview-390/ (each plate at 390×844 with the smith atlas idle frame composed at x 50 %, y 11–33 %, a mock panel box from y 31 % to the HUD, and the five icons in a HUD row; plus each plate folded = without the panel), manifest.json (file, size, SHA-256, purpose), validation.json, NOTES.md (prompts, retries, which checks pass), build_assets.py if you post-process.

ACCEPTANCE: (1) plates exactly 780×1688 RGB, icons exactly 128×128 RGBA with real alpha (no fake checkerboard); (2) the smith's spot is clear and his feet land on floor at y ≈ 540; (3) hearth and anvil read clearly above the panel line (y < 520); (4) the middle floor is calm; the edge props read when folded; (5) icons distinct and legible at 24 px; (6) style matches room_bg.png; (7) SHA-256 matches after fetching back.

NOT YOURS: WebP conversion, wiring FORGE_ROOM_ART, CSS, tests and in-game screenshots — Claude does these. Artwork selection and approval are the owner's decisions; technical checks are not approval. If a file fails a check, deliver your best version and say which check it fails.

RETURN: incoming/ART-FORGE-ROOM-001/
```

**หลัง Codex ส่ง (Claude ใช้ skill `fateweave-art-intake`):** ตรวจแฮช/ขนาด/alpha → WebP lossless `public/assets/forge/forge_room.<hash>.webp` และ `forge_<id>.<hash>.webp` → ใส่ใน `FORGE_ROOM_ART` (`src/ui/forge-room.ts`) → ถ่าย 390px (แผงเปิด/พับ) ให้เจ้าของเลือก R1/R2
