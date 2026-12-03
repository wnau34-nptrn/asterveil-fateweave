# Current state — updated 2026-12-02 (SFX intake; save v74)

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
- Hero life: code breath/barrier/turn light/sparkles/slump (#376). Drawn victory cheers (LIFE-001): Aegis R3, Eira R3b, Seren R3 (#380) and Lyra R4 (#382), owner “อนุมัติ” 2026-11-27; small optional `<sheet>_victory` atlases. Aegis idle loop warped from the seed (W1b, #381, owner “อนุมัติ”); Lyra/Eira/Seren idle loops warped from their shipped frame 0 (W1c, optional `<sheet>_idle` atlases), owner “อนุมัติ” 2026-12-03 ([clips](docs/validation/hero-life-2026-11-27/w1c-trio-idle/README_TH.md)). Lio/Kael/Wynne/Astrid (W1d, “อนุมัติ”) and Mira/Garran/Brann/Sefa/Toma/Corin/Cerise (W1e, “ไม่ดูคลิป อนุมัติเลย”) the same way 2026-12-03 ([W1d](docs/validation/hero-life-2026-11-27/w1d-idle/README_TH.md), [W1e](docs/validation/hero-life-2026-11-27/w1e-idle/README_TH.md)); every hero now has a drawn idle. LIFE-002 R7 victory cheers: Garran/Brann/Sefa in game (owner “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้” 2026-12-03, [clips](docs/validation/hero-life-2026-11-27/life002-r7/README_TH.md)); Mira/Toma/Corin/Cerise wait for Codex R8 (#384, brief “ชุด 2 R8”). Lio R1 is in game (#385). Owner approved Kael R4b, Wynne R4 and Astrid R5 motion on 2026-11-29 after the [390 px clips](docs/validation/hero-life-2026-11-27/life002-trial/README_TH.md) (PR #405). [Validation](docs/validation/hero-life-2026-11-27/README_TH.md), [brief](docs/handoffs/CODEX-HERO-LIFE-TH.md).
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft PR #353 still open.
- Mobile performance still needs on-device measurements (walking, fog, battle entry).

- Lake sweep/contract pay map 3 values until P04.
- Map 3 Briar Lord first-try gate; no real Safari/iPhone/Android or human usability validation. Pending intake #262, #169.

## Opening prompt for next chat

Claude: [บ้านสัตว์เลี้ยงและเยี่ยมแบบเรียลไทม์](docs/design/PET_HOME_PROPOSAL_TH.md). Art queue: LIFE-002 R8 victory poses (Mira/Toma/Corin/Cerise) from Codex → intake with `build_victory.py --life002-r7`-style mode and 390 px clips;
