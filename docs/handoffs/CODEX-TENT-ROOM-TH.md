# Brief ถึง Codex: ฉากหลังเต็นท์พักหลายธีม (ART-PET-HOME-005)

สถานะ: **เขียน prompt แล้ว** (Claude 2026-12-03) · ยังไม่ได้สร้างภาพ

เจ้าของ 2026-12-03: ห้องชื่อ “เต็นท์พัก” (“ตามนั้น”) เข้าจากประตูเต็นท์กลางในค่าย (ป้าย “ทางเข้า”) แต่ “ส่วนภาพด้านใน ฉากหลังไม่ติดว่าต้องเป็นเต้น เป็นอะไรก็ได้ หลายๆ ธีม” — ด้านในจึงเป็นฉากธีมต่างๆ ที่ผู้เล่นซื้อด้วยทองแล้วสลับได้ (ระบบ save v76 `rules.home.backdrops`, PR #432)

- **ART-PET-HOME-004** ([คิว §37](CODEX-ART-QUEUE-TH.md)): สามฉาก dusk/mint/rose ส่งได้เลย (ไม่รอ 005) — ห้องไม้เดิมเปลี่ยนอารมณ์
- **ART-PET-HOME-005 (ไฟล์นี้)**: ธีมใหม่ที่ฉากต่างกันจริง 5 ธีม ส่งพร้อม 004 ได้ (ไม่ขึ้นต่อกัน) ฉากที่ภาพเข้ามา Claude เพิ่ม id/ชื่อ/ราคาใน `rules.home.backdrops` (ราคาเป็น draft)
- ห้องเริ่มต้น (warm = ART-PET-HOME-001) คงเดิม

สิ่งที่ตายตัวทุกธีม (เพื่อให้พร็อพ เบาะ ฮีโร่ สัตว์ ตาราง 12×6 และ HUD ใช้ได้โดยไม่แก้โค้ด): 780×1688 RGB, ผนัง/ฉากหลังครึ่งบนจบที่เส้นพื้น y≈844 px, พื้น y 844–1334 โล่ง คอนทราสต์ต่ำ (พื้นที่เดิน x 7–93 % y 50–79 % ของ 390×844), y 1334–1688 พื้นต่อเนื่องเรียบใต้ HUD ส่วนครึ่งบนเปลี่ยนได้หมด (ไม่ต้องมีหน้าต่าง ตะเกียง ชั้นหนังสือ หรือธงเหมือนห้องเดิม)

```text
เป้าหมาย: ฉากหลังเต็นท์พัก 5 ธีมใหม่ที่ผู้เล่นซื้อด้วยทอง ฉากต่างกันชัด ใช้พร็อพและพื้นที่เดินเดิมได้
บริบทเกมและไฟล์ที่ตรวจแล้ว: src/ui/pet-home.ts (.home-backdrop), src/content/world/rules.ts home.backdrops (warm/dusk/mint/rose, ตาราง 12×6, รัง col0–3 row0, ประตู col5–6 row5), src/core/world/pet-home.ts HOME_FLOOR x7–93 y50–79 %, HOME_SPAWN x50 y76
ภาพอ้างอิงที่แนบ/เข้าถึงได้: incoming/ART-PET-HOME-001/room_bg.png (ขนาด เส้นพื้น สไตล์), incoming/ART-PET-HOME-001/{nest_empty,table_fruit,bench,rug_a,rug_b}.png (พร็อพที่ต้องวางทับได้), docs/validation/pets/pet-home/home-visit-390.png (ในเกมพร้อม HUD), public/assets/lobby/lobby_bg.webp (โลกของเกม)
ข้อกำหนดที่ยืนยันแล้ว: semi-chibi ของเกม เส้นขอบชัด สีอิ่ม เงา cel; ไม่มีตัวละคร สัตว์ เฟอร์นิเจอร์บนพื้น ตัวอักษร หรือ UI; เจ้าของไม่บังคับว่าต้องเป็นเต็นท์
สมมติฐานและข้อมูลที่ยังขาด: 5 ธีมด้านล่างเป็นข้อเสนอของ Claude เจ้าของเลือก/ตัดได้; ราคา draft 200 ทองเท่า 004; หนึ่งภาพต่อธีม (ไม่มี R2 เว้นแต่ธีมนั้นตีความยาก)
ท่า ทิศ จำนวนเฟรม และจังหวะ: ภาพนิ่ง
ขนาดเฟรม จุดยึด และรูปแบบไฟล์: room_<id>.png 780×1688 RGB ทึบ ตามกรอบตายตัวข้างบน
คำอธิบายด้านภาพ: ดูรายการธีมใน prompt
Prompt สำหรับเครื่องมือสร้างภาพ: บล็อก copy-ready ด้านล่าง
งานปรับ asset และ metadata: manifest.json, validation.json (SHA-256), preview-390/, floor-check.png, NOTES.md, build_assets.py ถ้ามี post-process
งานนำเข้าเกมและการเปลี่ยนสถานะ: Claude แปลง WebP lossless, เพิ่ม id/ชื่อใน rules.home.backdrops (โหลดเฉพาะฉากที่ใช้), ถ่าย 390px ให้เจ้าของเลือก
เกณฑ์ตรวจรับ: ขนาดถูก; เส้นพื้น y≈844; พื้นเดินได้โล่งและพร็อพ/ฮีโร่อ่านออกใน preview; ห้าธีมต่างกันชัดและอ่านตามชื่อได้ที่ 390px; ไม่มีตัวอักษร/UI/ตัวละคร
ขอบเขตงานที่ผู้ใช้อนุญาต: branch art/art-pet-home-005 จาก feature/fateweave-initial-prototype ไฟล์เฉพาะ incoming/ART-PET-HOME-005/ ห้ามแตะ src/ tests/ public/ .github/ docs/ หรือภาพเดิม เปิด PR ไม่ merge
```

## Prompt copy-ready (ART-PET-HOME-005)

```text
CODEX HANDOFF — ART-PET-HOME-005
Asterveil · Fateweave: five new themed backdrops for the rest tent (เต็นท์พัก) room

GOAL: Five new room background plates the player can buy with gold and switch between. Unlike ART-PET-HOME-004 (the same wooden room in three moods), each theme here is a different place. The owner: the inside does not have to be a tent, anything goes, many themes.

REPO: wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-pet-home-005. Add files only under incoming/ART-PET-HOME-005/. Do not change src/, tests/, public/, .github/ or docs/. Push with normal git (no API image upload), fetch the branch back, compare SHA-256 of every file with validation.json (every file except validation.json itself) and fully decode every PNG. Never use files from asterveil-rise-beyond.

READ FIRST: AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md, docs/handoffs/CODEX-TENT-ROOM-TH.md, incoming/ART-PET-HOME-001/ (NOTES.md placement section, room_bg.png, the prop PNGs, preview-390/), src/core/world/pet-home.ts (HOME_FLOOR x 7–93 %, y 50–79 %), src/content/world/rules.ts `home` (backdrops, grid 12×6). Art style (owner rule): semi-chibi game world, clean outlines, saturated cel/painterly shading like room_bg.png.

FIXED FOR EVERY THEME (so the shipped nest, table, bench, rugs, heroes, pets and the DOM HUD fit without code changes):
- 780×1688 RGB PNG, opaque.
- Rows 0–843: the back of the scene (wall, cave face, trees, sky...) — free per theme. It meets the floor along a clear, roughly horizontal line at y ≈ 844.
- Rows 844–1333: ONLY floor (boards, flat stone, packed earth, moss, deck...). The playable area x 7–93 %, y 50–79 % of the 390×844 frame stays empty, flat-looking, mid-tone and low-contrast so props and characters keep a clear silhouette: no strong patterns, highlights, objects, rugs, puddles, grass tufts or cast shadows on it.
- Rows 1334–1687: the same floor continues plainly behind the HUD.
- No characters, no pets, no furniture or nest on the floor, no text or numbers, no UI.

THE FIVE THEMES (id — Thai name — picture):
1. tent — กระโจมค่าย — inside a large camp tent at dusk: cream canvas walls and sloped ceiling to a central wooden pole, teal trim with thin gold edging and a teal banner with a gold emblem (match public/assets/lobby/lobby_bg.webp), an open tied-back flap in the back wall showing a sunset sky, two hanging golden lanterns, pennant string under the ceiling; floor of wooden boards over packed earth.
2. crystal — ถ้ำผลึก — a cosy cave room in an old crystal mine: rough violet rock walls with clusters of glowing blue and purple crystals giving soft light, a wooden support beam frame, a lantern on a hook; floor of smooth flat stone slabs.
3. treehouse — บ้านต้นไม้ — a round room inside a giant tree: curved living-wood walls with bark texture, a round window showing green canopy and sunbeams, hanging leafy vines and small mushroom lamps; floor of sanded wooden boards.
4. moonlake — ศาลาทะเลสาบจันทร์ — an open lakeside pavilion at night: slender white stone pillars and a curved roof edge framing a silver moon over a calm lake with lotus lights, soft blue light; floor of pale wooden deck boards (the deck fills the floor band; water only above y 844).
5. starlight — หอดูดาว — a small observatory room: dark blue walls, a large round dome opening showing a starry sky and galaxy swirl, a brass telescope against the back wall, shelves with star charts and globes (all on the wall line); floor of dark polished wood.

DELIVERABLES: room_tent.png, room_crystal.png, room_treehouse.png, room_moonlake.png, room_starlight.png (780×1688 RGB exactly), preview-390/ (each theme at 390×844 with the shipped nest_empty, table_fruit, bench and rug_a/rug_b composed at the anchors in incoming/ART-PET-HOME-001/NOTES.md, plus each room alone, plus one contact sheet of all five next to room_bg.png), floor-check.png (each theme's playable floor area cropped with a 12×6 grid overlay), manifest.json (id, Thai name, file, size, SHA-256), validation.json, NOTES.md with the generation prompts and any retries, build_assets.py if you post-process.

ACCEPTANCE: (1) each plate exactly 780×1688 RGB; (2) back/floor line at y ≈ 844 on every plate; (3) the playable floor is empty and low-contrast and the props, pets and heroes read clearly in the 390 px previews; (4) the five themes are distinct at a glance and each reads as its name; (5) same style, outline weight and detail density as room_bg.png; (6) no characters, pets, floor furniture, rugs, nest, text, numbers or UI; (7) SHA-256 matches after fetching back.

NOT YOURS: WebP conversion, adding the themes to rules.home.backdrops, shop UI, prices, tests and in-game screenshots — Claude does these. Artwork selection and approval are the owner's decisions; technical checks are not approval. If a plate fails a check, deliver your best version and say which check it fails.

RETURN: incoming/ART-PET-HOME-005/
```
