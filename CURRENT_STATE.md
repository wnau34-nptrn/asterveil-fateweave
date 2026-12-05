# Current state — updated 2026-12-05 (TOWER-3 art, personal branches; save v77)

Keep this file short; dated history lives in `docs/handoffs/CODEX-TO-CLAUDE.md` and `docs/handoffs/archive/`.

## Game

- Working branch `feature/fateweave-initial-prototype` (not `main`); Pages https://wnau34-nptrn.github.io/asterveil-fateweave/ via `pages.yml` (runs the Chromium suite before deploy).
- Save **v77** (TOWER-1 tower book `tower`; v76 pet home backdrop; v75 pet home furniture/layout; v74 daily hiring board; v73 PET-7 pet assist tiers; v72 PET-4 pet assist in battle; v71 PET-1 pet book + run pet; v70–69 mine progress; v68 map 4 tide/notes/journal and camp cap). Phaser/TypeScript/Vite, 1–5 field units, camp Lv/EXP, reserve 3→4→5, carry≤10, fatigue, presets. 15 classes×1 active character; thiran/wila parked. P09 server authority + ledger (`?server=off` for local).
- Hiring 40 gold. Board resets at 06:00. Daily rerolls 15/30 gold. Returns preserve the board.
- Shared painted item art. Battle pets occupy a vacant allied slot.
- SFX: CC0 clips for every cue (#413, owner approved 2026-12-02).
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

- Pets (OD-63/64), hero life, pet home/rest tent and forge batch UX: done; notes moved to [archive/2026-12-04](docs/handoffs/archive/2026-12-04/CURRENT_STATE-moved.md).
- **Personal branches (OD-29, 2026-12-04 “อนุมัติทำตามที่คุณแนะนำ”)**: all 17 trees now have p1–p4; the ten originals got theirs ([spec](docs/design/PERSONAL_BRANCHES_TH.md), [validation](docs/validation/personal-branches/README_TH.md)); no save change; numbers draft; 390px tree pages and play feel not yet checked.
- **Tower of Fate (OD-65, 2026-12-04 “ตามที่คุณแนะนำทั้งหมด”)**: TOWER-1 done — rules `core/world/tower.ts`, floors 1–10 `content/world/tower.ts` (draft numbers), save v77, commands `towerStart`/`towerBattle`/`towerRestart`, ledger `tower:main:<floor>`; screens done in TOWER-2 (gate `#tower-gate` in the camp, `ui/tower-panel.ts`, battle `kind: 'tower'`, no AUTO, give-up = loss). [Plan](docs/design/TOWER_PLAN_TH.md) · [validation + sim](docs/validation/tower/README_TH.md). TOWER-3 art in game (ART-WORLD-TOWER-001 R1, owner 2026-12-05 “ตามที่แนะนำ อนุมัติ”). Next TOWER-4 (floors 11–30) waits for maps 6/8.
- **Saint rework (OD-66, 2026-12-05 “ไม่เอาละ ขอเอาตามข้อเสนอแรกของคุณแบบไม่แหวกละกัน”)**: Corin's six skills each get their own job ([spec](docs/design/SAINT_REWORK_TH.md)); not in game yet. Last Light: short cheat-death until Corin's next turn (the cleanse option was dropped — foes put no debuffs on heroes); owner approved (“อนุมัติ”). Next: implement in two stages (Opus).
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft #353 open; needs on-device measurements.
- Lake sweep/contract pay map 3 values until P04.
- Map 3 Briar Lord first-try gate; no real Safari/iPhone/Android or human usability validation. Pending intake #262, #169.

## Opening prompt for next chat

Claude (Opus lays structure, Sonnet may finish): ทำเอฟเฟกต์ฝ่ายเราในศึกตาม [handoff ภาพฉากต่อสู้](docs/validation/battle-art-direction/README_TH.md) — วงเทิร์น โล่แตกที่จุดรับแรง และเส้นแสงแบ่งแรงใจของคอริน แล้วจังหวะ Rift Gathering → Cataclysm ชั้น 10 ของหอ (ป้าย “เป้าถัดไป” เสร็จแล้ว [next-target](docs/validation/next-target/README_TH.md)); อ่าน CLAUDE.md, CURRENT_STATE.md, `docs/design/SYSTEMS_REFERENCE.md` (VFX) และ skill `fateweave-art-intake` ก่อน; ผูกกับ event จริง ไม่แก้กฎ/เซฟ/เวลา; คลิป 390px ให้เจ้าของดูก่อน merge
