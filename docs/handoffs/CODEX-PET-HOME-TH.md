# Brief ถึง Codex: บ้านสัตว์เลี้ยง (ART-PET-HOME-001 / 002)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-03) · ยังไม่ได้สร้างภาพ · แผน [PET_HOME_PLAN_TH.md](../design/PET_HOME_PLAN_TH.md) · กติกา prompt [ANIMATION_PROMPT_QUALITY_TH.md](ANIMATION_PROMPT_QUALITY_TH.md)

001 กับ 002 ชุด A ส่งพร้อมกันได้ (ไม่ขึ้นต่อกัน) 002 ชุด B–D ส่งเมื่อชุด A ผ่าน การเลือกภาพและอนุมัติ motion เป็นของเจ้าของ ผล CI/เทสต์ไม่ใช่การอนุมัติ

## ART-PET-HOME-001 — ห้องและพร็อพ

เจ้าของ OD-64: ของแต่งเป็นความงามล้วน ซื้อด้วยทอง (ร้านเป็นงาน 003 ภายหลัง) — 001 คือห้องเริ่มต้นและพร็อพเริ่มต้นเท่านั้น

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

### Prompt copy-ready (ART-PET-HOME-001)

```text
CODEX ART TASK — ART-PET-HOME-001 (art only): pet-home room background and starter props

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-PET-HOME-TH.md and docs/design/PET_HOME_PLAN_TH.md first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-001 from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge.

CONTEXT: the pet home (src/ui/pet-home.ts) is a portrait 390×844 room where the player's hero and their pets walk around. Today the room is drawn with CSS (see docs/validation/pets/pet-home/home-pets-390.png). Direction reference only, do not copy its characters or animals: docs/validation/pets/pet-home-concept/home-portrait.png. The HUD is DOM, so never draw buttons, icons or text. Coordinates below are percent of the 390×844 frame (src/core/world/pet-home.ts): walkable floor x 7–93 %, y 50–79 %; furniture feet (blocking boxes) nest x 7–36 % y 50–56 %, table x 46–66 % y 50–54 %, bench x 72–93 % y 50–59 %.

DELIVER:
1. room_bg.png — 780×1688 opaque (2× of 390×844). Upper half: tall wooden hall, a big arched window in the centre showing a sunset lake with a small floating castle, purple wisteria vines along the beams, two warm golden wall lanterns, a blue banner with a gold paw emblem on the left wall, a bookshelf on the right wall. Lower half from y 844 px: an empty polished plank floor, planks running left-right, clear of objects so characters can walk; the bottom 354 px stay plain continuous floor (the HUD sits there). No characters, no animals, no text, no UI.
2. Starter props, each a separate transparent RGBA PNG, front three-quarter view, soft contact shadow included, feet/base touching the bottom edge, centred horizontally: nest_empty.png and nest_egg.png 512×256 (woven basket with a soft blue lining; the egg version holds one golden egg matching public/assets/pets/egg.webp), table_fruit.png 384×192 (low wooden table with a bowl of red berries and a bowl of purple grapes), bench.png 448×224 (wooden bench with a blue gold-trimmed cushion and two pillows), rug_a.png 768×320 and rug_b.png 448×192 (oval blue rugs with a gold star pattern, flat top-down perspective matching the floor).
3. preview-390/ — the room at 390×844 with the props placed on their boxes above, for the owner.

STYLE: the game's semi-chibi art (clean outlines, saturated cel shading; compare foe_mirror_shade, foe_hunter, foe_ruin_bat, foe_water_spirit and the pet sprites in public/assets/pets/pets.webp) — warm wood with purple dusk light. Original art only.

FILES: prompts.json, seeds.json, validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Gates: real alpha on props (no fake checkerboard), alpha = 0 at prop corners, no text anywhere, floor band empty. Push with normal git, fetch back and verify every SHA-256 and decode every PNG with Pillow.

APPROVAL: the owner picks the art; CI or tests are not approval. Claude converts to lossless webp under public/assets/pets/home/ and replaces the CSS room.
```

## ART-PET-HOME-002 — ท่าเดินและนั่งของฮีโร่ในบ้าน (OD-64: ผู้เล่นเลือกฮีโร่เอง)

