## 2026-12-02 — ป้ายจ้างรายวัน (Codex · `fix/daily-hiring-board`)

- [PR #409](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/409) เข้า `feature/fateweave-initial-prototype` หลัง quality และ browser ผ่าน
- เจ้าของอนุมัตินำเข้าเกม ค่าจ้าง 40 ทอง สุ่ม 15 และ 30 ทอง วันละ 2 ครั้ง ป้ายเปลี่ยนฟรีเวลา 06:00 น. การกลับค่ายคงรายชื่อ ช่องที่จ้างแล้ว และจำนวนครั้งที่สุ่ม
- เซฟ v74 เก็บวันของป้าย เซฟเดิมรักษารายชื่อเดิมถึงวันใหม่ และ replay ประวัติก่อนเปิดระบบยังใช้ค่าจ้างเดิม
- เกมซิงก์วันก่อนแสดงหน้าแรกในโหมดออฟไลน์และขณะอยู่ค่าย เซิร์ฟเวอร์ใช้เวลา 06:00 น. กรุงเทพฯ และปฏิเสธคำสั่งจากป้ายที่หมดอายุ
- Typecheck, lint, build, เทสต์เซฟ/กฎ/เซิร์ฟเวอร์ 110 เคส และ Chromium 4 เคสผ่าน รวมเปิดเซฟซ้ำและข้ามเวลารีเซ็ตขณะเปิดป้ายจ้าง

## 2026-11-30 — คืนภาพคทาของไอราให้ครบ (Codex)

- [PR #407](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/407), branch `fix/eira-staff-framing`. กู้ส่วนคทาจากภาพเดิมก่อนตัดขอบ จัดภาพเต็มตัวให้อยู่ในช่อง และแทนเฟรมยืน/กลับท่ายืน A1 ทั้งห้าเฟรม
- ตรวจภาพค่าย ภาพหน้า และเฟรมชนะที่ใช้แผ่นภาพแยก เทียบพิกเซลยืนยันเซลล์ตัวละครอื่นทั้งห้าช่องและเฟรมต่อสู้อีก 17 เฟรมตรงกับเดิม
- Chromium ที่ 390px ผ่านทุกแท็บไอร่าในแผนที่และค่าย และต่อสู้ 26 เคส ชุดเทสต์รวมผ่าน 2,475 เคส
- ทำให้เทสต์ชุบชีวิตรอปุ่มพร้อมก่อนหยุดนาฬิกาจำลอง และให้เทสต์โหลดแผนที่ปล่อยไฟล์หลังตรวจการแตะ

## 2026-11-30 — แก้ HUD จอมือถือและอาการติดเกาะกลางน้ำ (Codex)

- Branch `fix/mobile-exploration-viewport`. ย้ายสถานะน้ำไปบรรทัดของตัวเองและจำกัดความกว้างของ HUD ให้อยู่ในกรอบเกม
- เพิ่มปุ่ม «รอน้ำลง» เมื่อทางออกถูกน้ำขึ้นปิดทั้งหมด ใช้คำสั่งรอน้ำเดิมและเดินต่อจากเซฟเดิมได้
- เทสต์ด่านทะเลสาบ 16 เคสผ่าน และเทสต์ Chromium เซฟติดเกาะกับ HUD ที่ 320, 390 และ 480 พิกเซลผ่าน

## 2026-11-29 — PET-7 ขั้นพิเศษสัตว์เลี้ยง Lv5/Lv10 (Codex)

- Squash merge PR #404 จาก `codex/pet-7` เข้า `feature/fateweave-initial-prototype` ที่ `09cc49da`. [PR #404](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/404)
- เจ้าของอนุมัติให้หมาจิ้งจอกเพิ่มดาเมจ 2 เมื่อเป้าเหลือ HP ≤30% ที่ Lv5 และงับต่อหนึ่งครั้งหลังโค่นเป้าที่ Lv10. นกฮูกคงท่าเร่งคูลดาวน์.
- ครบขั้นของสัตว์หกตัว. Lv10 การ์กอยล์ยืดอายุโล่ใบที่สองอีกหนึ่งรอบ. เพิ่ม encounter version เมื่อมีสัตว์ รวมบอสโลก.
- เซฟ v73 ให้ศึกค้างจาก v72 ที่พาสัตว์ Lv5 ขึ้นไปเริ่มใหม่จากจุดเข้าศึก เพื่อให้ replay ใช้กฎชุดเดียวกัน.
- Typecheck, lint, build, preview/replay และ Chromium เฉพาะส่วนผ่าน. CI ผ่าน quality, validate และ browser ทั้ง 4 shard.
- `npm run sim` ผ่าน 15 ไฟล์ 40 เทสต์. จำลอง 1,170 ศึก และหมาจิ้งจอก Lv10 เพิ่มอัตราชนะ casual 0.6 จุดเปอร์เซ็นต์เทียบกับทีมไม่มีสัตว์. [PET7_SIM](../validation/pets/PET7_SIM.md)

## 2026-11-29 — เจ้าของอนุมัติคลิป PET-5 และยืนยันเรื่องนกฮูก (Codex)

- เจ้าของ “อนุมัติ [คลิป PET-5](../validation/pets/pet5/README_TH.md)” และ “นกฮูกจะเก็บท่าเร่งคูลดาวน์ไว้”
- PET-7 รอคำสั่งเริ่มจากเจ้าของและการพิจารณาท่าหมาจิ้งจอกแทน Mark

## 2026-11-29 — ปิด PET-6 และเตรียม PET-7 (Codex)

- Squash merge [#403](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/403) จาก `claude/pet-6-levelling` เข้า `feature/fateweave-initial-prototype` ที่ `de53d3ed`
- CI ของ `cbaed142` ผ่านครบ: quality, validate และ browser shard 1–4
- PET-6 เพิ่มการให้อาหารด้วยทองหรือเศษไข่เหลือ เพดานเลเวลตามค่าย เศษไข่จากอีลิท และสัตว์ในศึกบอสโลก
- แก้เทสต์เพลงใน world.spec.ts ให้รอหน้าศึกบอสเปิดก่อนตรวจเพลง และเพิ่มเวลาเฉพาะเทสต์ปริศนาที่โหลดเซฟซ้ำ (Chromium production build ผ่านทั้งคู่)
- รอคำตอบเจ้าของเรื่องท่าเร่งคูลดาวน์ของนกฮูกและการอนุมัติ [คลิป PET-5](../validation/pets/pet5/README_TH.md)
- รอเจ้าของสั่งเริ่ม PET-7 แล้วเสนอท่าหมาจิ้งจอกแทนขั้นที่ใช้ Mark ให้เจ้าของพิจารณา ตาม [handoff](PET6_TO_CODEX_TH.md)

## 2026-11-28 — PET-6 เลเวลสัตว์: อาหารซื้อด้วยทอง, เพดาน, เศษไข่อีลิท, สัตว์ในบอสโลก (Claude · `claude/pet-6-levelling`)

- `core/world/pets.ts`: `feedPet` (คำสั่งค่าย `feedPet { pet, bags, food }`; 15 ทอง/ถุง, Lv n→n+1 = n ถุง, เศษไข่ที่เกินจากไข่ที่ยังต้องฟัก = อาหารฟรี), `petLevelCap` = Lv ค่าย ÷ 3, `settlePetShards` อีลิทแผนที่ 4–5 ให้ 1 เศษ (นับที่เกิดใหม่ด้วย) · ledger `pet:feed:<kind>:<fed>` / `pet:shards:<n>` · หน้าในรังมีปุ่มให้อาหาร (ปิดพร้อมเหตุผล)
- บอสโลก: `wbEncounter` พาสัตว์ที่เลือกไว้ ดาเมจจากท่าตีของสัตว์ไม่นับ (`EnemyState.petDealt`; OD-63 Q5) · encounter บอสโลก +1 · เซฟยัง v72 (รูปเซฟไม่เปลี่ยน)
- นกฮูก: ไม่พบคำตอบเจ้าของ → คงท่าเร่งคูลดาวน์ไว้ (คำถามยังค้าง) · ขั้นพิเศษ Lv5/Lv10 ยังไม่ทำ
- Sim [PET6_SIM](../validation/pets/PET6_SIM.md): เลี้ยงถึงเพดาน (Lv6 ที่ค่าย Lv19) ใช้ 225 ทอง, ทองที่ sim ใช้กับสกิล/จ้าง −18%, จบแมพเท่าเดิม 6/6 → คงตัวเลขร่าง · [390px](../validation/pets/pet6/README_TH.md)
- เทสต์: `tests/pet-levels.test.ts` 14, `tests/browser/pet-feed.spec.ts` + `pets-camp-map.spec.ts` ผ่าน, vitest ทั้งชุด 2461 ผ่าน, typecheck, lint, build, coverage:presentation, `npm run sim`

## 2026-11-28 — PET-5 สัตว์เลี้ยงในศึก: ท่า, เอฟเฟกต์ ART-PET-004, ชิปนับรอบ (Claude · `feature/pet-5-battle-assist`)

- สัตว์ยืนในสนาม (idle / ท่า `assist` ตอน event ของสัตว์เล่น) + ชิป “สัตว์ n/3” จาก `nextPetRound` · นำเข้า ART-PET-004 (#398, SHA-256 ตรง; atlas lossless คัดลอกตรง `public/assets/fx/pet_assist_fx.*`, โหลดเฉพาะศึกที่มีสัตว์) · `game/visuals/pet-assist-fx.ts` วาดจาก event `sourceId` `pet` เท่านั้น (counter/weaken/heal/barrier/cooldown) · ลดการเคลื่อนไหว = ภาพ peak นิ่ง · ป้ายจิ้งจอก “สัตว์งับ”, สัตว์ไม่ได้ท่า counter
- ไม่เปลี่ยนกฎ/เซฟ (v72) · ยังเปิด: เจ้าของต้องดูคลิป [pet5](../validation/pets/pet5/README_TH.md) และพูดอนุมัติเอง; **คำถามค้าง: เก็บหรือเปลี่ยนท่าเร่งคูลดาวน์ของนกฮูก** (ไม่ได้แก้)
- เทสต์: `tests/pet-assist-fx.test.ts` 6 ผ่าน, `tests/browser/pet-assist.spec.ts` (เบราว์เซอร์ 8 + คลิป 7), vitest ทั้งชุด, typecheck, lint, build · ถัดไป PET-6 (Opus)

## 2026-11-28 — PET-4 สัตว์เลี้ยงช่วยในศึก (Claude · `feature/pet-4-battle-assist`)

- เจ้าของ “ไม่อยากให้สกิลของสัตว์เลี้ยงไปผูกติดกันสกิลของตัวละคร”: หมาจิ้งจอกตีศัตรู HP น้อยสุด (`strike`, ไม่ต้อง Mark/ไม่รับโบนัสกรด-เพลง), ผีเสื้อเปิดจุดอ่อนไม่ติด Mark (+1→+3)
- ท่าช่วยจบรอบ 3, 6, 9 … ใน resolver (`withPet`/`petPlan`/`petAssist` ใน `engine.ts`; หลังพิษ, ไม่อยู่ในคิว SPD, ไม่มี HP, ไม่เป็นเป้า, ไม่เหนื่อย/คริ/สุ่ม; event `sourceId: 'pet'`) · ค่า Lv1→Lv10 จาก `gameRules.pets` (`assistEvery: 3`) · ทุกศึกยกเว้นบทนำ; บอสโลกยังไม่มีสัตว์ (PET-6) · บรรทัดพยากรณ์ในหน้าแผนศัตรู (`petForecastThai`, ใช้ `petPlan` เดียวกัน)
- **ไม่รวม**ขั้นพิเศษ Lv5/Lv10 (§5.2b), เอฟเฟกต์ ART-PET-004 และชิปนับรอบ (PET-5) · เซฟ v72: เซฟ v71 ที่พาสัตว์และค้างกลางศึก เริ่มศึกนั้นใหม่จาก entry · encounter version +1 ทุกศึก (ยกเว้นบอสโลก) · แก้บั๊ก: รายการเวอร์ชันเซฟที่รับยังไม่มี 71
- เจ้าของ 2026-11-28: เลือกไข่ทอง R1 ให้ ART-PET-003 (“เลือก R1”) แล้วพูด “อนุมัติ” หลังดูคลิปฟัก/เดิน/รัง และหลังย้ายรังไปแถวเจ้าหน้าที่ (แชตก่อนอ่านว่าอนุมัติภาพสัตว์ใน PET-3c — เป็นการตีความของ agent) · PET-3/3b/3c merge แล้ว (#394, #396, #400); Codex #399 ปิดแล้วเพราะไฟล์มากับ #400; Codex #398 (ART-PET-004) เปิดค้างไว้จนถึง PET-5
- Sim [PET4_SIM](../validation/pets/PET4_SIM.md): advisor ชนะ 100% ทุกแถว; ผู้เล่นทั่วไปบนบอส+อีลิท 95.2% → −0.2…+0.4 (Lv1) / −0.2…+0.9 (Lv10); spread 0.6 / 1.1 ผ่าน (นกฮูกไม่ได้ช่วย) — ช่วยต่ำกว่าเป้า 3–5% (เพดานแค่ 4.8 จุด) จึงคงตัวเลขร่างไว้ ให้ปรับใน PET-6 ตอนมีเลเวลจริง · campaign ไม่เปลี่ยน (sim ไม่ฟักสัตว์)
- เทสต์: `tests/pet-assist.test.ts` 17 ผ่าน, vitest ทั้งหมด, typecheck, lint, build · ถัดไป PET-5 (Sonnet)

## 2026-11-28 — PET-3c นำภาพ ART-PET-003 เข้าเกม (Claude · `feature/pet-3c-art-intake`)

- เจ้าของเลือก **R1** (PR #399 ของ Codex; ตรวจ SHA-256/Pillow ผ่าน ไม่แตะนอก `incoming/`) · คัดลอก 4 atlas เข้า `public/assets/pets/` · แอนิเมชันฟักใช้ไข่จริง, ท่าเดินบนแผนที่ (`.walking` ตามก้าว), ตะกร้ารัง (ว่าง/มีไข่), ไอคอนพร (`pet-art.ts`) · ไม่เปลี่ยนกฎ/เซฟ
- #398 (ART-PET-004 เอฟเฟกต์ท่าช่วย) ยังไม่นำเข้า — รอ PET-4/5 · ท่าเดินจิ้งจอก/ลูกการ์กอยล์ขยับน้อย (เจ้าของตัดสิน)
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 4 ผ่าน, lint, typecheck · คลิป → [ผลตรวจ](../validation/pets/pet3/README_TH.md) · ยังเปิด: เจ้าของดู motion; #399 ปิดได้หลัง PR นี้ merge

## 2026-11-28 — PET-3b แอนิเมชันฟักไข่ (Claude · `feature/pet-3b-hatch-animation`)

- เจ้าของขอ “อยากให้มี animation ฟักไข่”: overlay `.pet-hatch` ใน `lobby-ui.ts` (`hatchOverlay`) + CSS ใน `pets.css` · ไข่วาดด้วยโค้ด (สั่น→ร้าว→แตก+แฟลช→สัตว์เด้งออก) · ลดการเคลื่อนไหว/วาดซ้ำ = ผลสุดท้าย · เสียง `claim` เมื่อฟัก · ไม่เปลี่ยนกฎ/เซฟ
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 3 ผ่าน (รวมแอนิเมชันแบบมี motion) · ภาพ/คลิป → [ผลตรวจ](../validation/pets/pet3/README_TH.md) · ยังเปิด: ภาพไข่จริงจาก Codex (ถ้าเจ้าของต้องการ), เจ้าของดู motion

## 2026-11-28 — PET-3 สัตว์เลี้ยงในค่ายและบนแผนที่ (Claude · `feature/pet-3-camp-map-art`)

- OD-63: นำ ART-PET-002 (PR #55, เจ้าของอนุมัติภาพ 2026-11-28) เข้า `public/assets/pets/` (lossless ไม่แก้) · `ui/pet-art.ts` CSS sprite · รังสัตว์ `#pet-den` ในค่าย + หน้า `ui/pet-panel.ts` (ฟักไข่/เลือกพา/ไม่พา ผ่าน `hatchEgg`/`choosePet` เดิม) · แผนที่: สัตว์ตามหลังผู้นำ 1 ช่อง (ภาพเท่านั้น), ชิปพรใน HUD, จุดตะเกียง `petSightings` ในหมอก
- ไม่เปลี่ยนกฎ/เซฟ (v71) · `setMap` เก็บ `#pet-follower` ไว้ข้ามแผนที่
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 2 ผ่าน, vitest ทั้งชุด 2421 ผ่าน, typecheck, lint · คลิป 390px (`PET_CLIPS=1`, เฟรมจริง + ffmpeg เพราะ Playwright เข้ารหัสวิดีโอไม่ได้ในคอนเทนเนอร์) → [ผลตรวจ](../validation/pets/pet3/README_TH.md)
- ยังเปิด: เจ้าของต้องดูคลิป motion; การ์ดไกด์ค่ายบังรังชั่วคราว; ท่า `assist` ยังไม่ใช้ (PET-4/5); อัปเลเวล (PET-6)

## 2026-11-28 — PET-2 พรแผนที่ของสัตว์เลี้ยง 6 อย่าง (Claude · `claude/pet-2-blessings`)

- OD-63: `core/world/pet-blessings.ts` (pure) + จุดต่อใน `world.ts`/`mine.ts`/`profile.ts` · โชค (หีบธรรมดา→หายาก 5/10%, สุ่ม 1 ครั้งจาก stream ของ run เฉพาะเมื่อพาตัวนี้) · หาของ (+แร่ 1/2 ทุกหีบ + ค้นค่ายร้าง) · มองไกล (รัศมีหมอก +1 รวมจุดออกเดินทางและเหมืองส่วนสว่าง) · เฝ้ายาม (โอกาสศึกสุ่ม −10/15% ของตัวเอง ปัดลง; อีลิท/บอส/เหตุการณ์ไม่โดน) · ไฟนำทาง (`petSightings` หีบ/เหตุการณ์ในหมอกระยะ ขอบหมอก+2/3 — ฟังก์ชันให้ UI, ไม่เซฟ) · ฟื้นฟู (ทุก 10 ก้าว HP 2/3%) · Lv1/Lv6 จาก `gameRules.pets` (`blessingLevel` 6, `renewalSteps` 10)
- ไม่ bump เซฟ/`MapDefinition.version`: state ถูกเซฟตรง (ไม่ replay การเดิน), run ที่ไม่มีสัตว์ใช้ roll เดิมทุกตัว (เทสต์ยืนยัน)
- เทสต์: `tests/pet-blessings.test.ts` 10 · sim `tests/pet-sim.test.ts` (ใน `npm run sim`) → [PET2_SIM](../validation/pets/PET2_SIM.md) · vitest ทั้งชุด 2421 ผ่าน, typecheck, lint, build
- เจ้าของ 2026-11-28 “อนุมัติภาพสัตว์ทั้ง 6 ตัว” (ART-PET-002, PR #55; ท่าทางยังต้องดูคลิป 390px)
- ยังเปิด: ไม่มี UI (PET-3), ท่าศึก (PET-4); sim ฝั่งผู้เล่นสคริปต์ไม่อ่านหมอก ⇒ มองไกล/ไฟนำทางวัดได้แค่หมอกที่เปิด; ฟื้นฟูไม่เห็นผลเพราะทีม replay HP เต็มแทบตลอด

## 2026-11-28 — PET-1 ไข่/ฟัก/เลือกสัตว์เลี้ยง, เซฟ v71 (Claude · `claude/pet-1-eggs`)

- OD-63 “ตามคำแนะนำ”: เนื้อหา 6 ตัว (`gameRules.pets`, id จาก ART-PET-002, ตัวเลขร่าง §5.2b) · `core/world/pets.ts` hatch/choose/runPet/settlePetEgg · `unlocks.pets: 4` · ไข่เลือกได้จากผ่านแมพ 4 (และ 5) ครั้งแรกใน `settle` · คำสั่ง `hatchEgg`/`choosePet` + event `petEgg` · ledger `pet:egg:<map>`/`pet:hatch:<kind>` · เซฟ v71 (`profile.pets`, `run.pet` ล็อกตลอดการเดินทาง; เซฟ ≤v70 ได้ไข่ตามประวัติผ่านแมพ 4/5)
- ยังไม่มีผลในเกม: ไม่มี UI/พรแผนที่/ท่าศึก/อาหาร (PET-2…6) · รายละเอียด [SYSTEMS_REFERENCE §Pets](../design/SYSTEMS_REFERENCE.md)
- เทสต์: `tests/pets.test.ts` 16 (กติกา, settle, migration, รูปเซฟเสีย, คำสั่ง, เซิร์ฟเวอร์ receipt + replay `verify`) · vitest ทั้งชุด 2410 ผ่าน, typecheck, lint, build · เทสต์อื่นแก้แค่เลขเวอร์ชัน 70→71 และเซฟเก่าที่ผ่านแมพ 4/5 ได้ไข่
- log นี้เกิน 40 KB: ย้ายรายการก่อน 2026-11-27 ไป [archive/2026-11-28](archive/2026-11-28/CODEX-TO-CLAUDE.md)

## 2026-11-28 — วิเคราะห์ระบบสัตว์เลี้ยง (เอกสารอย่างเดียว) (Claude · `claude/pet-system-analysis`)

- เจ้าของ “เอาเข้าระบบสัตว์เลี้ยง แต่ยังไม่ต้องแก้เกม ให้ research และวิเคราะห์ก่อน”: [PET_SYSTEM_ANALYSIS_TH](../design/PET_SYSTEM_ANALYSIS_TH.md) — สิ่งที่อนุมัติแล้ว/เปิด, เทียบเกมอื่น, ทาง A/B/C (แนะนำ A ทำเป็นขั้น), 6 ตัวพร้อมพรแผนที่+ท่าจบรอบ, ไข่เลือกได้จากบอสแมพ 4, อัปด้วยแร่+ผง, เซฟ v71, ชุด PET-1…6, คำถาม Q1–Q9
- ไม่แตะโค้ด/กติกา/เซฟ · ตรวจ `git diff --check` · เจ้าของตอบ “ตามคำแนะนำ” + อาหารซื้อด้วยทอง → OD-63, merge PR #391; ถัดไป PET-1 · ART-PET-002 (PR #55) ยังไม่มีคำอนุมัติภาพจริง

## 2026-11-28 — ปุ่มจัดทีมอัตโนมัติ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “เพิ่มปุ่มจัดทีมอัตโนมัติ ที่หน้าจัดทีม กดปุ่มเดียวจัดทีมให้ทั้งตัวจริงและสำรอง”: คำสั่ง `autoTeam` (`core/world/auto-team.ts`) ตัวจริง 5 (คนรักษา+แทงก์ก่อน, แนวละ ≤3) + สำรองเต็ม จากค่าความแข็งปัจจุบัน ไม่ดึงคลังสมาชิก · [รายละเอียด](../validation/auto-team-2026-11-28/README_TH.md)
- เทสต์: vitest 2392, typecheck, lint, build, Chromium `auto-team` 390/320 + team/roster/lessons ผ่าน

## 2026-11-28 — บอสโลกเปิดหลังแผนที่ 3 + อันดับดาเมจ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “บอสโลกเปิดหลัง Map 3 และเพิ่ม Leader board”: feature `worldBoss` (`unlocks.worldBoss: 3`, กติกา+เซิร์ฟเวอร์ตรวจ) · แท็บ “อันดับ” (ดาเมจรวมรายสัปดาห์, รายบอส, สัปดาห์ก่อน, top 20 + อันดับของคุณ, ชื่อ `ค่าย-XXXXX` แบบแชท) · แต่ละแถวมีทีม (เลเวลค่าย + ฮีโร่/ดาว ของครั้งที่ดาเมจสูงสุด, คอลัมน์ `team` ใหม่ใน `hits`/`wb_hits`) · `GET /v1/worldboss/board` · [รายละเอียด](../validation/world-boss-board-2026-11-28/README_TH.md)
- เทสต์: vitest 2385, typecheck, lint, build, Chromium บอสโลก/บทสอน/server-play/อันดับ ผ่าน · ยังไม่ได้ลองบน staging

## 2026-11-28 — AUTO ปลดล็อกที่แผนที่ 2 + บทสอนใช้ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “ระบบ auto battle เปิดใช้ได้ map 2 และเพิ่มระบบสอบใช้ให้ด้วย” (ตีความ “สอบใช้” = สอนใช้): `LobbyFeature` เพิ่ม `auto` (`unlocks.auto: 1`) · `BattleSession.auto` จาก `featureOpen` ปุ่มแสดงเมื่อปลดล็อกเท่านั้น · บทสอน `open:auto` ในค่าย + `auto` ในศึกทั่วไป/บอสโลกครั้งแรก ([รายละเอียด](../validation/auto-battle/README_TH.md))
- ไม่แตะ rules/save · เทสต์: tsc, eslint, vitest 2379, build, Chromium `auto-battle` 6/6 (ใหม่: ล็อกบนแผนที่ 1 + บทสอนชี้ปุ่ม), `lessons`, `world-boss-p11`, `world-boss-trio-ui`, `gacha` ผ่าน

## 2026-11-28 — หน้าสกิลแสดงทุกสกิลเป็นการ์ด ติดตั้งด้านขวา (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “อยากให้เป็นสกิลทุกสกิลที่สามารถใช้ได้พร้อมรายละเอียด… กดติดตั้งด้านขวา” → เสนอแล้วตอบ “ตามแนะนำ”: เอาตัวเลือกสกิล (select) ออก ทุกสกิลเป็นการ์ด (`skillCard` ใน `character-view.ts`, `skillsView`) ปุ่มติดตั้ง/ถอดด้านขวา, ล็อกพับไว้ท้าย (ปุ่ม “ไปโหนด”), เพิ่ม Lv พับในการ์ด (จำสถานะพับ), ช่องเต็มแล้วกดติดตั้ง → เลือกช่องที่จะแทน (Esc/ยกเลิกได้), แตะช่องด้านบนเลื่อนไปการ์ด
- ไม่แตะ rules/save · คำสั่ง loadout เดิม (`host.loadout`)
- เทสต์: tsc, eslint, vitest, build, Chromium `unified-skills`, `team-character-navigation`, `painted-skill-icons`, `character`, `equipment-comparison`, `magic-power`, `roster-batch1`, `skill-audit`, `boss-equipment`, `tree-shots`, `ui-shots`, `lessons`, `world` (ส่วนสกิล) ผ่าน; selector ในเทสต์ปรับจาก select เป็นการ์ด

## 2026-11-28 — กดอุปกรณ์ในกระเป๋าแล้วเปิด popup รายละเอียด (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “แก้ไขให้กดอุปกรณ์แล้วรายละเอียด popup แสดงขึ้นมา แก้ไขที่เดิมต้องเลื่อนลงไปดูด้านล่าง”: ช่องในกระเป๋าแท็บอุปกรณ์ (`character-panel.ts`) เปิดการ์ดไอเท็มใน `<dialog>` ซ้อน `#gear-detail-dialog` แบบเดียวกับ popup รายละเอียดสกิล แทนการ์ดใต้ตาราง (ไม่แสดงการ์ดของชิ้นแรกค้างไว้แล้ว)
- ปิดด้วย ✕/Esc/แตะนอกกรอบ แล้วโฟกัสกลับช่องเดิม · สวมใส่/รายละเอียด/พัฒนาใน popup ปิด popup ก่อนทำงาน · กลับจากหน้าเทียบโฟกัสช่องในกระเป๋า · ไม่แตะ rules/save
- เทสต์: tsc, eslint, vitest, Chromium `character`, `equipment-comparison`, `boss-equipment`, `world` (ส่วนกระเป๋า/อุปกรณ์), `lessons`, `ui-shots` ผ่าน (เทสต์ปรับให้กด Esc ระหว่างเลือกชิ้น)

## 2026-11-27 — ท่ายืนเอกิส W1b + ไลรา R4 อนุมัติแล้ว (Claude · #381 / #382)

- เจ้าของดูคลิปยืนยันแล้ว “อนุมัติ”: ไลรา R4 (#382 merge แล้ว) และท่ายืนเอกิสแบบดัดภาพ W1b (#381) · W1b ขยับแรงขึ้นตามคำขอ “ให้ขยับแรงขึ้น” (อก 6 หัว 4 ผม 5.3 ผ้าคลุม 6 ปลายผ้า 5 px บน seed) เฟรม 32–38 บน atlas เอกิสเดิม 1.47 MB
- แก้เทสต์ให้รับท่ายืนวนลูป: `unit-a2`/`unit-a3` (เอกิสพักอยู่ได้ที่ 0/32–38), `unit-loading` นับ atlas ท่าชนะ 4 ไฟล์ · ท่ายืนจากภาพหยุดก่อนท่าชนะและกลับมาในศึกถัดไป
- LIFE-002 ส่งแล้ว (Codex PR #384, แฮชครบ 50 ไฟล์): ผ่านเฉพาะลิโอ R1; มิร่า R2/เซฟา R1/เซรีส ตกแค่เช็กพื้นเฟรม 1 เพราะกติกาใน brief (20+ px) ต่างจากที่ Codex ตรวจ (alpha ≥128 จุดเดียว) — เฟรม 1 คือ seed เดิม ตัวอื่นติดสัดส่วน/อาวุธ/ภาพเสีย
- เปิดค้าง: merge #381 เมื่อ CI ผ่าน · นำเข้า LIFE-002 ที่ผ่าน + prompt แก้ตัวที่เหลือ · prompt ท่ายืนแบบดัดภาพของไลรา/ไอรา/เซเรน · มือถือจริงยังไม่ทดสอบ (ต่อใน chat ใหม่ตาม CURRENT_STATE) · [ผลตรวจ](../validation/hero-life-2026-11-27/README_TH.md)

## 2026-11-27 — ท่าชนะจากภาพ R3 เข้าเกม (Claude · `claude/hero-victory-r3`)

- เจ้าของ “ตรวจสอบ codex” → “ขอ Prompt แก้ไลราและนำที่คุณแนะนำเข้าเกม”: นำเข้าเอกิส R3 ไอรา R3b เซเรน R3 จาก PR #377 เป็น atlas แยก `<sheet>_victory` (โหลดเบื้องหลัง ไม่กันเริ่มต่อสู้ atlas หลักไม่เปลี่ยน) เล่นครั้งเดียวเมื่อชนะจริงแล้วค้างเฟรมสุดท้าย · prompt ไลรา R4 และนำร่องท่ายืนเอกิสแบบดัดภาพ (W1) อยู่ใน brief
- แก้: `bodySprite()` รู้จัก texture `unit-victory-`; repaint เบื้องหลังเมื่อภาพมาถึงใช้ state ของ hero life ใหม่
- เทสต์: typecheck, lint, vitest ทั้งชุด + `unit-victory`, coverage:presentation, Chromium `hero-life` 4/4 · [ผลตรวจ/คลิป](../validation/hero-life-2026-11-27/README_TH.md)
- เจ้าของอนุมัติคลิปท่าชนะ “อนุมัติ” (2026-11-27) · เปิดค้าง: ไลรา R4 · W1 (Codex ส่งแล้ว รอตรวจ) · มือถือจริงยังไม่ทดสอบ

## 2026-11-27 — ฮีโร่มีชีวิตชีวาในฉากต่อสู้ แบบเบา (Claude · `claude/hero-life-code`, PR #376)

- เจ้าของสั่ง “ทำ ข้อ 1, 2, 3 และ 6” → ดูคลิปรอบแรกแล้ว “มันตลกอ่ะ” → “เก็บข้อ 3 ไว้ เอาเข้าเกมได้”, “ทำตามที่คุณแนะนำ”: ตัดท่าตามอาชีพ/โยก/ลอย/เอน/กระโดด เหลือหายใจแบบเดิม (ช้าลงเมื่อเลือด <30%), แสงโล่, วงแสงทองที่เท้าเจ้าของเทิร์น, ประกายตอนชนะ, ทรุดตอนแพ้ ท่าจริงให้ Codex วาด (ART-UNIT-ANIMATION-LIFE-001)
- โค้ด: `src/game/visuals/hero-life.ts` (ต่อเฟรม ไม่มี tween วน) + `BattleScene` (`applyLife`, `finish`, `lifeProbe`) + `battle-ui` (`readyId`, `finish` จาก outcome จริง) · `idleLoop`/`victory` ในภาพแทนโค้ดได้
- เทสต์: typecheck, lint, vitest, build, Chromium `hero-life` 3/3 + battle/auto · [ผลตรวจและคลิป 390px](../validation/hero-life-2026-11-27/README_TH.md)
- เปิดค้าง: ยังไม่วัดบนมือถือจริง · ส่ง brief ให้ Codex วาดท่ายืน/ท่าชนะ

## 2026-11-27 — เครื่องหมายเหตุการณ์ในอุโมงค์มืดเห็นง่ายขึ้น (Claude · `claude/mine-event-beacons`)

- เจ้าของสั่ง “แก้เครื่องหมายในอุโมงค์มืดให้เห็นง่ายขึ้น” เฉพาะการแสดงผลใน `world-ui.ts`/CSS: ชั้น `#beacon-layer` วาดวง “!” เรืองแสงเหนือความมืดสำหรับเหตุการณ์ที่ยังไม่จบในโซนมืดห่าง 1–3 ก้าว (`BEACON_RANGE = 3` ร่าง) และ `.step-hint.on-event` ลดกรอบ ย้ายลูกศรไปมุม (ปุ่มยัง 44px) ไม่เปลี่ยนกฎ เซฟ หรือช่องที่เปิดเผย
- เทสต์: Chromium `mine-events` 7/7 (เพิ่มสเปกเดินเข้าหาสายแร่: beacon ปรากฏที่ 3 ก้าว hint หลบเมื่อติดกัน beacon หายเมื่อเปิดหน้าต่าง), vitest, typecheck, lint · [ภาพ 390px](../validation/map5-mine/event-markers-2026-11-27/02-dark-beacons-390.webp)
- เปิดค้าง: เจ้าของยังไม่ได้ดูผลนี้ · ตัวภาพเครื่องหมายเองในช่องติดกันยังมืดตามความมืดของอุโมงค์

## 2026-11-27 — นำเข้าเครื่องหมายเหตุการณ์แผนที่ 5 (Claude · `claude/map5-event-markers`)

- Codex ส่ง ART-MAP5-EVENTS-001 (#371) เจ้าของสั่ง “นำเข้าเกมเลย ใช้ R1” ตรวจ SHA-256 23 ไฟล์ตรง และ decode ผ่าน
- `public/assets/world/mine_events.webp` (512×128 lossless, rev ใน `MINE_REV.events`), `mineEventsUrl()` + preload แผนที่ 5, CSS `--ex` ต่อ `data-kind` แทนเซลล์ยืมและ filter ชั้น `vein_glow` ยังไม่ใช้
- เทสต์: `tests/mine-art.test.ts` 8 ผ่าน (เพิ่ม 2: ไฟล์/rev/CSS และเซลล์ไม่ซ้ำ), typecheck, lint, Chromium `mine-events` 6/6; ภาพ [390px](../validation/map5-mine/event-markers-2026-11-27/01-markers-390.webp) (อุโมงค์ถูกความมืดรัศมี 1 ช่องบัง เห็นชัดที่รถแร่และพ่อค้า)
- เจ้าของอนุมัติภาพ 2026-11-27: “อนุมัติ นำเข้าเกมได้” (merge เป็น #372)
- เปิดค้าง: คนงาน/สายแร่ในอุโมงค์มืดมองไม่เห็นจนกว่าจะติดกัน และถูกปุ่มลูกศรทับ (ระบบความมืดเดิม) · PR #371 ของ Codex ยังเปิดอยู่

## 2026-11-27 — brief ภาพเครื่องหมายเหตุการณ์แผนที่ 5 (Claude · `claude/map5-event-art-brief`)

- เจ้าของสั่ง “brief ภาพสำหรับเครื่องหมายเหตุการณ์ในแผนที่ 5” เอกสารอย่างเดียว ไม่แตะโค้ดและไม่สร้างภาพ
- เพิ่ม ART-MAP5-EVENTS-001 เป็นข้อ 34 ใน `docs/handoffs/CODEX-ART-QUEUE-TH.md` (ตารางข้อเท็จจริงที่ตรวจจากโค้ด + กล่อง prompt สำหรับ Codex): แอตลาส 4 เซลล์ 128 px footY 124 แสดงที่ 48 px, semi-chibi สำหรับคนงานกับพ่อค้า, พร็อพรถแร่/สายแร่ต้องต่างจาก `ore_cart`/ผลึกเดิม, ไม่ให้หน้าตาชน NPC ค่าย, จุดสำคัญอยู่ใต้ “!” ไม่ได้
- ตรวจ: `git diff --check` · ยังไม่ส่ง Codex และยังไม่มีภาพ
- รอเจ้าของ: เลือกแบบคนงานติดอยู่ R1/R2 และอนุมัติภาพหลัง Claude นำเข้า; ยืนยันว่าคนใหม่เป็น semi-chibi แม้คนงานเดิมในลานเป็นสัดส่วนจริง

## 2026-11-26 — test UX ที่พังเป็นพักๆ บน CI (Claude · `claude/youthful-heisenberg-4hppmi`)

- Pages run ของ #367 ล้มที่ `ux-audit-s2-s4` (ค่ายขึ้นช้ากว่า 5 วิบน CI) และ PR #368 รอบแรกล้มที่ `ux-hud-reveal` (อ่านแอนิเมชันหลังมันจบ 320 ms แล้ว) เจ้าของอนุมัติให้แก้
- แก้เฉพาะ test: รอค่าย 15 วิแบบ spec อื่น และ `ux-hud-reveal` บันทึกการเริ่ม `animate` ของ HUD แต่ละส่วน (ตรวจว่าเริ่มครั้งเดียวและไม่เล่นซ้ำ) แทนการอ่านแอนิเมชันที่ยังวิ่งอยู่ · ไม่แก้โค้ดเกม
- Chromium สอง spec ×3 รอบ ผ่าน 15/15

## 2026-11-26 — ต่อสู้อัตโนมัติ (Claude · `claude/youthful-heisenberg-4hppmi`)

- เจ้าของ (OD-62): AI ใช้สกิลได้แต่ไม่ฉลาดเท่าคน ใช้ในการต่อสู้สุ่มและบอสโลก (“ให้บอสโลก มี Auto ด้วย”) มีแบบเดียว ผู้เล่นปิดสกิลรายท่าและตั้ง HP ที่หยุดได้ ยกเลิกกฎเดิม “ไม่มีปุ่ม AUTO”
- `core/battle/auto.ts`: ให้คะแนนจากผลของเทิร์นฮีโร่เองผ่าน resolver ไม่อ่านท่าศัตรู ราว 30% ของเทิร์น (บอสโลก 50%) แค่โจมตีพื้นฐานแบบ deterministic · `BattleUI` ปุ่ม AUTO + ค่าตั้งที่ ⓘ → ตั้งค่า (เก็บในเครื่อง ไม่แก้เซฟ) · sim style `auto`
- Vitest ทั้งชุด 2359 ผ่าน, typecheck/lint/build, Chromium `auto-battle` 5/5 · sim 12 บริษัท: การต่อสู้สุ่มชนะ 100% และ HP ใกล้ advisor บอสที่ให้ออโต้เล่นเองแผนที่ 4 ชนะ 85% แผนที่ 5 ชนะ 42% · ดาเมจบอสโลก (lapse 50%) 76–105% ของตัวสอนเล่น [ผลตรวจ](../validation/auto-battle/README_TH.md)
- เปิดค้าง: ค่า lapse/คะแนนเป็นร่าง, ยังไม่ได้ทดสอบบนมือถือจริง

## 2026-11-26 — UX audit P2-2 ส่วนที่ 2 hit-stop (Claude · `claude/gallant-edison-a7kkl3`, ยังไม่ merge)

- เจ้าของสั่ง “ทำ P2-2 ส่วนที่ 2 hit-stop ต่อได้เลย”: `hitStopMs()` 45 ms เฉพาะโดนจริง + ล้ม/ขัดจังหวะ, ฉากหยุดหลังวาดเฟรมที่โดน, เวลาจบเทิร์นเลื่อนเท่ากัน
- vitest ทั้งชุด 2359 + Playwright ใหม่และชุดต่อสู้ 95 ผ่าน · [ผลตรวจและคลิป](../validation/hit-stop-2026-11-26/README_TH.md) · รอเจ้าของดูคลิปก่อน merge
