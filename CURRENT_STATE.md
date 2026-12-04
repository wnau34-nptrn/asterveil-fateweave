# Current state — updated 2026-12-04 (forge room; save v76)

Keep this file short; dated history lives in `docs/handoffs/CODEX-TO-CLAUDE.md` and `docs/handoffs/archive/`.

## Game

- Working branch `feature/fateweave-initial-prototype` (not `main`); Pages https://wnau34-nptrn.github.io/asterveil-fateweave/ via `pages.yml` (runs the Chromium suite before deploy).
- Save **v76** (pet home backdrop; v75 pet home furniture/layout; v74 daily hiring board; v73 PET-7 pet assist tiers; v72 PET-4 pet assist in battle; v71 PET-1 pet book + run pet; v70–69 mine progress; v68 map 4 tide/notes/journal and camp cap). Phaser/TypeScript/Vite, 1–5 field units, camp Lv/EXP, reserve 3→4→5, carry≤10, fatigue, presets. 15 classes×1 active character; thiran/wila parked. P09 server authority + ledger (`?server=off` for local).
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

- Pets OD-63: [plan](docs/design/PET_SYSTEM_ANALYSIS_TH.md); PET-1..3c done, owner “อนุมัติ” visuals.
- PET-4..7 done (v72 assist, #403 feeding, #404 Lv steps; [sim](docs/validation/pets/PET7_SIM.md)).
- Hero life: drawn idle + victory cheer for every active hero (LIFE-001/002).
- **Pet home** ([plan](docs/design/PET_HOME_PLAN_TH.md), OD-64): H1–H5 done (room, hero art sets A–D for 11 heroes, furniture shop/grid v75, visits + guestbook, H5 live room `HomeRoom`, `PET_HOME=on` in dev); backdrops bought with gold (v76, CSS tones until art). Briefs to copy to Codex: 003 furniture/icons ([§36](docs/handoffs/CODEX-ART-QUEUE-TH.md)), 004 three moods ([§37](docs/handoffs/CODEX-ART-QUEUE-TH.md)), [005](docs/handoffs/CODEX-TENT-ROOM-TH.md) five new themes.
- **Rest tent** (owner 2026-12-03): pet home renamed “เต็นท์พัก” (UI text only); camp entrance = SVG doorway at the middle tent banner, sign “ทางเข้า”; inside may be any theme. Door art brief [006](docs/handoffs/CODEX-TENT-DOOR-TH.md) (not sent).
- **Forge room** (owner 2026-12-04 “อยากให้หน้าโรงตีเหล็ก โรงอัพเกรดเป็นแบบหน้าเต้นท์ด้วยอ่ะ”): the forge opens as a full-screen room like the rest tent (`src/ui/forge-room.ts`; HUD ตีบวก/เลเวล/สร้าง/รีไซเคิล/งานทั้งหมด, panel slides up, ✕ folds). UI only. Assumption: “โรงอัปเกรด” = the same smith building (gear upgrades), not star upgrade. CSS stand-in backdrop until [ART-FORGE-ROOM-001](docs/handoffs/CODEX-FORGE-ROOM-TH.md) (not sent). [Plan](docs/design/FORGE_ROOM_PLAN_TH.md).
- Auto battle (OD-62): random battles + World Boss, device stop-HP/skill settings; numbers draft. [Validation](docs/validation/auto-battle/README_TH.md).

- Map 5 (OD-60): complete in game (save v70, giant tuned, art #357–#371, side events #366; owner approved). [Validation](docs/validation/map5-mine/README_TH.md).

- Game Feel Draft #353 open; lake sweep pays map 3 values until P04; no real-device validation. Pending intake #262, #169.

## Opening prompt for next chat

Claude: เมื่อ Codex ส่ง `incoming/ART-FORGE-ROOM-001/` (ห้องโรงตีเหล็ก R1/R2 + ไอคอน HUD) หรือ `incoming/ART-PET-HOME-003/` ให้นำเข้าตาม skill fateweave-art-intake (forge: WebP lossless `public/assets/forge/`, ใส่ `FORGE_ROOM_ART` ใน `src/ui/forge-room.ts`, ถ่าย 390px แผงเปิด/พับให้เจ้าของเลือก); ถ้าเจ้าของบอกว่า “โรงอัปเกรด” หมายถึงหน้าอัปดาว ให้ทำห้องแบบเดียวกันให้หน้านั้น; ห้องสด H5 ยังไม่ได้ลองบน Cloudflare จริงด้วยสองเครื่อง