เจ้าของ 2026-12-03 “1. ให้ผู้เล่นเลือกฮีโร่เอง … / ขอ prompt ส่ง codex” → ทุกฮีโร่ที่ใช้งาน 15 ตัว (ไม่รวม Odran/Isolde ที่พักไว้) ส่งทีละชุด:

| ชุด | ฮีโร่ (id ศิลป์) |
| --- | --- |
| A | Aegis, Lyra, Eira, Seren |
| B | Garran, Mira, Toma, Sefa |
| C | Brann, Lio, Corin (metta), Cerise (lalin) |
| D | Kael, Wynne, Astrid |

- seed และ SHA-256 ใช้ตารางใน [CODEX-HERO-LIFE-TH.md](CODEX-HERO-LIFE-TH.md) (ชุดเดียวกับท่าชนะ LIFE-002) ไม่ต้องทำใหม่
- **ท่าดีใจไม่ต้องวาด**: ทุกตัวมีท่าชนะวาดจริงในเกมแล้ว (LIFE-001/002 atlas `<sheet>_victory`) Claude ใช้เป็นท่าดีใจในบ้าน
- วิธีที่ผ่านเกตใน LIFE-002 R7/R8 ใช้ต่อ: ของถือตัดจาก seed เป็นชั้นแข็ง (ย้าย/หมุนเท่านั้น) สเกลจากความกว้างหัว พื้นหลัง #FF00FF แล้วคีย์ออก ทำคีย์โพสก่อน in-between

### Prompt copy-ready (ชุด A — เปลี่ยนรายชื่อและโฟลเดอร์ `set-a` เป็นชุดถัดไปได้เลย)

```text
CODEX ART TASK — ART-PET-HOME-002 set A (art only): pet-home walk and sit strips for Aegis, Lyra, Eira, Seren

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-PET-HOME-TH.md and docs/handoffs/CODEX-HERO-LIFE-TH.md (seed table and sections "ชุด 2 R7"/"ชุด 2 R8") first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-002 from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-002/set-a/. Do not change src/, tests/, public/, .github/, existing art or other incoming folders. Open a PR into feature/fateweave-initial-prototype; do not merge.

CONTEXT: the new pet home (src/ui/pet-home.ts) lets the player pick any hero to walk around a cosy portrait room with their pets (owner decision OD-64). Today the hero is the still standing seed with a code bob (walk) and a code squash (sit). Cheering already uses each hero's approved in-game victory strip, so DO NOT draw a cheer. In game the figure is about 111 px tall on a 390 px phone; details under ~5 px do not read.

CHARACTERS AND SEEDS: Aegis, Lyra, Eira, Seren — the seed PNGs and SHA-256 listed in the seed table of CODEX-HERO-LIFE-TH.md. Verify each hash before you start. Facing right as in the seed (the game mirrors for left).

DELIVER PER CHARACTER:
1. walk — 6 frames, a seamless loop (~100 ms per frame): contact, down, passing, up, contact (other foot), passing. Relaxed homely stroll, not a march or a run. Cape/hair/skirt follow through one frame late. Head height bobs at most 8 px on the 768 canvas.
2. sit — 2 frames: (1) settling down, (2) held: sitting on the floor (or on an implied low cushion — do not draw the cushion), legs folded or stretched forward, relaxed happy face. Held frame is shown for as long as the player stays seated.

METHOD (what made LIFE-002 R7/R8 pass):
- PROPS ARE NOT REDRAWN: cut each held prop (Aegis shield + sword, Lyra blades, Eira staff/book as in the seed, Seren staff) out of the seed once as an RGBA layer and place it with a rigid transform only (move + rotate; no scale, warp or redraw). In walk the prop rides with the hand; in sit it rests across the lap or leans beside the figure, fully visible. Repaint only the fingers that wrap it.
- SCALE FROM THE HEAD: one uniform scale per character so the head width (ear to ear, hair excluded) equals the seed's. Gate: within ±4 % in every frame.
- GROUND: the lowest seed row with alpha >= 128, + 256 on the 768 canvas (the seed pasted unscaled at (128,256)). Walk: the planted sole on that row in every frame (no sliding, no floating). Sit: the seat (hips) on that row in the held frame.
- BACKGROUND: generate on flat solid #FF00FF with wide gutters, then key it out and decontaminate edge colours. Gate: alpha = 0 in gutters/corners, no magenta-hue pixel at alpha > 0, edges checked on dark #1b2233 and bright #f2efe6.
- KEY POSES FIRST: walk contact + passing and the sit held frame with the seed as the only image input; check the gates; then in-betweens.
- NO DEAD END: after two failed attempts deliver the best as "candidate" with the measured deviations; the owner decides from the in-game clip.

FORMAT: 768×768 RGBA frames, one horizontal strip per pose per character (walk 6, sit 2), body only (no VFX, sparkles, motion lines, shadow, floor or text), same face, hair, costume colours and props as the seed, semi-chibi style of the seed (big head, short thick limbs, clean outline, saturated cel shading), nothing within 4 px of the canvas edge, original art only.

FILES: seeds/ (copies + hashes), raw/, strips/<hero>_walk.png and <hero>_sit.png, preview-390/ (each loop at in-game size on the room colours #8f5934 floor), prompts.json, seeds.json, strips.json (frame order, ground row, head width per frame, prop transforms), validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Push with normal git, fetch back and verify every SHA-256 against validation.json and decode every PNG with Pillow.

APPROVAL: picking art and approving motion is the owner's; CI or tests are not approval. Claude packs the atlas (lossless), wires it into the home and records 390 px clips for the owner.
```

