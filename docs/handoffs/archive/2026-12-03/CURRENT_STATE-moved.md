# Lines moved verbatim from CURRENT_STATE.md — 2026-12-03

## Open items

- **PET-4/5 done** (save v72): round-end assist (rounds 3, 6, 9 …; owner “ไม่อยากให้สกิลของสัตว์เลี้ยงไปผูกติดกันสกิลของตัวละคร”), presentation; [PET4_SIM](docs/validation/pets/PET4_SIM.md) help below the 3–5% goal. Owner 2026-11-29: “อนุมัติ [คลิป PET-5](docs/validation/pets/pet5/README_TH.md)”.
- **PET-6 merged ([#403](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/403))** (no save shape change, World Boss encounters +1): food 15 gold a bag (Lv n→n+1 = n bags), spare egg shards = free food, pet level ≤ camp level ÷ 3, `feedPet` with ledger receipts `pet:feed:<kind>:<fed>`, 1 egg shard per elite on maps 4–5 (`pet:shards:<n>`), World Boss brings the chosen pet and its own strikes are not counted. [PET6_SIM](docs/validation/pets/PET6_SIM.md): feeding to the cap (Lv6 at camp Lv19) costs 225 gold, sim skills/hire gold −18%, completed runs unchanged; numbers kept as drafts. Owner 2026-11-29: “นกฮูกจะเก็บท่าเร่งคูลดาวน์ไว้”.

## Moved 2026-12-03 (pet home H1)

- Hero life: code breath/barrier/turn light/sparkles/slump (#376). Drawn victory cheers (LIFE-001): Aegis R3, Eira R3b, Seren R3 (#380) and Lyra R4 (#382), owner “อนุมัติ” 2026-11-27; small optional `<sheet>_victory` atlases. Aegis idle loop warped from the seed (W1b, #381, owner “อนุมัติ”); Lyra/Eira/Seren idle loops warped from their shipped frame 0 (W1c, optional `<sheet>_idle` atlases), owner “อนุมัติ” 2026-12-03 ([clips](docs/validation/hero-life-2026-11-27/w1c-trio-idle/README_TH.md)). Lio/Kael/Wynne/Astrid (W1d, “อนุมัติ”) and Mira/Garran/Brann/Sefa/Toma/Corin/Cerise (W1e, “ไม่ดูคลิป อนุมัติเลย”) the same way 2026-12-03 ([W1d](docs/validation/hero-life-2026-11-27/w1d-idle/README_TH.md), [W1e](docs/validation/hero-life-2026-11-27/w1e-idle/README_TH.md)); every hero now has a drawn idle. LIFE-002 art draft #384 has 4/11 candidates. Lio R1 is in game (#385). Owner approved Kael R4b, Wynne R4 and Astrid R5 motion on 2026-11-29 after the [390 px clips](docs/validation/hero-life-2026-11-27/life002-trial/README_TH.md) (PR #405). [Validation](docs/validation/hero-life-2026-11-27/README_TH.md), [brief](docs/handoffs/CODEX-HERO-LIFE-TH.md).

## Moved 2026-12-03 (pet home H3)

- Hero life: code breath/barrier/turn light/sparkles/slump (#376). Every hero has a warped drawn idle (W1b–W1e, owner-approved 2026-11-27…12-03, [W1e](docs/validation/hero-life-2026-11-27/w1e-idle/README_TH.md)). Drawn victory cheers in game: Aegis, Eira, Seren, Lyra, Lio, Kael, Wynne, Astrid, Garran/Brann/Sefa (R7, owner “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้”, [clips](docs/validation/hero-life-2026-11-27/life002-r7/README_TH.md)) and Mira/Toma/Corin/Cerise (R8, owner “อนุมัติทั้ง 4 ตัว เอาเข้าเกม”, [clips](docs/validation/hero-life-2026-11-27/life002-r8/README_TH.md)): every active hero has a drawn victory cheer. [Validation](docs/validation/hero-life-2026-11-27/README_TH.md), [brief](docs/handoffs/CODEX-HERO-LIFE-TH.md), [history](docs/handoffs/archive/2026-12-03/CURRENT_STATE-hero-life.md).


## Moved 2026-12-03 (rest tent task)

- **Pet home** ([plan](docs/design/PET_HOME_PLAN_TH.md), OD-64): H1–H5 done — den opens a portrait home (walk/sit/cheer, pets with moods, hero pick), Codex room + set A hero art, furniture shop + grid layout (save v75), H4 visits from the friends tab + guestbook (D1 0008), **H5 live room**: `HomeRoom` Durable Object (hibernation, migration v5, switch `PET_HOME=on` in dev) — owner + ≤4 mutual-friend guests see each other walk/sit/cheer, pets walk a shared seeded route, 5th guest refused with reason, dropped connection keeps its id 8 s ([390 px](docs/validation/pets/pet-home/README_TH.md)). Next: ART-PET-HOME-002 sets B–D, ART-PET-HOME-003 furniture.
