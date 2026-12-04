# Current state — updated 2026-12-04 (tower design OD-65; save v76)

Keep this file short; dated history lives in `docs/handoffs/CODEX-TO-CLAUDE.md` and `docs/handoffs/archive/`.

## Game

- Working branch `feature/fateweave-initial-prototype` (not `main`); Pages https://wnau34-nptrn.github.io/asterveil-fateweave/ via `pages.yml` (runs the Chromium suite before deploy).
- Save **v76** (pet home backdrop; v75 pet home furniture/layout; v74 daily hiring board; v73 PET-7 pet assist tiers; v72 PET-4 pet assist in battle; v71 PET-1 pet book + run pet; v70–69 mine progress; v68 map 4 tide/notes/journal and camp cap). Phaser/TypeScript/Vite, 1–5 field units, camp Lv/EXP, reserve 3→4→5, carry≤10, fatigue, presets. 15 classes×1 active character; thiran/wila parked. P09 server authority + ledger (`?server=off` for local).
- Hiring 40 gold. Board resets at 06:00. Daily rerolls 15/30 gold. Returns preserve the board.
- Shared painted item art. Battle pets occupy a vacant allied slot.
- SFX: PR #413 plays CC0 clips for every cue (intakes 001/002; synth only as fallback). Owner approved 2026-12-02 “ฟังแล้วโอเค merge ได้เลย”; merged 367c5049 and live on Pages.
- Maps: 1 ซากชายแดน, 2 เส้นทางป่าทึบ, 3 แนวรอยแยก, 4 ทะเลสาบเงาจันทร์, **5 เหมืองผลึกร้าง** (concepts for 4–10: [CHAPTER1_MAPS_TH](docs/design/CHAPTER1_MAPS_TH.md)).
- **Map 4 (OD-60)**: in game (#336–#345), owner approved 2026-11-23. [390px review](docs/validation/map4-lake/README_TH.md).
- Camp level cap = 10 + 3 per first clear past map 2 (≤30); tree points still stop at Lv10.
- P10 gacha (OD-58) live; cabinet after MAP1 with 10 first-clear tickets (OD-59). Unlock pacing #202.
- Art delegation: record agent picks as agent decisions, never owner visual approval.

## Owner rules in force

- 2026-11-18 “ไม่ต้องสนใจเส้นตายทดสอบภาพนอกอะไรนั่น”: external-test dates, E2–E4 and `LEGACY_IMPORT` are not gates. [Checklist](docs/design/EXTERNAL_TEST_CHECKLIST_TH.md) stays for reference.
- 2026-11-21: trio move names stay English (Thai naming task dropped).
- World Boss trio replaces the Warden from week 2969 = Mon 23 Nov 2026 06:00 Bangkok (OD-52); confirm three bars on `/v1/worldboss` after the switch.
- Enemy aim OD-53, lessons OD-54, chat/friends OD-55/56, deploy grace OD-57 (3 h, `[no-grace]`).

- OD-60 (2026-11-22 “ตามแนะนำทั้ง 4 ข้อ ทำต่อได้”): recruits by story on maps 4–8 (Cerise/Kael/Wynne/Corin/Astrid; Lio/Brann/Toma/Sefa scenes, duplicate if owned), cap +3 per map, other planned systems are separate tasks, maps one at a time.

## Owner decisions since P10

- OD-61 (C12 gate re-baseline) and OD-58 shard units/D24: moved verbatim to [archive/2026-11-28](docs/handoffs/archive/2026-11-28/CURRENT_STATE-moved.md).


## Open items

- Pets OD-63 (2026-11-28 “ตามคำแนะนำ”): plan [PET_SYSTEM_ANALYSIS_TH](docs/design/PET_SYSTEM_ANALYSIS_TH.md). PET-1..3c done; owner “อนุมัติ” the PET-3c visuals.
- PET-4/5 (save v72, round-end assist) and PET-6 (#403, feeding) done; details moved to [archive/2026-12-03](docs/handoffs/archive/2026-12-03/CURRENT_STATE-moved.md).
- PET-7 merged (#404): pet Lv5/Lv10 steps; [simulation](docs/validation/pets/PET7_SIM.md).
- Hero life: every active hero has a drawn idle and a drawn victory cheer (LIFE-001/002). Details: [archive/2026-12-03](docs/handoffs/archive/2026-12-03/CURRENT_STATE-moved.md), [validation](docs/validation/hero-life-2026-11-27/README_TH.md).
- **Pet home** ([plan](docs/design/PET_HOME_PLAN_TH.md), OD-64): H1–H5 done (room, hero art sets A–D for 11 heroes, furniture shop/grid v75, visits + guestbook, H5 live room `HomeRoom`, `PET_HOME=on` in dev); backdrops bought with gold (v76): 9 painted plates (004+005, owner 2026-12-04 “ฉากหลังผ่านหมด”). Details: [archive/2026-12-03](docs/handoffs/archive/2026-12-03/CURRENT_STATE-moved.md). 003: 10 more shop pieces + HUD icons imported 2026-12-04 (owner “ภาพผ่านหมด ราคาตามนั้น”).
- **Rest tent** (owner 2026-12-03): pet home renamed “เต็นท์พัก” (UI text only); camp entrance = painted doorway 006 R1 (owner “ใช้ R1”) at the middle tent banner, painted sign “ทางเข้า”; inside may be any theme.
- **Forge batch UX** (owner 2026-12-04 “ทำข้อ 1-3 ได้เลย”): enhance/level pick a goal (ทีละขั้น/5 ขั้น/สูงสุด) in one commit; recycle several pieces at once; smelt any amount in one tap and **no smelt quota** (rule change); reopening returns to the last task.
- **Tower of Fate (OD-65, 2026-12-04 “ตามที่คุณแนะนำทั้งหมด”)**: design only, not in game. [Plan](docs/design/TOWER_PLAN_TH.md): 30 floors unlocked by maps 4/6/8, fixed foes, first-clear rewards, no reset/fatigue/potions/auto, ledger `tower:main:<floor>`; next TOWER-1.
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft #353 open; needs on-device measurements.
- Lake sweep/contract pay map 3 values until P04.
- Map 3 Briar Lord first-try gate; no real Safari/iPhone/Android or human usability validation. Pending intake #262, #169.

## Opening prompt for next chat

Claude (Opus): ทำ TOWER-1 ของหอคอยแห่งชะตาตาม OD-65 และ `docs/design/TOWER_PLAN_TH.md` — อ่าน CLAUDE.md, CURRENT_STATE.md, แผนหอคอย และ skill fateweave-rules-and-sim ก่อน; สร้างกฎหอใน `src/core/world` + เนื้อหาชั้น 1–10 ใน `src/content/world` (ปลดล็อกเมื่อผ่านแผนที่ 4, ชั้นละ 1 การต่อสู้ ศัตรูตายตัวจากแผนที่ 1–5, ชั้น 5 อีลิท ชั้น 10 บอสกลไกเตือน, เลือดติดตัวทีละช่วง 5 ชั้น เปลี่ยนตัวระหว่างชั้นได้, ไม่มีความเหนื่อย/ยา/ออโต้, แพ้กลับต้นช่วง, รางวัลครั้งแรกผ่าน ledger `tower:main:<ชั้น>`), เซฟเวอร์ชันใหม่, เทสต์ replay/รับซ้ำไม่ได้, และ `npm run sim` ว่ามีทางชนะด้วยตัวจากเนื้อเรื่อง; หน้าจอยังไม่ต้องทำ (TOWER-2) เปิด PR เข้า `feature/fateweave-initial-prototype` แล้ว merge เมื่อผ่าน