## ART-PET-HOME-002 ชุด B–D (เจ้าของ 2026-12-03 “อนุมัติทั้ง 4 ตัว merge ได้เลย แล้วขอ prompt ชุด B–D”)

ส่งพร้อมกันได้ทั้งสามชุด (ไม่ขึ้นต่อกัน) แต่ละชุดใช้ branch และ PR ของตัวเอง

### Prompt copy-ready (ชุด B)

```text
CODEX ART TASK — ART-PET-HOME-002 set B (art only): pet-home walk and sit strips for Garran, Mira, Toma, Sefa

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-PET-HOME-TH.md and docs/handoffs/CODEX-HERO-LIFE-TH.md (seed table and sections "ชุด 2 R7"/"ชุด 2 R8") first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-002-b from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-002/set-b/. Do not change src/, tests/, public/, .github/, existing art or other incoming folders (set A is already in the game). Open a PR into feature/fateweave-initial-prototype; do not merge.

STATUS: thank you for set A — the owner approved all four (Aegis, Lyra, Eira, Seren: “อนุมัติทั้ง 4 ตัว merge ได้เลย”) and they are in the game. Use exactly the same method, format and file layout as incoming/ART-PET-HOME-002/set-a/ (copy its build_assets.py approach); only the characters change.

CONTEXT: the pet home (src/ui/pet-home.ts) lets the player pick any hero to walk around a cosy portrait room with their pets (owner decision OD-64). Cheering uses each hero's approved in-game victory strip, so DO NOT draw a cheer. In game the figure is about 111 px tall on a 390 px phone; details under ~5 px do not read.

CHARACTERS AND SEEDS (art ids garran, mira, toma, sefa): the seed PNGs and SHA-256 listed in the seed table of CODEX-HERO-LIFE-TH.md. Verify each hash before you start. Facing right as in the seed (the game mirrors for left).

DELIVER PER CHARACTER:
1. walk — 6 frames, a seamless loop (~100 ms per frame): contact, down, passing, up, contact (other foot), passing. Relaxed homely stroll, not a march or a run. Cape/hair/cloth follow through one frame late. Head height bobs at most 8 px on the 768 canvas.
2. sit — 2 frames: (1) settling down, (2) held: sitting on the floor (or on an implied low cushion — do not draw the cushion), relaxed happy face. Held frame is shown for as long as the player stays seated. Make the held frame read clearly as SITTING at 111 px (hips on the ground, knees up or legs forward) — not a crouch or a kneel.
Character notes: Sefa: keep both daggers in reverse grip, blades fully visible in sit. Toma: goggles stay on the forehead as in the seed; the flask may rest in the lap when seated. Garran: the spear stays upright (it may lean on the shoulder when seated, never cut by the canvas top).

METHOD (what made set A and LIFE-002 R7/R8 pass):
- PROPS ARE NOT REDRAWN: cut each held prop (Garran spear + shield, Mira bow, Toma flask, Sefa both reverse-grip daggers) out of the seed once as an RGBA layer and place it with a rigid transform only (move + rotate; no scale, warp or redraw). In walk the prop rides with the hand; in sit it rests in the lap or leans beside the figure, fully visible. Repaint only the fingers that wrap it.
- SCALE FROM THE HEAD: one uniform scale per character so the head width (ear to ear, hair excluded) equals the seed's. Gate: within ±4 % in every frame.
- GROUND: the lowest seed row with alpha >= 128, + 256 on the 768 canvas (the seed pasted unscaled at (128,256)). Walk: the planted sole on that row in every frame (no sliding, no floating). Sit: the seat (hips) on that row in the held frame.
- CROP BOX (new, for the game packer): every pixel with alpha > 0 must stay inside x 40–727 and y 224–767 of the 768 canvas in every frame. Report each frame's alpha bbox in strips.json.
- BACKGROUND: generate on flat solid #FF00FF with wide gutters, then key it out and decontaminate edge colours. Gate: alpha = 0 in gutters/corners, no magenta-hue pixel at alpha > 0, edges checked on dark #1b2233 and bright #f2efe6.
- KEY POSES FIRST: walk contact + passing and the sit held frame with the seed as the only image input; check the gates; then in-betweens.
- NO DEAD END: after two failed attempts deliver the best as "candidate" with the measured deviations; the owner decides from the in-game clip.

FORMAT: 768×768 RGBA frames, one horizontal strip per pose per character (strips/<art id>_walk.png 6 cels, strips/<art id>_sit.png 2 cels), body only (no VFX, sparkles, motion lines, shadow, floor or text), same face, hair, costume colours and props as the seed, semi-chibi style of the seed (big head, short thick limbs, clean outline, saturated cel shading), original art only.

FILES: seeds/ (copies + hashes), raw/, props/, strips/, preview-390/ (each loop at in-game size on the room floor colour #8f5934, plus a sit review sheet), prompts.json, seeds.json, rig.json, strips.json (frame order, ground row, head width per frame, prop transforms, alpha bbox per frame), validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Push with normal git, fetch back and verify every SHA-256 against validation.json and decode every PNG with Pillow.

APPROVAL: picking art and approving motion is the owner's; CI or tests are not approval. Claude packs the atlas (lossless), wires it into the home and records 390 px clips for the owner.
```

