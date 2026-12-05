## 2026-12-05 — ป้าย “เป้าถัดไป” ในศึก (Claude · `claude/next-target-1205`)

- เจ้าของ “เห็นด้วย ทำตามที่แนะนำเลย” (ข้อเสนอ Codex #451): ป้ายส้มเหนือฮีโร่ที่ท่าศัตรูถัดไปเล็ง (ท่าหมู่ = “ทั้งทีม” ทุกคน) + กรอบส้มที่ช่องศัตรูในแถบเทิร์น จาก `state.intent` เดียวกับแผง `#intent`; ซ่อนระหว่างแสดงผล/ชาร์จ/ขัดจังหวะ ไม่แก้กฎ/เซฟ
- เทสต์: typecheck, lint, vitest, `tests/browser/next-target.spec.ts` + battle-hud/tower; [ภาพ 390px](../validation/next-target/README_TH.md)
- ต่อไป: เอฟเฟกต์ฝ่ายเรา (วงเทิร์น โล่แตก แบ่งแรงใจ) และจังหวะชั้น 10 ตาม [handoff](../validation/battle-art-direction/README_TH.md)

## 2026-12-05 — สเปกปรับสกิลนักบุญ (คอริน) OD-66 (Claude · `claude/saint-rework-spec-1205`)

- เจ้าของ: สกิลคอรินซ้ำกันหมด → เลือกข้อเสนอแรก (“ไม่เอาละ ขอเอาตามข้อเสนอแรกของคุณแบบไม่แหวกละกัน”) บันทึก OD-66 + [SAINT_REWORK_TH](../design/SAINT_REWORK_TH.md)
- เอกสารอย่างเดียว ยังไม่แก้โค้ด; ลงเกม 2 ขั้น (แบ่งแรงใจ/กวาด/แบ่งบาดแผล ก่อน แล้วหมัดสัตย์/แสงสุดท้าย) ด้วยโมเดล Opus + sim
- เจ้าของ “อนุมัติ” แสงสุดท้ายแบบกันตายสั้นถึงเทิร์นคอริน (ทางล้างดีบัฟตัดทิ้ง: ศัตรูไม่มีดีบัฟติดฮีโร่); ต่อไปลงเกม 2 ขั้นใน session ใหม่

## 2026-12-05 — ส่งต่อภาพหอคอยและเอฟเฟกต์ฝั่งเรา (Codex · `docs/battle-art-direction-handoff`)

- ส่งแพ็ก ART-WORLD-TOWER-001 ใน [PR #448](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/448) (เจ้าของเลือก R1 แล้ว นำเข้าเกมใน #450)
- เจ้าของเห็นด้วยกับเครื่องหมายที่บอกว่าใครคือเป้าของศัตรูตัวถัดไป ให้เริ่มจากศึกปกติและใช้ข้อมูลเจตนาเดิม
- [คู่มือส่งต่อและม็อกอัป 390 px](../validation/battle-art-direction/README_TH.md) รวมภาพชั้น 10 วงเทิร์น โล่รับแรง แบ่งแรงใจ และป้ายเป้าถัดไป
- ตรวจ SHA-256 หลังดึงแพ็กหอคอยกลับและถอดรหัสภาพในแพ็กครบแล้ว ตรวจ PNG ม็อกอัปด้วย Pillow หลักฐานการเล่นจริงและการเลือกภาพยังรอ Claude กับเจ้าของ

## 2026-12-05 — TOWER-3 ภาพหอคอยแห่งชะตา ART-WORLD-TOWER-001 R1 (Claude · `claude/tower-3-art-1205`)

- เจ้าของเลือก R1 (2026-12-05 “ตามที่แนะนำ อนุมัติ”) จาก PR #448 ของ Codex; package ผ่าน SHA-256 21/21 + Pillow decode
- นำเข้า: หอในค่าย `public/assets/lobby/tower_gate.webp` + ป้ายเปล่า `tower_sign.webp` (จุดยึด painting (1608, 405), 180×360 painting px, ชื่อ/ชั้นเป็น DOM), ฉากรบ `battle_tower.webp` (ชั้นทั่วไป/อีลิท) และ `battle_tower_top.webp` (ชั้นบอส) ผ่าน `data-scene` + LQIP, ไอคอนชั้น `public/assets/tower/*.webp` (96px lossless แสดง 40px); ไม่แก้กฎ/เซฟ
- เทสต์: typecheck, lint, vitest, `tests/browser/tower.spec.ts` 3 ข้อ; ภาพ 390px `docs/validation/tower/art/`
- เจ้าของ “ตามที่แนะนำ ทำเลย ย่อหอด้วย”: ปุ่มลัดโปร่งแสง `#lobby-tower` ใต้ปุ่มแชท (`tower_hud.webp` ย่อจาก R1) + ย่อหอในฉากเหลือ 140 painting px; ยอดหอยังเลยขึ้นไปหลังแถบด้านบนเล็กน้อย

## 2026-12-05 — แดชบอร์ด GM (Claude · `claude/sleepy-sagan-heuvad`)

- เจ้าของ: “วิเคราะห์และจัดทำ dashboard สำหรับให้ gm ตรวจสอบสถานะต่างๆ ในเกม … จำนวนผู้เล่น สถานะเซิฟ คอมเม้นต่างๆ ที่เสนอแนะจากผู้เล่น”
- ใหม่: `GET /v1/admin/overview` (`src/server/admin.ts`, เฉพาะผู้ดูแล, audit `overview_read`, ไม่มี migration) + หน้า `gm.html` (`src/gm/`) รวมสถานะเซิร์ฟเวอร์ ผู้เล่น กิจกรรม 14 วัน ข้อผิดพลาด ด่านที่แพ้บ่อย ข้อเสนอแนะ แชทที่ถูกรายงาน และ audit; วิเคราะห์/วิธีให้สิทธิ์/ข้อจำกัด: [GM_DASHBOARD_TH](../design/GM_DASHBOARD_TH.md)
- เทสต์: typecheck, lint, `npm test` ทั้งชุด, `tests/gm-dashboard.test.ts`, `tests/server-telemetry.test.ts` (overview), `tests/browser/gm-dashboard.spec.ts` (API จำลอง, ภาพ 390/1280 ใน `docs/validation/gm-dashboard/`)
- เปิด: ยังไม่ได้เปิดกับ API จริง; ขั้นต่อไปรอเจ้าของเลือก (สถานะข้อเสนอแนะ, DAU แบบนับคน, ออนไลน์ตอนนี้, แจ้งเตือนนอกเกม)

## 2026-12-04 — เส้นทางประจำตัว (กิ่ง p) ของตัวเดิม 10 ตัว OD-29 (Claude · `claude/trusting-meitner-68zw38`)

- เจ้าของ: “ทำการตรวจสอบตัวที่ยังไม่มีเส้นทางประจำตัว … คุยกันก่อน” แล้ว “อนุมัติทำตามที่คุณแนะนำ” (ร่างใหม่ทั้ง 10 ตัวพร้อมกัน, Seren p4/Mira p4 ตามที่แนะนำ)
- เพิ่ม p1–p4 ให้ guardian tracer weaver healer garran mira toma sefa brann lio (40 cap ใหม่ใน engine ที่คอมเมนต์ “OD-29”); สเปกและจุดที่ต่างจากร่างในแชต [PERSONAL_BRANCHES_TH](../design/PERSONAL_BRANCHES_TH.md); ไม่แก้เซฟ (v76) เพราะฟิลด์ใหม่ในสถานะศึกเป็น optional และเซฟ replay จากคำสั่ง
- เทสต์: typecheck, lint, vitest ทั้งชุด (+ `tests/personal-branches.test.ts` 39 เทสต์, อัปเดต tree-points/talents), tree sim — บิลด์ประจำตัวชนะ 10/10 ทุกตัว ผลของ p1–p3 อยู่ที่ −1.1 ถึง +2.3 จุด HP ([validation](../validation/personal-branches/README_TH.md))
- ค้าง: ภาพหน้าผังสกิล 390px และการลองเล่นจริงยังไม่ได้ทำ; ตัวเลขทั้งหมดเป็นร่าง

## 2026-12-04 — ประตู “ทางเข้า” บังทีมรอบกองไฟ (Claude · `claude/sleepy-sagan-heuvad`)

- เจ้าของส่งภาพ iPhone: ประตูเต็นท์บังหัวสมาชิกแถวกลาง (ทีม 5 คน, จอ standalone ที่พื้นค่ายสูงขึ้น)
- สาเหตุ: `#pet-den` อยู่ในชั้น `.lobby-npcs` (z 1) เหนือชั้นฉากที่มีทีม (z 0) แก้: ย้ายประตูไปก่อน `.lobby-scene-host` ใน `.lobby-world` และให้ฉาก `pointer-events: none` ประตูจึงอยู่หลังทีมและยังแตะเปิดห้องได้
- ตรวจ: typecheck, lint, Playwright pet-home/pets-camp-map/pet-home-visit/pet-feed/camp-poses/world/quest-board/camp-trip-panel/map-team-tabs ผ่าน; ภาพก่อน/หลัง 390/430 (ทีม 5 คน) ดูแล้ว; ยังไม่ได้ตรวจบน iPhone จริง

## 2026-12-04 — TOWER-2 หน้าจอหอคอยแห่งชะตา (Claude · `claude/tower-2-1204`)

- งานตาม OD-65 ([แผน](../design/TOWER_PLAN_TH.md)): ไม่แก้กฎ/เซฟ (v77 เดิม) — UI ล้วน: ป้ายทางเข้า DOM `#tower-gate` ในฉากค่าย (เปิดหลังผ่านแผนที่ 4; ระหว่างรอภาพ ART-WORLD-TOWER-001), หน้ารายการชั้น `ui/tower-panel.ts` (ชั้น 1–10 ผ่านแล้ว/ชั้นถัดไป/ล็อก, รางวัลครั้งแรก, เลือดติดตัวรายคน, เริ่มชั้น/เริ่มช่วงใหม่/สู้ต่อ + เหตุผลเมื่อเริ่มไม่ได้)
- การต่อสู้ใช้ฉากรบเดิม `kind: 'tower'` ผ่าน `towerStart`/`towerBattle`/`towerRestart` (บันทึกทุกเทิร์น, โหลดเซฟที่ค้างจะเปิดศึกต่ออัตโนมัติ); ไม่มี AUTO; ปุ่ม “ยอมแพ้” แตะ 2 ครั้ง = แพ้ (กลับต้นช่วง เลือดเต็ม)
- เทสต์: typecheck, lint, vitest, `tests/browser/tower.spec.ts` ใหม่ 2 ข้อ (390px: ทางเข้า→รายการ→เริ่ม→ยอมแพ้, ศึกค้างต่อหลังโหลด→ชนะชั้น 1→รายการ); ภาพ 390px ส่งเจ้าของใน PR
- เปิด: ภาพป้าย/ประตูหอ (TOWER-3), ชั้น 11–30 (TOWER-4), หออาชีพ (TOWER-5); เจ้าของยังไม่ได้ดูตัวเลขร่างชั้น 1–10 บนหน้าจอจริง

## 2026-12-04 — TOWER-1 หอคอยแห่งชะตา: กฎ + ชั้น 1–10 + sim (Claude · `claude/tower-1-1204`)

- งานตาม OD-65 ([แผน](../design/TOWER_PLAN_TH.md)): กฎ `core/world/tower.ts`, เนื้อหา `content/world/tower.ts` (ศัตรูแผนที่ 1–5 ตายตัว ชั้น 5 อีลิท ชั้น 10 บอสผู้คุมรอยแยก), เปิดเมื่อผ่านแผนที่ 4 (`unlocks.tower`)
- เลือดติดตัวทีละ 5 ชั้น เปลี่ยนตัวระหว่างชั้น ไม่มีความเหนื่อย/ยา/ออโต้, ระหว่างสู้ค่ายล็อก (`inTower`), แพ้/ยอมแพ้กลับต้นช่วง, รางวัลครั้งแรกเท่านั้น ledger `tower:main:<ชั้น>` (kind `tower`)
- เซฟ v77 (`Profile.tower`, replay การต่อสู้ค้างตอนโหลด); คำสั่ง `towerStart`/`towerBattle`/`towerRestart`; ปรับเทสต์ที่ตรึง v76 เป็น v77
- เทสต์: typecheck, lint, vitest ทั้งชุด, `tests/tower.test.ts` ใหม่ 10 ข้อ, `tests/tower-sim.test.ts` (เพิ่มใน `npm run sim`) — ผล: โค้ชผ่านชั้น 10 7/8 ที่ Lv13, 8/8 ที่ Lv16 ([validation](../validation/tower/README_TH.md))
- ตัวเลขทั้งหมดเป็นร่าง; ไม่มีหน้าจอ (TOWER-2 ถัดไป)

## 2026-12-04 — ออกแบบหอคอยแห่งชะตา OD-65 (Claude · `claude/tower-design-1204`)

- เจ้าของ: “ขึ้น Session ใหม่ ระบบหอคอย ยังไม่ต้องแก้เกมคุยกันก่อน” แล้วตอบข้อเสนอ T1–T10 ว่า “ตามที่คุณแนะนำทั้งหมด”
- บันทึก OD-65 ใน `docs/design/OWNER_DECISIONS_TH.md` + แผน [TOWER_PLAN_TH](../design/TOWER_PLAN_TH.md) (ปลดล็อกผ่านแผนที่ 4/6/8, ศัตรูตายตัว, ไม่รีเซ็ต, ไม่มีความเหนื่อย/ยา/ออโต้, ledger `tower:main:<ชั้น>`, ลำดับ TOWER-1…5)
- เอกสารอย่างเดียว ไม่แก้โค้ด/เซฟ; ตรวจ `git diff --check`; ย้ายบันทึกเก่าไป `archive/2026-12-04/`
- ถัดไป: TOWER-1 กฎ+เนื้อหาชั้น 1–10+sim (Opus)

## 2026-12-04 — โรงตีเหล็ก: ทำหลายขั้น/หลายชิ้นในครั้งเดียว + ตัดโควตาแลกแร่ (Claude · `claude/forge-batch-1204`)

- เจ้าของ: ข้อเสนอ UX ข้อ 1–3 “ทำข้อ 1-3 ได้เลย” (ไอเดียห้องโรงตีเหล็ก #440 เจ้าของยกเลิก)
- ตีบวก/เพิ่มเลเวลเลือกเป้าหมาย (ทีละขั้น/5/สูงสุดที่จ่ายไหว) ส่งคำสั่งเดียว; รีไซเคิลติ๊กหลายชิ้น; แลกแร่ไม่มีโควตา จำนวนอิสระ กดครั้งเดียว — แก้กฎ: ลบ `smeltCap`, `smeltLeft`→`smeltMax`; เซฟ v76 เดิม
- เทสต์: typecheck/lint/vitest + `tests/forge-batch.test.ts` ใหม่, Playwright `forge-batch.spec.ts` ใหม่ + spec โรงตีเหล็กเดิม (ปรับ smelt/tab order); sim ผลชนะไม่เปลี่ยน — [validation](../validation/forge-batch/README_TH.md)
- ข้อ 4 (“ทำข้อ 4 ต่อได้เลย”): `ForgeWorkbench.resume()` เปิดร้านซ้ำกลับงาน/ชิ้นล่าสุด; จากหน้าตัวละครข้ามหน้าเลือกงานอยู่แล้ว; แก้ world.spec smelt ให้ตรงกฎใหม่

## 2026-12-04 — นำเข้าภาพ ART-PET-HOME-003 เฟอร์นิเจอร์ 10 ชิ้น + ไอคอน (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “Codex ส่งภาพ 003 มาแล้ว นำเข้าเกมเลย” แฮชครบ 31 ไฟล์ตรง validation.json ขนาด/RGBA ตาม brief แปลงเป็น WebP lossless
- เพิ่ม id ใน `FURNITURE_IDS` + `rules.home.furniture` (ชื่อไทย/footprint ตาม brief ราคา 60–240 ทอง limit 1–4 เป็นร่าง) id ใหม่ต่อท้าย เซฟ v75/76 เดิมใช้ได้; ภาพที่ `HOME_FURNITURE_003`, ไอคอน `HOME_ICONS` แทน emoji/ไอคอนเดิมของปุ่ม HUD 5 ปุ่มและปุ่มนั่ง
- ทดสอบ: typecheck, lint, vitest (+ เทสต์ครอบ id/แฮชภาพ), Playwright pet-home ([ห้องไม้](../validation/pets/pet-home/furniture-003-warm-390.png), [ถ้ำผลึก](../validation/pets/pet-home/furniture-003-crystal-390.png), [ร้าน](../validation/pets/pet-home/furniture-003-shop-390.png))
- เจ้าของ 2026-12-04: “ภาพผ่านหมด ราคาตามนั้น” (ภาพและราคาร่างอนุมัติ); `maxPlaced` ยัง 16

## 2026-12-04 — นำเข้าภาพ ART-PET-HOME-004/005/006 (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “Codex ส่งภาพมาแล้ว นำเข้าเกมเลย” ตรวจ SHA-256 ครบ 55 ไฟล์ตรง validation.json, decode ผ่าน แปลงเป็น WebP lossless (ตรวจพิกเซลตรงต้นฉบับ)
- 004+005: ฉากหลังเต็นท์พักเป็นภาพวาดจริง 9 ฉาก (`room_<id>.webp` ~1 MB โหลดเฉพาะฉากที่ใช้ + swatch 128px ในรายการ) แทน CSS filter; เพิ่ม 5 ธีม tent/crystal/treehouse/moonlake/starlight ราคา 200 ทอง (ร่าง) id ใหม่เพิ่มต่อท้าย เซฟ v76 เดิมใช้ได้ ไม่ต้อง bump; `tone` ถูกลบจาก type, ภาพอยู่ที่ `HOME_BACKDROP_ART`
- 006: ประตูค่ายเป็นภาพ R1 (`public/assets/lobby/tent_door.webp`) + แผ่นป้ายเปล่ากับข้อความ DOM “ทางเข้า” แทน SVG; R2 อยู่ใน `incoming/ART-PET-HOME-006/R2` ถ้าเจ้าของเลือก R2 แค่แปลงไฟล์นั้นแทน
- ทดสอบ: typecheck, lint, vitest ทั้งชุดผ่าน (+ เทสต์ hash ภาพฉากหลัง), Playwright pet-home/pets-camp-map/pet-home-visit 10/10 ([ภาพรวม](../validation/pets/pet-home/backdrops-004-005-sheet.png), [ประตู](../validation/pets/pet-door/camp-door-390.png))
- เจ้าของ 2026-12-04: “ใช้ R1 ฉากหลังผ่านหมด” — ประตู R1, ฉากหลังทั้งหมดอนุมัติ

## 2026-12-03 — เต็นท์พัก: เอร่าเดิน/นั่งแล้วตัวโตขึ้น (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “เดินแล้วตัวโตขึ้น นั่งแล้วตัวโตขึ้น” (ภาพเอร่า) สาเหตุ: seed ของเอร่าใน ART-PET-HOME-002 set A เป็นภาพที่ใหญ่กว่า cell ในเกม (สูง 512 กับ 457 px) แต่ `scripts/pack-pet-home-heroes.py` วางท่าเดิน/นั่ง/เชียร์ตาม seed ตรงๆ จึงโตขึ้น ~12% ตัวอื่น seed ตรงกับเกม
- แก้: สคริปต์แปลงพิกัด seed → ตัวยืนในเกม (ความสูงและเส้นเท้าเดียวกัน) และ assert ท่าเดินสูงไม่เกิน ±10% ของตัวยืน; รันใหม่ทั้ง 4 ชุด ภาพ webp ไม่เปลี่ยน เปลี่ยนเฉพาะ box/cheer ของ weaver ใน `pet-home-heroes.json`
- ทดสอบ: vitest pet-home, Playwright pet-home + clips ผ่าน; วัดความสูงในเบราว์เซอร์ ยืน/เดิน/นั่ง/เชียร์ เท่ากันแล้ว ([ภาพ](../validation/pets/pet-home/eira-size-fix-390.png)) ยังไม่ได้ดูบน iPhone จริง

## 2026-12-03 — ประตูเต็นท์ + เปลี่ยนชื่อเป็น “เต็นท์พัก” (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: ย้ายทางเข้าบ้านสัตว์เลี้ยงไปที่ประตูเต็นท์ (ตรงธงเต็นท์กลาง) เป็นกรอบประตูสวยๆ มีป้าย ไม่ใช่เบาะฟัก; ต่อมา “มันจะไม่ใช่ห้องสัตว์เลี้ยงแล้ว แต่จะเป็นห้องภายในเต็นท์ ป้ายก็อาจจะเป็นแค่คำว่าทางเข้า” และเลือกชื่อที่ Claude แนะนำ “เต็นท์พัก” (“ตามนั้น”)
- `#pet-den` เป็นประตูโค้ง SVG ในโค้ด (ไม่มีไฟล์ภาพใหม่) อยู่ใน world ที่ pan ได้; `place()` ใน lobby-ui วางที่จุด (1074, 612) ของภาพ 2400×1000 ด้วย scale เดียวกับ backdrop; ป้าย “ทางเข้า” + badge ไข่; สัตว์ที่เลือกนั่งหน้าประตู
- ข้อความ UI “บ้านสัตว์เลี้ยง/รังสัตว์เลี้ยง/บ้านของ/เยี่ยมบ้าน…” → “เต็นท์พัก/เต็นท์ของ/เยี่ยมเต็นท์…” (pet-home, game-shell, friends-panel, lobby-ui) id/โค้ด/เซฟไม่เปลี่ยน
- เจ้าของ: ฉากหลังด้านใน “ไม่ติดว่าต้องเป็นเต้น เป็นอะไรก็ได้ หลายๆ ธีม” → brief ART-PET-HOME-005 ธีมใหม่ 5 ธีม [CODEX-TENT-ROOM-TH](CODEX-TENT-ROOM-TH.md); 004 (สามอารมณ์) ส่งได้ตามเดิม (เขียน prompt แล้ว ยังไม่ส่ง Codex)
- ทดสอบ: typecheck, lint, vitest 2521 ผ่าน, Playwright pet camp/home/visit/feed/live 11 ผ่าน; ภาพ [pet-door](../validation/pets/pet-door/) เจ้าของยังไม่ได้ดูบนเครื่องจริง

## 2026-12-03 — PET-HOME H5 ห้องสดเรียลไทม์ (Claude · `claude/pet-home-h5`)

- เจ้าของสั่ง “เปิด session ใหม่ ทำ H5 ต่อ” (OD-64: เพื่อนสองฝ่าย แขก ≤4 + เจ้าของ) รายละเอียด [แผน §H5](../design/PET_HOME_PLAN_TH.md)
- เซิร์ฟเวอร์: `GET /v1/home/room` (WebSocket, token เป็น subprotocol) ตรวจสวิตช์ `PET_HOME` เพื่อน บล็อก บ้านเปิด Origin อัตราเข้า แล้วส่ง `JoinInfo` ให้ DO `HomeRoom` ใหม่ (hibernation, migration v5, binding `HOME_ROOM`, dev เปิด `PET_HOME=on`); ปฏิเสธเป็น socket ที่บอกเหตุผล
- ห้อง (`server/home-room.ts`) ตรวจพื้น เฟอร์นิเจอร์ ความเร็ว อัตราข้อความ; หลุด = away 8 วิ (alarm) ต่อกลับ id เดิม; หน้าที่สองแทนหน้าแรก; สัตว์เดินตาม `PetRoute` จาก seed ห้อง (`core/world/home-live.ts`)
- เครื่อง: `ui/home-live-link.ts` + `PetHome` (ป้ายห้องสด ชื่อแฝง ไหลตำแหน่ง แก้ตำแหน่งจากห้อง refresh เมื่อเจ้าของแต่งห้อง); ออฟไลน์ไม่เปลี่ยน ไม่แตะเซฟ (v75)
- เทสต์: Vitest 2,521 ผ่าน (ใหม่ `tests/home-live.test.ts` 9 เคส: pure + Worker/ห้องผ่าน fake socket ใน `server-fakes.ts`), Playwright `pet-home-live.spec.ts` สองบัญชีเห็นกันเดิน/สัตว์ตรงกัน + spec บ้านเดิมผ่าน, typecheck/lint/build, `wrangler deploy --dry-run` เห็น `HomeRoom`
- ยังไม่ได้ลองบน Cloudflare จริงสองเครื่อง; ตัวเลข `LIVE` เป็นร่าง [ภาพ 390 px](../validation/pets/pet-home/README_TH.md)

## 2026-12-03 — บ้านสัตว์เลี้ยง: เปลี่ยนฉากหลังห้อง (save v76) (Claude)

- Branch `claude/pet-home-backdrop`: เจ้าของสั่ง “เพิ่มให้สามารถเปลี่ยนฉากหลังได้” → `home.backdrop` (v76, optional), คำสั่ง `homeBackdrop`, `setHomeBackdrop`, 4 ฉากใน `rules.home.backdrops` (เจ้าของสั่งต้องซื้อ: 200 ทอง draft ครั้งเดียว, ledger `home:buy`, คำสั่ง `buyBackdrop`), แผงแต่งห้องมีปุ่มเลือก; ฉากอื่นเป็นโทนสี CSS บนภาพห้องเดียวจนกว่าจะมีภาพจริง (brief ART-PET-HOME-004 ส่งแล้ว: คิว §37).
- เทสต์: typecheck, lint, vitest ทั้งหมด (2514 ผ่าน; อัปค่า SAVE_VERSION 75→76 ในเทสต์เดิม), Playwright pet-home + pet-home-visit. ไม่แตะกฎการต่อสู้/ตัวเลข. [README](../validation/pets/pet-home/README_TH.md)

## 2026-12-03 — ART-PET-HOME-002 ชุด B–D intake + brief ART-PET-HOME-003 (Claude)

- Branch `claude/pet-home-art-003` (PR #430; เจ้าของอนุมัติคลิป 11 ตัว “อนุมัติทั้ง 11 ตัว merge ได้เลย”). ตรวจ Codex PR #426/#427/#428: แฮชทุกไฟล์ตรง, alpha/ขนาด/ฝ่าเท้าแถว 752 ผ่าน; Toma และ Sefa ติดธง anatomy-audit (candidate) แจ้งเจ้าของให้ดูเป็นพิเศษ.
- แพ็ก 11 ตัวด้วย `pack-pet-home-heroes.py` → `src/ui/pet-home-heroes.json` + `public/assets/pets/home/hero_*.webp` (0.40–0.66 MB/ตัว); เทสต์ `pet-home` รับครบ 15 ตัวและฝ่าเท้า cheer 496–512; คลิป 390 px 11 ไฟล์ (`PET_HOME_CLIPS=1 PET_HOME_HEROES=… playwright test pet-home-clips`).
- brief ART-PET-HOME-003 (10 ชิ้น, ไอคอนร้าน + HUD 5) เพิ่มใน CODEX-ART-QUEUE §36 และแผน PET_HOME_PLAN; ไม่เปลี่ยนเซฟ/กฎ/ตัวเลข.
- เปิด: ปิด #426–#428 (ซ้ำ); ส่ง prompt §36 ให้ Codex. รายละเอียด [README](../validation/pets/pet-home/README_TH.md).

## 2026-12-03 — PET-HOME H4 เยี่ยมบ้านเพื่อน + สมุดเยี่ยม (Claude · `claude/pet-home-h4`)

- เจ้าของสั่ง “ทำ H4 ต่อ” (OD-64: เพื่อนสองฝ่ายเท่านั้น) รายละเอียด [แผน §H4](../design/PET_HOME_PLAN_TH.md)
- เซิร์ฟเวอร์: มุมมองบ้านสำหรับแขก (`core/world/home-visit.ts`, DO `/home` ไม่ผูก session → เปิดได้ตอนเจ้าของออฟไลน์) Worker `/v1/home/*` ตรวจ `mutualFriend` บ้านที่ยังไม่ปลดล็อกสัตว์ = `home_closed`; D1 migration **0008** `home_guestbook` + purge; ตัวกรองข้อความเดียวกับแชท
- เครื่อง: ปุ่ม 🏠 ในแท็บเพื่อน → บ้านเพื่อนแบบอ่านอย่างเดียว เดินด้วยฮีโร่ของเรา 📖 สมุดเยี่ยม (แขกเขียน เจ้าของลบ)
- เทสต์: Vitest 2,512 (ใหม่ `tests/home-visit.test.ts` ผ่าน Worker+SQLite: สิทธิ์ บล็อก ตัวกรอง เพดานรายวัน ลบ purge) typecheck/lint/build ผ่าน; Chromium `pet-home-visit` (สองบัญชี), `pet-home`, `friends-od56`, `pets-camp-map`, `pet-feed` ผ่าน; [ภาพ](../validation/pets/pet-home/README_TH.md)
- deploy จะ apply migration 0008 ผ่าน workflow เดิม; H5 (ห้องสด Durable Object) ยังไม่เริ่ม

## 2026-12-03 — PET-HOME H3 ร้านของแต่งบ้าน + ผังห้อง, save v75 (Claude · `claude/pet-home-h3`)

- เจ้าของสั่ง “ทำระบบ H3 ต่อ” ตาม OD-64 (ของแต่งซื้อด้วยทอง ไม่มีโบนัส; ผู้เล่นเลือกฮีโร่ในบ้าน) รายละเอียด [แผน §H3](../design/PET_HOME_PLAN_TH.md)
- กฎ `core/world/home.ts` + คำสั่ง 6 แบบในชั้นคำสั่งค่าย (เซิร์ฟเวอร์รันโค้ดเดียวกัน กันคำขอซ้ำด้วย requestId) ledger `home:buy:<serial>`; เซฟ v75 `profile.home` (ไม่มี = ห้องเริ่มต้น; v74 โหลดได้) ตรวจผังทีละชิ้น; ฮีโร่/สัตว์ที่พักย้ายจากค่าในเครื่องเข้าเซฟ
- UI แผงแต่งห้อง (ร้าน/ของในห้อง/วางจากคลัง) โหมดวางบนกริด 12×6 บอกเหตุผลก่อนส่งคำสั่ง; ตัวละคร/สัตว์เดินชนของตามผังจริง
- เทสต์: Vitest 2,509 (ใหม่ `tests/home.test.ts`, `game-command` ครอบคลุมคำสั่งใหม่; ทดสอบที่ตรึงเลขเวอร์ชันเปลี่ยน 74→75) typecheck/lint/build ผ่าน; Chromium `pet-home` 4, `pets-camp-map` 4, `pet-feed`, `camp-level`, `formation` ผ่าน; [ภาพ](../validation/pets/pet-home/README_TH.md)
- ตัวเลขราคาเป็นร่าง; ยังไม่มีภาพเฟอร์นิเจอร์เพิ่ม (ART-PET-HOME-003 ยังไม่สั่ง) H4/H5 (เยี่ยม/ห้องสด) ยังไม่เริ่ม

## 2026-12-03 — PET-HOME H2: ห้องจาก ART-PET-HOME-001 (Claude · `claude/pet-home-art` ต่อจาก #420, รวม Codex #421)

- Claude ตรวจ #421: SHA-256 16 ไฟล์ตรง, PNG เปิดได้, พร็อพ alpha จริง มุมใส ฐานแตะขอบล่าง ไม่มีขอบม่วงแดง; ข้อสังเกตลายไข่บน `nest_egg` แบน เจ้าของตอบ “รับทั้งชุด แล้วนำเข้าเกมแทนห้องที่วาดด้วย CSS เลย”
- แปลง 7 PNG เป็น WebP lossless (ตรวจตรงพิกเซล) `public/assets/pets/home/` (`HOME_ART` ใน `src/ui/pet-art.ts`) วางตามจุดยึดใน NOTES ของแพ็กเกจ ฉากยืดเต็มกรอบเพื่อให้พิกัด % ของพื้น/กรอบชนตรงภาพ; ลบห้อง CSS; แถบบนเพิ่มพื้นเข้มให้อ่านชื่อได้
- เทสต์: typecheck/lint/build, Vitest 2,495, Chromium `pet-home` 3 ผ่าน; [ภาพ 390 px](../validation/pets/pet-home/README_TH.md) (ยังไม่ใช่การอนุมัติภาพในเกมของเจ้าของ)
- ART-PET-HOME-002 ชุด A (Codex #423, SHA-256 57 ไฟล์ตรง) เจ้าของ “รับทั้ง 4 ตัว แล้วนำเข้าเกมเลย”: `scripts/pack-pet-home-heroes.py` แพ็ก atlas ต่อฮีโร่ + ท่าดีใจจากท่าชนะเดิมที่ปรับสเกลให้ตรงท่ายืน; แก้ปุ่มสัตว์ไม่ให้รับพื้น hover/active ของปุ่มทั่วไป; [คลิป 390 px](../validation/pets/pet-home/README_TH.md) เจ้าของ “อนุมัติทั้ง 4 ตัว merge ได้เลย” แล้วขอ prompt ชุด B–D (เขียนใน CODEX-PET-HOME-TH.md); Vitest 2,496 ผ่าน

## 2026-12-03 — PET-HOME H1 บ้านสัตว์เลี้ยง (Claude · `claude/pet-home-h1`)

- เจ้าของสั่ง “ตามที่แนะนำ เปิดงานบ้านสัตว์เลี้ยง” ([ข้อเสนอ](../design/PET_HOME_PROPOSAL_TH.md)) เขียน[แผน H1–H5](../design/PET_HOME_PLAN_TH.md) (ทำบนเครื่อง vs Worker/D1/Durable Object, เซฟ v75 สำหรับร้าน/ผังห้อง, คำถามเจ้าของ 3 ข้อ) และ [brief Codex ART-PET-HOME-001/002](CODEX-PET-HOME-TH.md) (เขียน prompt แล้ว ยังไม่ส่ง)
- H1: รังในค่ายเปิดบ้าน (`src/ui/pet-home.ts`, กฎห้องบริสุทธิ์ `src/core/world/pet-home.ts`) แตะพื้นเดิน/ลูกศร นั่ง ดีใจ สัตว์ที่ฟักแล้วเดิน วิ่ง พัก อิโมจิอารมณ์ HUD ฟักไข่/ให้อาหาร/สถานะ (หน้าจัดการเดิม)/ปล่อยเล่น/แต่งห้อง (แจ้งว่ามาระยะถัดไป) ปุ่มคำสั่งยังเป็น `data-lobby` เดิม ไม่เปลี่ยนเซฟ v74 กฎ หรือตัวเลข ห้องวาดด้วย CSS รอภาพ
- เทสต์: typecheck/lint/build ผ่าน, Vitest 2,494 ผ่าน, Chromium `pet-home` (3) `pets-camp-map` (4) `pet-feed` (1) ผ่าน; เทสต์เดิมเปลี่ยนเป็นรัง → บ้าน → แผงสถานะ [ภาพ 390 px](../validation/pets/pet-home/README_TH.md)
- เจ้าของตอบคำถาม (OD-64): “1. ให้ผู้เล่นเลือกฮีโร่เอง อีก 2 ข้อตามที่คุณแนะนำ / ขอ prompt ส่ง codex” → เพิ่มปุ่มเลือกฮีโร่ในบ้าน (ค่าของเครื่องจนถึงเซฟ v75) และ prompt copy-ready ART-PET-HOME-001 + 002 ชุด A (เดิน/นั่ง; ดีใจใช้ท่าชนะเดิม) ยังไม่ได้ส่ง Codex
- เจ้าของยังไม่ได้ดูภาพ — ภาพไม่ใช่การอนุมัติ
- ย้ายบันทึกเก่าไป [archive/2026-12-03](archive/2026-12-03/CODEX-TO-CLAUDE-moved.md)

## 2026-12-03 — LIFE-002 R7 ท่าชนะ 3 ตัว + บรีฟ R8 (Claude · `claude/optimistic-fermi-a9k6xt`)

- Codex ส่ง R7 (#384 `c0e0980`) ตามบรีฟ “ชุด 2 R7” (ของถือตัดจาก seed, สเกลจากหัว, พื้น magenta) Claude ตรวจ SHA-256 116 ไฟล์ แพ็กด้วย `build_victory.py --life002-r7` ทำคลิป 390 px ครบ 7 ตัว
- เจ้าของ “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้”: การ์แรน แบรนน์ เซฟา เข้าเกม (atlas `<sheet>_victory`) มิรา โทมา โคริน เซริส → บรีฟ “ชุด 2 R8” (ท่าต้องต่างจากท่ายืน ≥15% ความสูงตัว, ไม่กระโดดจากเฟรมแรก, โครินเห็นหน้า)
- W1e ท่ายืน 7 ตัว merge แล้ว (#418) เทสต์ที่คาดเฟรม 0 ยอมรับท่ายืนแล้วใน unit-a4…a9/wba/wbb
- เทสต์: Vitest unit-victory/presentation coverage/encounter budget, typecheck, lint ผ่าน; [README](../validation/hero-life-2026-11-27/life002-r7/README_TH.md)
- R8 (#384 `3d6e6e2`): มิรา โทมา โคริน เซริส แพ็กด้วย `build_victory.py --life002-r8` คลิป 390 px เจ้าของ “อนุมัติทั้ง 4 ตัว เอาเข้าเกม” ([README](../validation/hero-life-2026-11-27/life002-r8/README_TH.md)) ทุกตัวที่ใช้งานมีท่ายืนและท่าชนะแบบวาดครบแล้ว

## 2026-12-03 — LIFE-001 W1c ท่ายืนไลรา ไอรา เซเรน (Claude · `claude/optimistic-fermi-a9k6xt`)

- เจ้าของสั่ง “ทำท่ายืนของสามตัวต่อเลย” ดัดภาพแบบเอกิส W1b แต่ดัดจากเฟรม 0 ในเกม (seed ย่อมาไม่ตรงเฟรม 0) ด้วย `build_idle_w1c.py` + mask ใน `w1c-trio-idle/tools/warp_idle_trio.py` 8 เฟรม × 400 ms
- เฟรม 1–7 อยู่ใน atlas เสริม `<sheet>_idle` (`idle-atlases.json`) โหลดเบื้องหลังแบบท่าชนะ เพราะ atlas หลักเกินงบดาวน์โหลด ระหว่างรอใช้ลมหายใจโค้ด (`drawnIdle` ใน registry, `unitFrameView` สลับ texture)
- เทสต์: Vitest 2,488, Chromium hero-life/unit-a1…a10/unit-loading/เอฟเฟกต์ 17 ไฟล์ผ่าน เทสต์เดิมที่คาดเฟรม 0 ยอมรับเฟรมท่ายืนแล้ว
- เจ้าของ “อนุมัติ” 2026-12-03 หลังดู [คลิป 390 px](../validation/hero-life-2026-11-27/w1c-trio-idle/README_TH.md)
- W1d (เจ้าของ “ท่ายืนแบบดัดภาพของตัวอื่น”): ลีโอ เคล วินน์ แอสทริด ด้วยเครื่องมือเดียวกัน (`w1d-idle/tools/warp_idle_w1d.py`, `build_idle_w1c.py --w1d`) เจ้าของ “อนุมัติ” หลังดู [คลิป](../validation/hero-life-2026-11-27/w1d-idle/README_TH.md)
- W1e (เจ้าของ “ทำท่ายืนอีก 7 ตัวที่เหลือต่อเลย”): มิรา การ์แรน แบรนน์ เซฟา โทมา โคริน (`metta`) เซริส (`lalin`) ด้วย `w1e-idle/tools/warp_idle_w1e.py` + `build_idle_w1c.py --w1e` เจ้าของตอบ “ไม่ดูคลิป อนุมัติเลย” จึงไม่ได้อัดคลิป ([README](../validation/hero-life-2026-11-27/w1e-idle/README_TH.md))
