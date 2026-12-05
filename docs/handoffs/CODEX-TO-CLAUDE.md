## 2026-12-05 — ปรับสกิลนักบุญ (คอริน) OD-66 ลงเกม (Claude · #454 + `claude/saint-rework-step2`)

- เจ้าของอนุมัติสเปก (“ไม่เอาละ ขอเอาตามข้อเสนอแรกของคุณแบบไม่แหวกละกัน”, “อนุมัติ”) และภาพ/คลิป 390px ทั้งสองขั้น (“อนุมัติทั้งหมด”)
- ขั้น 1 (v78, #454 merged): แบ่งแรงใจเลือกเพื่อน ตีศัตรูที่เล็งเพื่อนคนนั้น (`communionFoe`); กวาดคุ้มชีพกระจายให้ทุกคน; แบ่งบาดแผลจ่ายเลือดคอริน 15% ให้ 1.5 เท่า (`shareWound`), c2x/c2y/p3 ใหม่; ภาพแบ่งบาดแผลเป็นเส้นจากคอริน และผู้ใช้ไม่สะดุ้งเมื่อจ่ายเลือดตัวเอง (`unitReactions`, รวมวงเลือดของเคล)
- ขั้น 2 (v79): หมัดสัตย์ส่วนเกินเป็นโล่ ≤20%; แสงสุดท้ายให้ `lastlight` คนต่ำสุดหลังตีถึงเทิร์นถัดไปของคอริน ล้มเหลือ 1 HP (c4 สองคน, p4 15%) ใช้ก่อนเขตคุ้มครอง แสดงในสถานะ
- เซฟ: v78 รีเซ็ตผังนักบุญฟรีครั้งเดียว (`treeReset`), v79 เฉพาะผังที่ถือ c4/p4; ศึกค้างที่ใช้ท่านักบุญเริ่มใหม่จากเลือดตอนเข้า; เวอร์ชันศึก +1 สองครั้ง; เกมบนเซิร์ฟเวอร์ที่มีคำสั่งรูปเก่าเริ่มศึกใหม่ (`upgradeStoredGame`) แต่ผังบนเซิร์ฟเวอร์ไม่ถูกรีเซ็ต (ไม่มีเลขเวอร์ชัน; รีเซ็ตเองได้ฟรี)
- เทสต์: typecheck, lint, vitest 2595, build, `tests/saint-rework.test.ts`, browser `saint-rework`/`saint-dance-fx`/`unit-a7`; `npm run sim` ผ่านทั้งสองขั้น คอริน/แคมเปญไม่ยากขึ้น — [รายละเอียด](../validation/saint-rework/README_TH.md)
- ค้าง: คลิปที่เห็นแสงคุ้มช่วยไว้จริงยังไม่มี (ยืนยันในเทสต์); ตัวเลขเป็นร่าง; sim ยังไม่เลือกหมัดสัตย์/c4/p4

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

Older entries: [archive/2026-12-05](archive/2026-12-05/CODEX-TO-CLAUDE-moved.md).