### Prompt copy-ready (ชุด C)

```text
CODEX ART TASK — ART-PET-HOME-002 set C (art only): pet-home walk and sit strips for Brann, Lio, Corin, Cerise

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-PET-HOME-TH.md and docs/handoffs/CODEX-HERO-LIFE-TH.md (seed table and sections "ชุด 2 R7"/"ชุด 2 R8") first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-002-c from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-002/set-c/. Do not change src/, tests/, public/, .github/, existing art or other incoming folders (set A is already in the game). Open a PR into feature/fateweave-initial-prototype; do not merge.

STATUS: thank you for set A — the owner approved all four (Aegis, Lyra, Eira, Seren: “อนุมัติทั้ง 4 ตัว merge ได้เลย”) and they are in the game. Use exactly the same method, format and file layout as incoming/ART-PET-HOME-002/set-a/ (copy its build_assets.py approach); only the characters change.

CONTEXT: the pet home (src/ui/pet-home.ts) lets the player pick any hero to walk around a cosy portrait room with their pets (owner decision OD-64). Cheering uses each hero's approved in-game victory strip, so DO NOT draw a cheer. In game the figure is about 111 px tall on a 390 px phone; details under ~5 px do not read.

CHARACTERS AND SEEDS (art ids brann, lio, metta, lalin): the seed PNGs and SHA-256 listed in the seed table of CODEX-HERO-LIFE-TH.md. Verify each hash before you start. Facing right as in the seed (the game mirrors for left).

DELIVER PER CHARACTER:
1. walk — 6 frames, a seamless loop (~100 ms per frame): contact, down, passing, up, contact (other foot), passing. Relaxed homely stroll, not a march or a run. Cape/hair/cloth follow through one frame late. Head height bobs at most 8 px on the 768 canvas.
2. sit — 2 frames: (1) settling down, (2) held: sitting on the floor (or on an implied low cushion — do not draw the cushion), relaxed happy face. Held frame is shown for as long as the player stays seated. Make the held frame read clearly as SITTING at 111 px (hips on the ground, knees up or legs forward) — not a crouch or a kneel.
Character notes: Brann: the hammer may rest across the lap or lean against his shoulder when seated. Lio: the lute stays in his arms; seated he may hold it as if about to strum. Corin: the bead strand hangs from the palm hand, fully visible. Cerise: no turn, facing right; fans stay closed or half-open while walking so they fit the crop box; open fans resting in her lap when seated.

METHOD (what made set A and LIFE-002 R7/R8 pass):
- PROPS ARE NOT REDRAWN: cut each held prop (Brann hammer, Lio lute, Corin prayer-bead strand, Cerise both fans) out of the seed once as an RGBA layer and place it with a rigid transform only (move + rotate; no scale, warp or redraw). In walk the prop rides with the hand; in sit it rests in the lap or leans beside the figure, fully visible. Repaint only the fingers that wrap it.
- SCALE FROM THE HEAD: one uniform scale per character so the head width (ear to ear, hair excluded) equals the seed's. Gate: within ±4 % in every frame.
- GROUND: the lowest seed row with alpha >= 128, + 256 on the 768 canvas (the seed pasted unscaled at (128,256)). Walk: the planted sole on that row in every frame (no sliding, no floating). Sit: the seat (hips) on that row in the held frame.
- CROP BOX (new, for the game packer): every pixel with alpha > 0 must stay inside x 40–727 and y 224–767 of the 768 canvas in every frame. Report each frame's alpha bbox in strips.json.
- BACKGROUND: generate on flat solid #FF00FF with wide gutters, then key it out and decontaminate edge colours. Gate: alpha = 0 in gutters/corners, no magenta-hue pixel at alpha > 0, edges checked on dark #1b2233 and bright #f2efe6.
- KEY POSES FIRST: walk contact + passing and the sit held frame with the seed as the only image input; check the gates; then in-betweens.
- NO DEAD END: after two failed attempts deliver the best as "candidate" with the measured deviations; the owner decides from the in-game clip.

FORMAT: 768×768 RGBA frames, one horizontal strip per pose per character (strips/<art id>_walk.png 6 cels, strips/<art id>_sit.png 2 cels), body only (no VFX, sparkles, motion lines, shadow, floor or text), same face, hair, costume colours and props as the seed, semi-chibi style of the seed (big head, short thick limbs, clean outline, saturated cel shading), original art only.

FILES: seeds/ (copies + hashes), raw/, props/, strips/, preview-390/ (each loop at in-game size on the room floor colour #8f5934, plus a sit review sheet), prompts.json, seeds.json, rig.json, strips.json (frame order, ground row, head width per frame, prop transforms, alpha bbox per frame), validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Push with normal git, fetch back and verify every SHA-256 against validation.json and decode every PNG with Pillow.

APPROVAL: picking art and approving motion is the owner's; CI or tests are not approval. Claude packs the atlas (lossless), wires it into the home and records 390 px clips for the owner.
```

