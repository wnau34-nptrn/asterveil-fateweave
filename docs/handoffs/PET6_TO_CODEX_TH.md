# Handoff PET-6 → Codex (2026-11-29)

## สถานะตอนส่งต่อ
- PR [#403](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/403) `claude/pet-6-levelling` → `feature/fateweave-initial-prototype` (commit `f53853e1`)
- CI: `quality` ✅, `validate` ✅, browser shard 1–4 ยังรันอยู่ตอนส่งต่อ
- ทดสอบในเครื่องแล้ว: typecheck, lint, vitest ทั้งชุด 2461 ผ่าน, build, `npm run coverage:presentation`, `npm run sim` 15 ไฟล์ผ่าน, Playwright `tests/browser/pet-feed.spec.ts` + `pets-camp-map.spec.ts` (Chromium 390px)

## งานที่ 1 — ปิด PR #403
1. ดู check ของ #403 ถ้า browser shard ทั้ง 4 เขียว → merge (squash เหมือน PR ก่อนหน้า เช่น #401/#402)
2. ถ้าแดง: อ่านท้าย log ของ job ที่ล้ม หาสาเหตุจริงแล้ว push แก้ลง branch เดิม (ห้าม skip/ปิดเทสต์) จุดที่น่าสงสัยถ้าล้ม:
   - spec ที่ตรวจข้อความ/ปุ่มในหน้ารังสัตว์ (`#pet-den`) — PET-6 เพิ่มปุ่ม `data-lobby="pet-feed"` และบรรทัด `#pet-food-<kind>` ในการ์ดสัตว์ และข้อความแนะนำยาวขึ้น
   - spec บอสโลก — บอสโลกพาสัตว์ที่เลือกไว้แล้ว (ศึกบอสโลกมีสัตว์ ชิป “สัตว์ n/3” และ atlas `pet_assist_fx` โหลด) และ encounter บอสโลกขึ้นเวอร์ชัน (warden 3, kragmor 2, valdrakk 3, morvane 3)
3. หลัง merge: ไม่ต้องรอ Pages (กติกา pre-release ใน CLAUDE.md)

## PET-6 ทำอะไรไป (สรุปสำหรับอ่านโค้ด)
- `src/core/world/pets.ts`: `petLevelCap` (Lv ค่าย ÷ 3, 1…10), `bagsTo`/`bagsEaten`, `spareShards` (เศษไข่ที่เกินจากไข่ที่ยังต้องฟัก = อาหารฟรี 1:1), `feedReason`/`feedPet`, `settlePetShards` (อีลิทแผนที่ 4–5 ให้ 1 เศษ, นับที่เกิดใหม่ด้วย, ทุกผลลัพธ์, เมื่อมีสมุดสัตว์แล้ว)
- ตัวเลขร่างใน `gameRules.pets` (`src/content/world/rules.ts`): `foodGold: 15`, `campLevelsPerLevel: 3`, `eliteShards: 1`, `eliteShardMaps: ['moon-lake','crystal-mine']`
- คำสั่งค่าย `feedPet { pet, bags, food: 'gold' | 'shards' }` (`src/core/command/game-command.ts`), event `petFed` / `petShards`
- Ledger (`src/server/ledger.ts`): `pet:feed:<kind>:<fed>` (ทองที่จ่ายเป็น `reward.gold` ติดลบ, เศษที่ใช้เป็น `shards` ติดลบ), `pet:shards:<expeditions>`
- บอสโลก (`src/core/world/world-boss.ts`): `wbEncounter` ใส่สัตว์ที่เลือก, `wbDamage` หัก HP ที่ท่าตีของสัตว์ทำ (`EnemyState.petDealt` ใน `engine.ts`) — OD-63 Q5 “ดาเมจสัตว์ไม่นับอันดับ”
- UI: ปุ่มให้อาหารใน `src/ui/pet-panel.ts`, คำสั่งต่อใน `lobby-ui.ts` (`pet-feed`) และ `game-shell.ts`
- เซฟยัง v72 (รูปไม่เปลี่ยน)
- เทสต์: `tests/pet-levels.test.ts`, `tests/browser/pet-feed.spec.ts`; sim ทอง `tests/pet-economy-sim.test.ts` → `docs/validation/pets/PET6_SIM.md`
- เอกสารอัปเดตแล้ว: `CURRENT_STATE.md`, `docs/design/SYSTEMS_REFERENCE.md` §Pets, `PET_SYSTEM_ANALYSIS_TH.md` §7, `docs/handoffs/CODEX-TO-CLAUDE.md` (entry บนสุด)

## คำถามเจ้าของที่ยังค้าง (ห้ามตัดสินเอง)
- นกฮูก: เก็บหรือเปลี่ยนท่าเร่งคูลดาวน์ (sim ชี้ว่าแทบไม่ช่วย) — PET-6 คงไว้ตามเดิม
- คลิป PET-5 (`docs/validation/pets/pet5/README_TH.md`) รอเจ้าของพูดอนุมัติเอง

## งานที่ 2 (ถ้าเจ้าของสั่ง) — PET-7
ขั้นพิเศษ Lv5/Lv10 ตาม `PET_SYSTEM_ANALYSIS_TH.md` §5.2b ใน resolver (`src/core/battle/engine.ts` `petPlan`/`petAssist`) โดยห้ามให้ท่าสัตว์ผูกกับสกิลฮีโร่ (ขั้นของหมาจิ้งจอกในตารางเดิมใช้ Mark ต้องออกแบบใหม่และถามเจ้าของ) + เทสต์ preview/replay + bump `EncounterDefinition.version` ทุก encounter ที่มีสัตว์ + `npm run sim` (PET4_SIM, PET6_SIM) ตาม skill `.claude/skills/fateweave-rules-and-sim`
- ถามเจ้าของเรื่องนกฮูกก่อนเริ่ม

## กติกาที่ต้องรักษา (จาก CLAUDE.md)
- branch งานคือ `feature/fateweave-initial-prototype` ไม่ใช่ `main`
- ตัวเลขเป็นร่างจนผ่าน sim; การอนุมัติภาพต้องเป็นคำพูดเจ้าของเอง
- จบงานแล้วเขียน entry ใหม่บนสุดของ `docs/handoffs/CODEX-TO-CLAUDE.md` (≤ 12 บรรทัด) และอัปเดต `CURRENT_STATE.md` (≤ 6,000 ไบต์ — `tests/agent-context.test.ts` ตรวจ)
