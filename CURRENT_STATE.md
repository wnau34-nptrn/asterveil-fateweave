# Current state — updated 2026-12-03 (pet home H1; save v74)

Keep this file short; dated history lives in `docs/handoffs/CODEX-TO-CLAUDE.md` and `docs/handoffs/archive/`.

## Game

- Working branch `feature/fateweave-initial-prototype` (not `main`); Pages https://wnau34-nptrn.github.io/asterveil-fateweave/ via `pages.yml` (runs the Chromium suite before deploy).
- Save **v74** (daily hiring board; v73 PET-7 pet assist tiers; v72 PET-4 pet assist in battle; v71 PET-1 pet book + run pet; v70–69 mine progress; v68 map 4 tide/notes/journal and camp cap). Phaser/TypeScript/Vite, 1–5 field units, camp Lv/EXP, reserve 3→4→5, carry≤10, fatigue, presets. 15 classes×1 active character; thiran/wila parked. P09 server authority + ledger (`?server=off` for local).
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
- **PET-7 merged ([#404](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/404))**: Lv5/Lv10 steps for all six pets, approved fox HP bonus and follow-up bite, owl hasten retained. Encounter version +1 when a pet joins. Save v73 restarts pre-v73 battles with Lv5+ pets. [Simulation](docs/validation/pets/PET7_SIM.md).
- Hero life: code breath/barrier/turn light/sparkles/slump (#376). Every hero has a warped drawn idle (W1b–W1e, owner-approved 2026-11-27…12-03, [W1e](docs/validation/hero-life-2026-11-27/w1e-idle/README_TH.md)). Drawn victory cheers in game: Aegis, Eira, Seren, Lyra, Lio, Kael, Wynne, Astrid, Garran/Brann/Sefa (R7, owner “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้”, [clips](docs/validation/hero-life-2026-11-27/life002-r7/README_TH.md)) and Mira/Toma/Corin/Cerise (R8, owner “อนุมัติทั้ง 4 ตัว เอาเข้าเกม”, [clips](docs/validation/hero-life-2026-11-27/life002-r8/README_TH.md)): every active hero has a drawn victory cheer. [Validation](docs/validation/hero-life-2026-11-27/README_TH.md), [brief](docs/handoffs/CODEX-HERO-LIFE-TH.md), [history](docs/handoffs/archive/2026-12-03/CURRENT_STATE-hero-life.md).
- **Pet home** ([plan](docs/design/PET_HOME_PLAN_TH.md), OD-64): H1 done — den opens a portrait home (walk/sit/cheer, wandering pets with emoji moods, HUD panels, hero pick; no save change; room 001 + hero walk/sit 002 set A in game (owner approved), [390 px](docs/validation/pets/pet-home/README_TH.md)). Next art: [002](docs/handoffs/CODEX-PET-HOME-TH.md) sets B–D (prompts ready).
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft PR #353 open; mobile performance needs on-device measurements.
- Lake sweep/contract pay map 3 values until P04.
- Map 3 Briar Lord first-try gate; no real Safari/iPhone/Android or human usability validation. Pending intake #262, #169.

## Opening prompt for next chat

Claude: บ้านสัตว์เลี้ยง H3 ร้านเฟอร์นิเจอร์ (ทอง ของแต่งล้วน) + ผังห้อง + ฮีโร่ในบ้านเข้าเซฟ v75 ตาม [PET_HOME_PLAN_TH](docs/design/PET_HOME_PLAN_TH.md) (OD-64) หรือส่ง/นำเข้า ART-PET-HOME-002 ชุด B–D