### Prompt copy-ready (ชุด D)

```text
CODEX ART TASK — ART-PET-HOME-002 set D (art only): pet-home walk and sit strips for Kael, Wynne, Astrid

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-PET-HOME-TH.md and docs/handoffs/CODEX-HERO-LIFE-TH.md (seed table and sections "ชุด 2 R7"/"ชุด 2 R8") first. Repository wnau34-nptrn/asterveil-fateweave. Create branch art/art-pet-home-002-d from feature/fateweave-initial-prototype. Add files only under incoming/ART-PET-HOME-002/set-d/. Do not change src/, tests/, public/, .github/, existing art or other incoming folders (set A is already in the game). Open a PR into feature/fateweave-initial-prototype; do not merge.

STATUS: thank you for set A — the owner approved all four (Aegis, Lyra, Eira, Seren: “อนุมัติทั้ง 4 ตัว merge ได้เลย”) and they are in the game. Use exactly the same method, format and file layout as incoming/ART-PET-HOME-002/set-a/ (copy its build_assets.py approach); only the characters change.

CONTEXT: the pet home (src/ui/pet-home.ts) lets the player pick any hero to walk around a cosy portrait room with their pets (owner decision OD-64). Cheering uses each hero's approved in-game victory strip, so DO NOT draw a cheer. In game the figure is about 111 px tall on a 390 px phone; details under ~5 px do not read.

CHARACTERS AND SEEDS (art ids kael, wynne, astrid): the seed PNGs and SHA-256 listed in the seed table of CODEX-HERO-LIFE-TH.md. Verify each hash before you start. Facing right as in the seed (the game mirrors for left).

DELIVER PER CHARACTER:
1. walk — 6 frames, a seamless loop (~100 ms per frame): contact, down, passing, up, contact (other foot), passing. Relaxed homely stroll, not a march or a run. Cape/hair/cloth follow through one frame late. Head height bobs at most 8 px on the 768 canvas.
2. sit — 2 frames: (1) settling down, (2) held: sitting on the floor (or on an implied low cushion — do not draw the cushion), relaxed happy face. Held frame is shown for as long as the player stays seated. Make the held frame read clearly as SITTING at 111 px (hips on the ground, knees up or legs forward) — not a crouch or a kneel.
Character notes: Kael: martial artist, an easy relaxed walk with loose fists, not a fighting stance; seated cross-legged, hands on knees. Wynne: the charm-doll stays hugged in one arm; talismans may sway (follow-through one frame late). Astrid: the astrolabe ring stays in one hand at the seed angle; seated it rests in her lap.

METHOD (what made set A and LIFE-002 R7/R8 pass):
- PROPS ARE NOT REDRAWN: cut each held prop (Wynne charm-doll and talismans, Astrid astrolabe ring (Kael holds nothing: hands/fists only)) out of the seed once as an RGBA layer and place it with a rigid transform only (move + rotate; no scale, warp or redraw). In walk the prop rides with the hand; in sit it rests in the lap or leans beside the figure, fully visible. Repaint only the fingers that wrap it.
- SCALE FROM THE HEAD: one uniform scale per character so the head width (ear to ear, hair excluded) equals the seed's. Gate: within ±4 % in every frame.
- GROUND: the lowest seed row with alpha >= 128, + 256 on the 768 canvas (the seed pasted unscaled at (128,256)). Walk: the planted sole on that row in every frame (no sliding, no floating). Sit: the seat (hips) on that row in the held frame.
- CROP BOX (new, for the game packer): every pixel with alpha > 0 must stay inside x 40–727 and y 224–767 of the 768 canvas in every frame. Report each frame's alpha bbox in strips.json.
- BACKGROUND: generate on flat solid #FF00FF with wide gutters, then key it out and decontaminate edge colours. Gate: alpha = 0 in gutters/corners, no magenta-hue pixel at alpha > 0, edges checked on dark #1b2233 and bright #f2efe6.
- KEY POSES FIRST: walk contact + passing and the sit held frame with the seed as the only image input; check the gates; then in-betweens.
- NO DEAD END: after two failed attempts deliver the best as "candidate" with the measured deviations; the owner decides from the in-game clip.

FORMAT: 768×768 RGBA frames, one horizontal strip per pose per character (strips/<art id>_walk.png 6 cels, strips/<art id>_sit.png 2 cels), body only (no VFX, sparkles, motion lines, shadow, floor or text), same face, hair, costume colours and props as the seed, semi-chibi style of the seed (big head, short thick limbs, clean outline, saturated cel shading), original art only.

FILES: seeds/ (copies + hashes), raw/, props/, strips/, preview-390/ (each loop at in-game size on the room floor colour #8f5934, plus a sit review sheet), prompts.json, seeds.json, rig.json, strips.json (frame order, ground row, head width per frame, prop transforms, alpha bbox per frame), validation.json (SHA-256 of every file), NOTES.md, the reproducible handoff script. Push with normal git, fetch back and verify every SHA-256 against validation.json and decode every PNG with Pillow.

APPROVAL: picking art and approving motion is the owner's; CI or tests are not approval. Claude packs the atlas (lossless), wires it into the home and records 390 px clips for the owner.
```
