# Current state — updated 2026-12-02 (daily hiring board; save v74)

Keep this file short; dated history lives in `docs/handoffs/CODEX-TO-CLAUDE.md` and `docs/handoffs/archive/`.

## Game

- Working branch `feature/fateweave-initial-prototype` (not `main`); Pages https://wnau34-nptrn.github.io/asterveil-fateweave/ via `pages.yml` (runs the Chromium suite before deploy).
- Save **v74** (daily hiring board; v73 PET-7 pet assist tiers; v72 PET-4 pet assist in battle; v71 PET-1 pet book + run pet; v70–69 mine progress; v68 map 4 tide/notes/journal and camp cap). Phaser/TypeScript/Vite, 1–5 field units, camp Lv/EXP, reserve 3→4→5, carry≤10, fatigue, presets. 15 classes×1 active character; thiran/wila parked. P09 server authority + ledger (`?server=off` for local).
- Hiring costs 40 gold. The board rotates at 06:00 in the game calendar. Paid rerolls cost 15 then 30 gold, twice per day. Returns preserve the board.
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

- Daily hiring board draft on `fix/daily-hiring-board`. Save parsing and game activation are pending.

- Map 4 mobile HUD and high-tide recovery shipped in [#406](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/406).
- Eira staff framing fix on `fix/eira-staff-framing`. Restored original staff pixels for the full-body character art and five battle idle aliases.

- Pets OD-63 (2026-11-28 “ตามคำแนะนำ”): plan [PET_SYSTEM_ANALYSIS_TH](docs/design/PET_SYSTEM_ANALYSIS_TH.md). PET-1..3c done; owner “อนุมัติ” the PET-3c visuals.
- **PET-4/5 done** (save v72): round-end assist (rounds 3, 6, 9 …; owner “ไม่อยากให้สกิลของสัตว์เลี้ยงไปผูกติดกันสกิลของตัวละคร”), presentation; [PET4_SIM](docs/validation/pets/PET4_SIM.md) help below the 3–5% goal. Owner 2026-11-29: “อนุมัติ [คลิป PET-5](docs/validation/pets/pet5/README_TH.md)”.
- **PET-6 merged ([#403](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/403))** (no save shape change, World Boss encounters +1): food 15 gold a bag (Lv n→n+1 = n bags), spare egg shards = free food, pet level ≤ camp level ÷ 3, `feedPet` with ledger receipts `pet:feed:<kind>:<fed>`, 1 egg shard per elite on maps 4–5 (`pet:shards:<n>`), World Boss brings the chosen pet and its own strikes are not counted. [PET6_SIM](docs/validation/pets/PET6_SIM.md): feeding to the cap (Lv6 at camp Lv19) costs 225 gold, sim skills/hire gold −18%, completed runs unchanged; numbers kept as drafts. Owner 2026-11-29: “นกฮูกจะเก็บท่าเร่งคูลดาวน์ไว้”.
- **PET-7 merged ([#404](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/404))**: Lv5/Lv10 steps for all six pets, approved fox HP bonus and follow-up bite, owl hasten retained. Encounter version +1 when a pet joins. Save v73 restarts pre-v73 battles with Lv5+ pets. [Simulation](docs/validation/pets/PET7_SIM.md).
- Hero life: code breath/barrier/turn light/sparkles/slump (#376). Drawn victory cheers (LIFE-001): Aegis R3, Eira R3b, Seren R3 (#380) and Lyra R4 (#382), owner “อนุมัติ” 2026-11-27; small optional `<sheet>_victory` atlases. Aegis idle loop warped from the seed (W1b, #381, owner “อนุมัติ”); Lyra/Eira/Seren idle by the same tool next. LIFE-002 (victory for the other 11; Odran/Isolde parked) prompt sent to Codex. [Validation](docs/validation/hero-life-2026-11-27/README_TH.md), [brief](docs/handoffs/CODEX-HERO-LIFE-TH.md).
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft PR #353 still open.
- Mobile performance still needs on-device measurements (walking, fog, battle entry).

- Lake sweep/contract pay map 3 values until P04.
- Map 3 Briar Lord first-try gate; no real Safari/iPhone/Android or human usability validation. Pending intake #262, #169.

## Opening prompt for next chat

Continue the owner-selected task on `feature/fateweave-initial-prototype`. Open art tasks: LIFE-002 and Lyra/Eira/Seren warped idle.
