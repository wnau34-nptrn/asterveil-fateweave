# คิวงานภาพสำหรับ Codex (ร่าง 2026-10-21)

ส่งให้ Codex ได้ทันทีโดยไม่ต้องรอโค้ด แต่ละงานคัดลอกเฉพาะกล่อง prompt ของงานนั้นไปวางใน Codex ได้เลย งานที่มีเงื่อนไขระบุไว้ในคอลัมน์ "เริ่มได้เมื่อ" แผนใหญ่อยู่ที่ `docs/MASTER_PLAN_TH.md`

| ลำดับ | งาน | ใช้กับ (รุ่นในแผนใหญ่) | เริ่มได้เมื่อ |
|---|---|---|---|
| 1 | ART-UI-MODERN-001 mockup UI ทั้งเกม | A7 UI | ทันที (สำคัญที่สุด) |
| 2 | ART-VFX-BOLT-001 ภาพชั้นเอฟเฟกต์ Bolt | A8 FX | เจ้าของให้ Bolt ผ่าน ใส่ในเกมแล้ว 2026-10-22 (แก้กรอบดำใน cast_thread) |
| 3 | ART-SKILL-ICON-001 ไอคอนสกิลแบบวาด 30 สกิล | A6 ต้นไม้, A7 | รอบแก้ 3R ได้รับและเจ้าของอนุมัติ 2026-10-22 ใช้ในเกมแล้ว |
| 4 | ART-UI-ICONS-002 ไอคอนค่าสถานะและแท็บ | A7 | ได้รับแล้วและใช้ในเกมแล้ว 2026-10-22 |
| 5 | ART-CHAR-BOSS-RUINS-001 บอสแมพ 1 | A แมพ 1 | เจ้าของอนุมัติ ใส่ในเกมแล้ว 2026-10-22 |
| 6 | ART-UI-PROGRESS-001 ไอคอนตำรา แก่นรอยแยก เศษดาว เหรียญเกียรติยศ กรอบดาวชะตา | A6, B | ได้รับ 2026-10-22 รอระบบตำรา/ดาวชะตา — สถานะ 2026-10-28: ภาพอ้างอิง merge เข้า incoming แล้ว 2026-10-28 (PR42) ยังไม่นำเข้าเกม |
| 7 | ART-WORLD-KEYART-001 ภาพหลักแผนที่ 2 และ 4–10 (concept) | A5, B, C | concept อนุมัติ 2026-10-22 → ทำต่อข้อ 14, 16 — สถานะ 2026-10-28: merge เข้า incoming แล้ว 2026-10-28 (PR46) |
| 8 | ART-CHAR-BOSS-CH1-001 concept บอสบทที่ 1 | B, C | concept อนุมัติ 2026-10-22 → ภาพจริงข้อ 17 — สถานะ 2026-10-28: merge เข้า incoming แล้ว 2026-10-28 (PR45) |
| 9 | ART-PET-001 concept สัตว์เลี้ยง 6 ชนิด | B | concept อนุมัติ 2026-10-22 → ภาพจริงข้อ 18 — สถานะ 2026-10-28: merge เข้า incoming แล้ว 2026-10-28 (PR43) |
| 10 | ART-UI-RUNE-001 ไอคอนรูน 12 แบบ | B | ยังไม่ได้รับ — สถานะ 2026-10-28: เจ้าของอนุมัติภาพแล้ว merge เข้า incoming (PR48) ต่อเข้า runtime พร้อมระบบรูน P07 |
| 11 | ART-CHAR-RIVAL-001 ผู้บัญชาการคู่แข่งลานประลอง 6 คน | B PvP | ยังไม่ได้รับ — สถานะ 2026-10-28: เจ้าของอนุมัติภาพแล้ว merge เข้า incoming (PR47) ต่อเข้า runtime พร้อมลานประลอง P07 |
| 12 | ART-WORLD-TOWER-001 หอคอยแห่งชะตา (ฉากต่อสู้ + ไอคอนชั้น) | C | ได้รับ PR #448 · เจ้าของเลือก R1 2026-12-05 · นำเข้าเกมแล้ว |
| 13 | ART-CHAR-FOES-002 ศัตรูชุดใหม่ 9 ตัวสำหรับศึก 4 ต่อ 4 (แมพ 1 เป็นสไลม์/ค้างคาวหน้าตาอ่อน + องครักษ์อสูร อสูรส่งพลัง) | A7 ขั้นที่ 2 | ทันที (เจ้าของอนุมัติ 2026-10-22) |
| 14 | ART-WORLD-BATTLE-BG-001 ฉากหลังศึกแมพ 2 ป่าทึบ และแมพ 3 แนวรอยแยก | A | ทันที |
| 15 | ART-SKILL-ICON-002 ไอคอนวาด "โจมตี" | A7 | ทันที |
| 16 | ART-WORLD-TILES-002 ชุดช่องแผนที่ป่าทึบ (แมพ 2) จาก concept ที่อนุมัติ | A | ทันที |
| 17 | ART-CHAR-BOSS-CH1-002 ภาพจริงบอสแมพ 4–10 + วาร์กอธ 2 ร่าง จาก concept ที่อนุมัติ | B, C | ทันที — สถานะ 2026-10-28: ได้รับแล้ว (PR53 เปิดค้าง) รอระบบรุ่น B/C |
| 18 | ART-PET-002 ภาพจริงสัตว์เลี้ยง 6 ตัว จาก concept ที่อนุมัติ | B | ทันที — สถานะ 2026-10-28: ได้รับแล้ว (PR55 เปิดค้าง) รอระบบสัตว์เลี้ยงรุ่น B |
| 19 | ART-VFX-EXEC-WARD-001 ภาพชั้นเอฟเฟกต์ Execute และ Ward | A8 | ทันที (เจ้าของให้ Bolt ผ่าน 2026-10-22) |
| 20 | ART-WORLD-CH1-MAP-001 แผนที่ภาพรวมบทที่ 1 (หน้าเลือกแผนที่) | A | ทันที (เจ้าของอนุมัติ 2026-10-22) |
| 21 | ART-WORLD-MAP-001 concept แผนที่โลกแอสเตอร์เวล | C | ได้รับ 2026-10-22 เจ้าของผ่านเป็นทิศทาง (ภาพจริงรุ่น C: ตำแหน่ง 10 แห่งของภูมิภาค 1 ตรงกับแผนที่บท 1, ลดความจัดของสี, ภาพแนวตั้งเห็นทั้งทวีป) — สถานะ 2026-10-28: merge เข้า incoming แล้ว 2026-10-28 (PR57) |
| 22 | ART-VFX-FORGE-STRIKE-001 เอฟเฟกต์ค้อนตีอุปกรณ์ตอนตีบวก/เพิ่ม Lv (แทนค้อนโค้ดวาดชั่วคราว) | A7 | ทันที (เจ้าของว่าของชั่วคราวไม่สวย 2026-10-22) |
| 23 | ART-SKILL-ICON-003 ไอคอนวาดสกิลต้นไม้ใหญ่ 27 สกิล (รุ่น A 15 + ทหารรับจ้าง 4 อาชีพ 12) | A6, A7 | ทันที (เพิ่ม 2026-10-23) |
| 24 | ART-UI-EQUIP-002 ภาพอุปกรณ์หลายแบบ (ตามชุดและความหายาก) + ต่อเข้าเกม | A7 | ทันที — prompt อยู่ใน `docs/handoffs/CLAUDE-TO-CODEX-DEV-TH.md` ข้อ C7 — สถานะ 2026-10-28: นำเข้าเกมแล้ว PR62 merge `a213a23` (atlas 10×9 รวมอาวุธ C12 สี่ตัวแบบภาพเดียว) |
| 25 | ART-UNIT-ANIMATION-A3-001 แอนิเมชันเซเรน + เห็ดหมอผีกลวง (W1) | แผนแอนิเมชัน+VFX | ส่ง Codex แล้ว 2026-10-28 — prompt ใน `docs/design/ANIMATION_VFX_COMPLETION_PLAN_TH.md` §5 |
| 26 | ART-VFX-ARCANE-SEAL-001 VFX ตระกูล C5.7 ผนึกอาคม: mark/sigil/storm/dispel (W1) | แผนแอนิเมชัน+VFX | ส่ง Codex แล้ว 2026-10-28 — prompt ใน `docs/design/ANIMATION_VFX_COMPLETION_PLAN_TH.md` §5 |
| 27 | ART-UNIT-ANIMATION-A4-001 แอนิเมชันมิร่า + โทมะ, สไลม์ 2 ชนิด + ค้างคาวซาก (W2) | แผนแอนิเมชัน+VFX | หลัง Codex ส่ง W1 — prompt ใน `docs/design/ANIMATION_VFX_COMPLETION_PLAN_TH.md` §6 |
| 28 | ART-UNIT-ANIMATION-A2-002 วาดท่าอัศวิน Aegis ใหม่ 25 ท่าให้สัดส่วนหัว/ตัวตรงกับ idle (แก้หัวโตกระโดด) | แก้คุณภาพ A2 | ส่ง Codex แล้ว (เจ้าของสั่ง 2026-10-29) **ก่อน W4–W8** — brief และ prompt ใน `docs/handoffs/CODEX-AEGIS-ANATOMY-REDRAW-TH.md`; ระหว่างรอ เกมพักเฟรม A2 ของ Aegis ไว้ |
| 29 | ART-CHAR-REDESIGN-001 ออกแบบโอดราน (นักบุญรบ) และอิโซลด์ (นักเต้นรำ) ใหม่แบบเดียวต่อตัว ไม่ซ้ำคอริน/เซรีส → แล้ว ART-UNIT-ANIMATION-A7-003 ชุดท่าใหม่ | C12, A7 | ทันที (เจ้าของสั่ง 2026-10-30) |
| 31 | ART-UI-POTION-CALM-001 ภาพวาดยาฟื้นความเหนื่อย `calm` (แทนไอคอนเส้น P02) | P02 UI | เขียน prompt แล้ว 2026-11-04 — `docs/handoffs/CODEX-ART-POTION-CALM-TH.md` (ตรวจคลังภาพ 2026-11-04: ภาพเดียวที่เกมขาดจริง) |
| 33 | ART-CHAR-CLASS-NEW-003 แก้สัดส่วนเคล (หัวจริงเล็ก ~105–115px เพราะวัดจากยอดมวยผม) | ก่อน A12 ส่วนเคล | เขียน prompt แล้ว 2026-11-04 — `docs/handoffs/CODEX-KAEL-SCALE-FIX-TH.md` |
| 32 | ART-UNIT-ANIMATION-A12-001 ชุดท่าต่อสู้ เคล/วินน์/แอสทริด (22 แถบ, seed = ART-CHAR-CLASS-NEW-002) | P03 อาชีพใหม่ | เขียน prompt แล้ว 2026-11-04 — `docs/handoffs/CODEX-A12-NEW-CLASSES-TH.md`; ภาพนิ่ง seed ยังรอเจ้าของยืนยัน |
| 34 | ART-MAP5-EVENTS-001 เครื่องหมายเหตุการณ์ข้างทางแผนที่ 5 เหมืองผลึกร้าง 4 ชิ้น (คนงานติดอยู่, รถแร่ทิ้งไว้, สายแร่สด, พ่อค้าแร่) | OD-60 แผนที่ 5 | Codex ส่งแล้ว PR #371 (2026-11-27) · นำเข้าเกมแล้ว (trapped R1, ตามคำสั่งเจ้าของ) เจ้าของอนุมัติ 2026-11-27 (“อนุมัติ นำเข้าเกมได้”) หลังดูภาพ 390px |

**งานภาพที่เกมยังขาด (ตรวจ 2026-10-22) — เจ้าของอนุมัติให้สั่งทั้งหมด ได้เป็นข้อ 13–19 แล้ว:**
- ศัตรูที่ยังไม่มีภาพ (ตอนนี้ใช้ภาพสำรอง): องครักษ์อสูร (ศึกแรก), อสูรส่งพลัง (ศึกเงาล่าแนวหลัง)
- ฉากหลังศึกต่อแมพ: ตอนนี้ทุกแมพใช้ฉากซากปรักหักพังภาพเดียว (ต้องมีป่าทึบ แนวรอยแยก และแมพถัดไป)
- ศัตรูชุดใหม่สำหรับศึก 4 ต่อ 4 (A7 ขั้นที่ 2) ให้แต่ละแมพมีศัตรูหลากหลายขึ้น
- ไอคอนวาดของปุ่ม "โจมตี" ให้เข้าชุดกับไอคอนสกิลวาด
- ภาพชั้นเอฟเฟกต์ Execute และ Ward (หลังเจ้าของตรวจ Bolt)
- ภาพจริงสำหรับใช้ในเกมหลังเจ้าของเลือก concept: บอสแมพ 4–10, สัตว์เลี้ยง, ชุด tile แผนที่ใหม่

กติการ่วมของทุกงาน: ทำใน branch `art/<task-id-ตัวเล็ก>` จาก `feature/fateweave-initial-prototype`, ใส่ไฟล์เฉพาะใน `incoming/<TASK-ID>/`, ห้ามแก้ `src/`, `tests/`, `public/`, `.github/` และภาพที่ใช้งานอยู่, เปิด PR เข้า `feature/fateweave-initial-prototype` แต่ห้าม merge เอง (Claude ตรวจรับแล้วนำเข้าเอง)

---

## 1. ART-UI-MODERN-001 — mockup UI ทั้งเกม

```text
CODEX HANDOFF — ART-UI-MODERN-001
Asterveil · Fateweave: modern game UI mockups (whole game)

You are the UI art director for Asterveil · Fateweave, a Thai-language, mobile-first 2D fantasy JRPG for the browser (Phaser 4 + DOM HUD). The owner says the current UI "looks like a text game", especially the equipment screen. Produce mockup boards that redesign the main screens into a modern mobile game UI. Claude will rebuild the screens in DOM/CSS from your boards, so they are a design reference, not runtime assets.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-ui-modern-001. Add files only under incoming/ART-UI-MODERN-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it.

READ FIRST (style lock; do not modify)
- docs/MASTER_PLAN_TH.md section 4 (UI principles and screen order).
- incoming/ART-UI-WORLD-001/STYLE_GUIDE.md and src/ui/tokens.css: the "Luminous Veil" navy-glass palette, Kanit / Noto Sans Thai fonts.
- public/assets/art/units.webp, units_mercs.webp, portraits*.webp: the characters (heroic chibi). Use them as they are; do not redesign characters.
- public/assets/ui/equip/*.webp: painted gear, potion and set emblem art.
- Run the game (npm ci && npm run dev) or read tests/browser/character.spec.ts, forge-refund.spec.ts, shared-equipment.spec.ts to see today's screens: character sheet (overview / equipment / skills / talents tabs), forge, lobby, map HUD, battle HUD, expedition summary.

PROBLEMS TO SOLVE
- Screens are tables and lines of text; web-style dropdowns; every label has the same weight.
- Important things (the character, worn gear, power) are not more prominent than secondary details.
- Comparison is a before/after table instead of a glanceable delta.

DESIGN PRINCIPLES
1. Icon + number instead of sentences (e.g. heart icon 102, shield icon 3%). Long explanations move behind an (i) button or long-press.
2. Picture before text: the character full-body in the centre, six gear slots around it (paper doll: weapon, head, body, gloves, boots, charm).
3. Compare with colour: green ▲ / red ▼ deltas next to numbers.
4. Item tiles glow by rarity (common, uncommon, rare, epic, legendary). The glow/frame is drawn by code, so show it as a simple coloured frame + glow, never painted into item art.
5. One component set for the whole game: primary/secondary/icon buttons, cards, icon tab bar, stat chips, item tiles, bottom sheet, toast, confirm dialog, filter chips (no dropdowns), currency pills.
6. Text: buttons at most 2 Thai words; a skill description one line plus its key numbers.
7. All touch targets at least 44 CSS px; nothing important within the top safe area (iPhone notch) or the bottom 16 px.

DELIVERABLES (PNG, opaque is fine, 2x scale)
Phone boards at 390x844 CSS px (export 780x1688), one screen per board:
  01_character_equipment.png  paper doll + item grid + selected item card with compare deltas and Wear/Remove
  02_item_detail_compare.png   bottom sheet: item card (art, rarity, level, +, set), main stat, affixes with quality bars, compare vs worn, actions (wear, forge, lock)
  03_character_overview.png    hero art, level/EXP ring, stars, 6–8 key stats as chips, role tags
  04_skill_tree.png            one big tree per class: 3 branches x 4 tiers, node types (active skill = round, skill modifier = diamond, passive = small square, capstone = large crest), 3 equipped-skill slots at the bottom, points counter
  05_forge.png                 item in the centre, tabs as icons (enhance, level, fuse, craft, transfer, recycle), before→after chips, cost as icon pills, one big confirm button
  06_lobby_hub.png             the camp scene with NPC hotspots, bottom navigation with icons, currency pills, depart button with the chosen map
  07_map_hud.png               tile map with floating HUD (zone/danger capsule, party row, objective chip, D-pad, context action, bag)
  08_battle_hud.png            SPD queue band, enemy intent, party HP cards, 4 skill buttons with painted icons and cooldown state
  09_rewards_summary.png       expedition summary: rewards revealed as cards, EXP bars filling, new items glowing
  10_hire_board.png            hiring / recruit board as character cards
One PC board at 1366x768 (export 2732x1536) for 01_character_equipment.
  components_sheet.png         all components with states (default, pressed, disabled, selected), rarity frames, stat chips, tabs, sheet, toast
Also: NOTES.md (decisions, colour tokens used, font sizes, spacing scale, what to animate), and a short README listing every board.

CONSTRAINTS
- Thai text must be real readable Thai. Use these labels: เลือด, พลังโจมตี, พลังเสริม, SPD, เกราะ, ต้านพลังงาน, ดูดเลือด, โล่เริ่มศึก, ฟื้นฟูระหว่างเดิน, โชค; tabs ภาพรวม / อุปกรณ์ / สกิล / ต้นไม้; buttons สวมใส่, ถอด, ตีบวก, ยืนยัน, ออกเดินทาง.
- Keep the existing characters, item art and world look. Do not invent new characters, logos or a new art style.
- Navy glass + gold/cyan accents (Luminous Veil). Modern, clean, high contrast; no skeuomorphic parchment.
- No real-money store screens in this task.
- Do not copy layouts or assets from other commercial games.

VALIDATION
- [ ] every board at the exact size; Thai text readable at 100%
- [ ] 44 px touch targets; safe areas respected
- [ ] rarity shown by frame/glow only
- [ ] same components reused across boards
- [ ] NOTES.md lists tokens, sizes and animations

RETURN
incoming/ART-UI-MODERN-001/ with the PNG boards, components_sheet.png, NOTES.md, README.md
```

## 2. ART-UI-ICONS-002 — ไอคอนค่าสถานะและแท็บ

```text
CODEX HANDOFF — ART-UI-ICONS-002
Asterveil · Fateweave: stat, tab and currency line icons

You are the icon designer for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). The UI is moving from sentences to icon + number. Produce a consistent line-icon set.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-ui-icons-002. Files only under incoming/ART-UI-ICONS-002/. Do not change src/, tests/, public/, .github/. PR into the base branch; do not merge.

READ FIRST: src/ui/svg/*.svg (the current line icons: match stroke weight, corner style, 24x24 grid), src/ui/icons.ts (how icons are used), incoming/ART-UI-WORLD-001/STYLE_GUIDE.md.

DELIVERABLES: one SVG per icon, 24x24 viewBox, stroke="currentColor", stroke-width matching the existing set, no fills except where the existing set uses them, no text.
Stats: stat-hp (heart), stat-attack (sword spark), stat-support (radiant hand/star), stat-speed (wing/arrow, SPD), stat-armour (shield plate), stat-resist (shield with veil swirl, energy resistance), stat-leech (blood drop with return arrow), stat-barrier (dome shield), stat-regen (footsteps + plus), stat-luck (four-point star / clover), stat-level (chevron badge), stat-exp (rising bar).
Tabs: tab-overview (person card), tab-gear (armour), tab-skills (lightning), tab-tree (branching tree), tab-forge (anvil), tab-bag (satchel), tab-team (three heads), tab-hire (contract scroll), tab-pet (paw), tab-map (folded map), tab-settings (gear wheel).
Actions: act-wear, act-remove, act-lock, act-unlock, act-compare, act-filter, act-sort, act-reset, act-confirm.
Plus preview.png (all icons at 16, 24, 32 px on navy #0b1730 and on white) and NOTES.md.

CONSTRAINTS: readable at 16 px; one visual language with the existing src/ui/svg set; original designs only.

RETURN: incoming/ART-UI-ICONS-002/svg/*.svg, preview.png, NOTES.md
```

## 3. ART-SKILL-ICON-001 — ไอคอนสกิลแบบวาด

```text
CODEX HANDOFF — ART-SKILL-ICON-001
Asterveil · Fateweave: painted skill icons (30 skills)

You are the 2D game asset producer for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). Skill buttons and the coming skill tree need painted skill icons instead of line icons.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-skill-icon-001. Files only under incoming/ART-SKILL-ICON-001/. Do not change src/, tests/, public/, .github/. PR into the base branch; do not merge.

READ FIRST (style lock): public/assets/ui/equip/gear_items.webp (painted item style: light from top-left, outline weight, saturation), public/assets/art/units.webp and units_mercs.webp (each class's weapon and colours), src/ui/svg/*.svg (today's skill line icons, for meaning), src/ui/th.ts (Thai skill names and descriptions), docs/combat-presentation/vfx-art-direction/README_TH.md (effect colours: Bolt sky-white/violet, Execute ivory/gold/rose, Ward pearl cyan with faint gold, Heal mint).

SKILLS (id — class — meaning)
Knight guardian: guard (shield a friend), bash (shield bash that cancels a physical attack), rally (raise allies).
Duelist tracer: mark (rose mark on a foe), execute (single finishing cut), finisher (heavy finishing blow).
Mage weaver: bolt (astral needle bolt), ward (curved light veil), sigil (rune circle).
Priest healer: heal (mint light), prayer (lasting blessing), sanctuary (holy ground).
Spear garran: brace (planted spear stance), pierce (piercing thrust through a line), spearwall (wall of spears).
Archer mira: hinder (slowing arrow), volley (rain of arrows), weakshot (weak-point shot).
Alchemist toma: acid (corroding flask), haste (speed tonic), bomb (alchemical bomb).
Scout sefa: ambush (strike from shadow), evade (afterimage dodge), backstab (dagger from behind).
Warden brann: taunt (rune challenge), slam (hammer slam), quake (ground quake).
Bard lio: valor (song of courage), mend (healing melody), finale (closing chord).

DELIVERABLES
- One PNG per skill, 256x256, transparent background, the motif centred within a 200 px circle (the game crops/frames it in a round button; leave the edge empty).
- skills_atlas.webp: all 30 in a grid of 256 px cells, same order as above, plus skills_atlas.json mapping id → cell.
- preview.png: icons at 40, 56 and 72 px on navy #0b1730, with and without a dimmed "cooldown" overlay.
- NOTES.md.

CONSTRAINTS
- No text, no numbers, no frames, no rarity colours; the button frame and cooldown are drawn by code.
- Each class reads as a family (shared palette from the character), each skill clearly different in silhouette at 40 px.
- Original designs; match the existing painted item style exactly.

RETURN: incoming/ART-SKILL-ICON-001/ (png/, skills_atlas.webp, skills_atlas.json, preview.png, NOTES.md)
```

## 3R. ART-SKILL-ICON-001-R1 — แก้ไอคอนสกิลแบบวาด + สกิลใหม่ของอัศวิน 3 ภาพ (เริ่มได้ทันที)

ผลตรวจรอบแรก (Claude, 2026-10-22): สไตล์และสีประจำอาชีพใช้ได้ แต่ภาพกินพื้นที่ราว 55% ของช่อง ทำให้เหลือราว 22px บนปุ่ม 40px และบางคู่แยกยาก (guard/rally, taunt/quake, volley/evade) และยังไม่มีสกิลใหม่ของอัศวิน 3 ตัวจากต้นไม้ใหญ่ (A6)

```text
CODEX REVISION HANDOFF — ART-SKILL-ICON-001-R1
Asterveil · Fateweave: painted skill icons, revision 1 (+3 new Knight skills)

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-skill-icon-001-r1 from the base. Files only under incoming/ART-SKILL-ICON-001-R1/. Do not change src/, tests/, public/, .github/ or the round-1 folder. PR into the base branch; do not merge.

READ FIRST: incoming/ART-SKILL-ICON-001/ on branch art/art-skill-icon-001 (round 1: png/, preview.png, prompts.json, NOTES.md). That round is the approved direction for style, light, outline and the per-class palettes.

PRESERVE
- Painted style, top-left light, dark contour, gold trim, per-class palette families, motif meanings of round 1.
- 256x256 RGBA PNGs, transparent background, no text/numbers/frames/rarity colours, original artwork.

CHANGE ONLY
1. Scale: the opaque motif must fill 75–80% of the cell (bounding box about 190–205 px), still fully inside a centred 224 px circle. Round 1 averaged about 140 px.
2. Readability at 40 px: bolder silhouette, fewer small sparks, stronger value contrast between the motif and its glow. Verify every icon at 40 px on navy #0b1730, normal and under a 61% black cooldown overlay.
3. Make these pairs clearly different at 40 px by silhouette, not only colour:
   - guard (one shield held in front of a single ally) vs rally (several small shields / a ring of shields around a group)
   - taunt (rune challenge: a glowing rune sigil and a shout-wave) vs quake (cracked ground with an upward burst)
   - volley (many arrows falling diagonally from above) vs evade (one blurred afterimage silhouette sidestepping)
4. Add three new Knight skills (royal blue/gold family):
   - challenge (ท้าดวล): one sword pointed forward at a single target marker, a gauntlet or crossed-blade challenge; reads as "you, fight me".
   - bulwark (ปราการหิน): a tower shield planted in stone, with stone blocks rising around it; heavier and more grounded than guard.
   - rouse (ปลุกพล): a raised golden banner with a mint healing glow rising from it; reads as group recovery, not resurrection.
5. sources.json: keep only file names, no absolute local paths or user names.

DELIVERABLES
- png/<id>.png for all 33 ids (the 30 of round 1 plus challenge, bulwark, rouse).
- skills_atlas.webp: 256 px cells, 6 columns, row-major; Knight first in this order: guard, bash, rally, challenge, bulwark, rouse, then the round-1 order for the other classes. skills_atlas.json maps id → cell as in round 1.
- preview.png: the round-1 layout (40/56/72 px, normal and cooldown), with the Knight row holding six icons.
- NOTES.md: what changed per item above, and the measured bounding box size per icon.

DO NOT
- Do not redesign the classes' palettes or change motifs that are not listed above beyond the scale/readability pass.
- No text, labels, numbers, frames or UI in any icon.

VALIDATION CHECKLIST
- [ ] 33 PNGs, 256x256 RGBA, real alpha, motif inside the 224 px circle
- [ ] bounding box 190–205 px for every icon (listed in NOTES.md)
- [ ] the three listed pairs are distinct at 40 px in silhouette
- [ ] new Knight icons match the Knight family of round 1
- [ ] atlas order and json mapping match exactly; sources.json has no absolute paths

RETURN: incoming/ART-SKILL-ICON-001-R1/ (png/, skills_atlas.webp, skills_atlas.json, preview.png, prompts.json, sources.json, NOTES.md)
```

## 4. ART-CHAR-BOSS-RUINS-001 — บอสแมพ 1

```text
CODEX HANDOFF — ART-CHAR-BOSS-RUINS-001
Asterveil · Fateweave: map-1 boss "Vanguard Captain" and "Vargoth Hunter"

You are the character artist for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). Map 1 "ซากชายแดน" (ruined frontier fort) ends with a new boss fight, encounter vanguard-captain: the captain of Vargoth's vanguard (หัวหน้ากองหน้า, large, front position) with a Vargoth Hunter (นักล่าเผ่าอสูร, normal, back position). Both currently use placeholder frames. Vargoth is the demon chief of the rift tribes; his vanguard attacked the fort in the prologue.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-char-boss-ruins-001. Files only under incoming/ART-CHAR-BOSS-RUINS-001/. Do not change src/, tests/, public/, .github/ or existing art. PR into the base branch; do not merge.

READ FIRST: docs/handoffs/ART-PLACEMENT-RULES.md (enemies face LEFT; frames anchored at the soles; large foes shown ~1.5x), docs/handoffs/ART-CHAR-MERC-ENEMY-001.md (the exact atlas format, frame size, portrait format and style rules to repeat), public/assets/art/units_foes.webp and portraits_foes.webp (style and format), src/content/encounters/catalog.ts (vanguardCaptain, firstClash), src/ui/story-ui.ts (prologue lore).

DESIGN
- Vanguard Captain: armoured demon officer of the rift tribes, heavy halberd or cleaver, horned helm, violet-black armour with ember-orange cracks; reads as a boss at a glance but stays heroic-chibi. Its signature move is War Cry (energy) and Crushing Blow (physical).
- Vargoth Hunter: lighter demon skirmisher with claws/knives, same tribe palette.
- Same chibi proportions, line weight, lighting and saturation as the existing foes.

DELIVERABLES (same format as ART-CHAR-MERC-ENEMY-001): two 512x512 full-body frames facing LEFT (units_ruins_boss.webp atlas + json with footY), two square bust portraits (portraits_ruins_boss.webp + json), preview.png on the ruins battle backdrop at phone scale (390x844), NOTES.md.

CONSTRAINTS: transparent background, no text, no shadow baked in (the game draws it), consistent scale with units_foes.webp, original designs.

RETURN: incoming/ART-CHAR-BOSS-RUINS-001/
```

## 5. ART-PET-001 — concept สัตว์เลี้ยง

```text
CODEX HANDOFF — ART-PET-001 (concept stage)
Asterveil · Fateweave: companion pets, 6 concepts

You are the creature designer for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). A pet system is planned: the company keeps pets; one pet joins each expedition, follows the party on the tile map, and helps in battle every few rounds (small shield, small heal, a strike on a marked foe, or a cooldown tick). Pets are small companions, not party members. This task is CONCEPTS ONLY for owner approval; production sprites come in a later task.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-pet-001. Files only under incoming/ART-PET-001/. Do not change src/, tests/, public/, .github/. PR into the base branch; do not merge.

READ FIRST: docs/MASTER_PLAN_TH.md section 3, public/assets/art/units.webp (character style and scale), public/assets/world/*.webp and incoming/ART-UI-WORLD-001/STYLE_GUIDE.md (world look), docs/handoffs/ART-PLACEMENT-RULES.md.

PETS (one per zone theme; names are working titles)
1. Meadow: a dandelion-fluff fox kit (map perk: luck) 
2. Thicket: a moss-backed piglet (map perk: finds herbs/chests)
3. Rift scar: a crystal moth (map perk: fog reveal +1)
4. Ruined fort: a little gargoyle pup (battle help: small shield)
5. Deep forest: a lantern owl (battle help: cooldown tick)
6. Rift gate: a star-veil slime (battle help: small heal)

DELIVERABLES
- concept_sheet.png (2048x1152): all six, front 3/4 view, same scale, with a tiny silhouette test at 32 px and 64 px.
- One turnaround per pet (front, side, back) at 1024x1024 each.
- scale_preview.png: each pet next to the Knight from units.webp at battle scale and on a map tile at 48 px.
- NOTES.md (palette per pet, readable features, ideas for idle/help animations).

CONSTRAINTS: heroic-chibi, cute but readable; distinct silhouettes; no text; original designs; no resemblance to known franchise creatures.

RETURN: incoming/ART-PET-001/
```

## 6. ART-VFX-BOLT-001 — ภาพชั้นเอฟเฟกต์ Bolt (ทิศทางอนุมัติแล้ว เริ่มได้ทันที)

```text
CODEX HANDOFF — ART-VFX-BOLT-001
Asterveil · Fateweave: Bolt "Astral Thread" effect-only layers

The owner approved the v1 storyboard direction on 2026-10-21 (implementation plan R03). You are the VFX artist for Asterveil · Fateweave. Produce transparent effect-only texture layers for the Mage's Bolt so Claude can animate them in Phaser from the approved storyboard.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-vfx-bolt-001. Files only under incoming/ART-VFX-BOLT-001/. Do not change src/, tests/, public/, .github/. PR into the base branch; do not merge.

READ FIRST: docs/combat-presentation/vfx-art-direction/README_TH.md (palette, layer brief, anchors, sizes, timing, things not to do) and bolt-storyboard-v1.png (shape and sequence only; never crop from it), src/game/scenes/BattleScene.ts (how effects are drawn today).

LAYERS (each a separate transparent PNG, premultiplied-safe edges, no background)
- cast_thread: thin gathering threads/petals around the staff tip, 4–6 frame flipbook, 256 px cells.
- comet_core: the bolt head, a star/needle shape, sky-white core with violet edge, 128 px, plus a 4-frame shimmer flipbook.
- tapered_wake: a short tapered tail (not a beam), 256x64, designed to be stretched 50–90 px along the travel axis.
- impact_petals: contact burst, 6–8 frame flipbook, 256 px cells, radius reads at 28–40 px on a 390 px wide screen.
- spark: 3 small spark sprites, 32 px.
- dissolve_wisps: 4–6 frame flipbook, 256 px cells.
Pack into bolt_fx.webp atlas + bolt_fx.json (frame names, sizes, pivots: cast at the staff tip, impact centred on body contact), and provide the source PNGs.

ALSO: preview_dark.png and preview_light.png (layers composited over a dark and a bright battle background at 390x844 scale) to check alpha fringes, and NOTES.md (blend mode per layer: additive only for the light core/glow, normal alpha for coloured edges; suggested scale and timing per the README table).

CONSTRAINTS: no text, no UI, no characters; no full-screen flashes; shapes tapered and intentional, not uniform circles or thick straight beams.

RETURN: incoming/ART-VFX-BOLT-001/
```

## 7. ART-UI-PROGRESS-001 — ไอคอนของพัฒนาตัวละคร

```text
CODEX HANDOFF — ART-UI-PROGRESS-001
Asterveil · Fateweave: progression material icons and star-fate frames

You are the 2D game asset producer for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). New character progression is approved: skill levels paid with "battle tomes" in three role lines, a boss material for the last skill level, star shards for stars, honour coins from the offline arena, and "star fate" ranks ★1–5 that each unlock a unique effect.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-ui-progress-001. Add files only under incoming/ART-UI-PROGRESS-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: docs/MASTER_PLAN_TH.md (A6 and B), public/assets/world/items.webp + src/content/world/items.json and public/assets/ui/equip/*.webp (painted item style to match exactly: light from top-left, outline weight, 128 px framing), incoming/ART-UI-WORLD-001/STYLE_GUIDE.md.

DELIVERABLES (painted, transparent, 256x256 each, motif within 200 px; plus one atlas progress_items.webp + progress_items.json):
- tome_bulwark (ตำราปราการ, defence line: steel-blue cover, shield clasp)
- tome_blade (ตำราศัสตรา, offence line: crimson cover, sword clasp)
- tome_accord (ตำราประสาน, support line: mint/gold cover, radiant clasp)
- three sizes of each tome: small / medium / large (same design, more ornate) → 9 icons
- rift_core (แก่นรอยแยก: a violet-black crystal heart with a glowing thread inside)
- star_shard (เศษดาว: a five-point star fragment, warm gold)
- honour_coin (เหรียญเกียรติยศ: silver coin with crossed spear and quill)
- pet_egg (a speckled egg with a faint thread pattern) and pet_food (a small pouch of glowing grain)
Star-fate UI (separate PNGs, transparent): star_fate_empty, star_fate_lit (64x64 star sockets), star_fate_frame (a 512x160 decorative band that holds five sockets in a row; no text).
Plus preview.png (all items at 32, 48, 64 px on navy #0b1730 and on a light panel) and NOTES.md.

CONSTRAINTS: no text, no rarity frames (drawn by code), distinct silhouettes at 32 px, consistent with existing item art.

RETURN: incoming/ART-UI-PROGRESS-001/
```

## 8. ART-WORLD-KEYART-001 — ภาพหลักแผนที่ (concept)

```text
CODEX HANDOFF — ART-WORLD-KEYART-001
Asterveil · Fateweave: chapter-1 map key art concepts (maps 2 and 4–10)

You are the environment concept artist for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). Chapter 1 grows to ten tile-map expeditions. Produce one key-art concept per new map to set palette, landmarks and mood before tilesets and battle backdrops are made. CONCEPTS ONLY for owner approval.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-keyart-001. Add files only under incoming/ART-WORLD-KEYART-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: docs/LORE_CHAPTER1_TH.md and docs/MASTER_PLAN_TH.md (map table), public/assets/world/*.webp (tiles, decor, landmarks), public/assets/art/ruins.webp (battle backdrop), incoming/ART-UI-WORLD-001/STYLE_GUIDE.md, docs/handoffs/ART-UI-WORLD-001.md (how the tile map is drawn: square tiles, top-down 3/4).

MAPS
2 เส้นทางป่าทึบ (deep forest trail, twisted thorn trees, mossy shrines), 4 ทะเลสาบเงาจันทร์ (moon-shadow lake, mirror water, floating lanterns), 5 เหมืองผลึกร้าง (abandoned crystal mine, rails, crystal veins that look like frozen threads), 6 บึงหมอกพิษ (poison mist swamp, stilt huts, bubbling pools), 7 ป้อมเถ้าถ่าน (burnt fortress, embers, Vargoth war banners without readable text), 8 นครลอยฟ้าที่ล่มสลาย (fallen floating city of the old fate-weavers; must match ruins.webp), 9 ทุ่งดาวตก (meteor-strewn starfield plain at dusk), 10 บัลลังก์รอยแยก (the throne inside the rift: violet void, broken thread bridges).

DELIVERABLES per map: keyart_<n>.png 1920x1080 (mood painting, top-down 3/4 angle close to the game's map camera), palette_<n>.png (6–8 swatches with hex), landmarks_<n>.png (3–4 landmark/decor sketches that could become map props), tile_mood_<n>.png (a 4x4 sample of what floor/wall tiles could look like at 48 px). Plus overview.png (all maps side by side) and NOTES.md.

CONSTRAINTS: same painterly world style as the shipped tiles; readable paths (floors clearly lighter than walls); no text; original designs.

RETURN: incoming/ART-WORLD-KEYART-001/
```

## 9. ART-CHAR-BOSS-CH1-001 — concept บอสบทที่ 1

```text
CODEX HANDOFF — ART-CHAR-BOSS-CH1-001
Asterveil · Fateweave: chapter-1 boss concepts

You are the character designer for Asterveil · Fateweave (Thai, mobile-first 2D fantasy JRPG). Produce boss concepts for maps 4–10. CONCEPTS ONLY for owner approval; production frames follow in a later task using the ART-CHAR-MERC-ENEMY-001 format.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-char-boss-ch1-001. Add files only under incoming/ART-CHAR-BOSS-CH1-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: docs/LORE_CHAPTER1_TH.md, docs/handoffs/ART-PLACEMENT-RULES.md (enemies face LEFT), public/assets/art/units_foes.webp (style and scale; the Rift Warden "foe_sentinel" is the existing map-3 boss), src/ui/story-ui.ts (Vargoth's voice).

BOSSES: ภูตธารา (lake spirit, sorrowful water maiden), ยักษ์ผลึก (crystal giant of frozen fate threads), แม่มดบึง (swamp witch general, alchemy and mist), ขุนพลเพลิง (Vargoth's flame general, armoured), ผู้พิทักษ์นครโบราณ (ancient guardian construct of the floating city), เงาแห่งชะตา (a shadow double of the player commander: hooded, no face, threads trailing), วาร์กอธ (demon chief of the rift tribes; imposing but charismatic, two-phase look: armoured / unleashed).

DELIVERABLES: concepts_sheet.png (2560x1440, all bosses side by side at battle scale next to the Knight from units.webp), one 1024x1024 front 3/4 concept per boss (left-facing), phase-2 variant for Vargoth, silhouette_test.png (black silhouettes at 96 px), NOTES.md (palette, attacks each design suggests: physical vs energy).

CONSTRAINTS: heroic chibi proportions consistent with existing foes (bosses may be large); physical-looking bosses read physical, energy-looking bosses read magical; no text; original designs.

RETURN: incoming/ART-CHAR-BOSS-CH1-001/
```

## 10. ART-UI-RUNE-001 — ไอคอนรูน

```text
CODEX HANDOFF — ART-UI-RUNE-001
Asterveil · Fateweave: rune icons

You are the 2D game asset producer for Asterveil · Fateweave. Runes are socketed into gear and give conditional effects only (no flat stats). Produce 12 rune icons and a socket.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-ui-rune-001. Add files only under incoming/ART-UI-RUNE-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: docs/MASTER_PLAN_TH.md (B, runes), public/assets/ui/equip/*.webp (painted style), src/ui/svg/rune-*.svg if present and public/assets/world puzzle rune stones (do not confuse: puzzle runes are map stones; these are small carved gems).

RUNES (id — meaning): rune_guard (when guarding gain a shield), rune_mark (hitting a marked foe ticks a cooldown), rune_opening (first round damage up), rune_mend (healing grants resistance), rune_thorn (reflect when hit), rune_echo (repeat a small part of the first skill), rune_focus (support power on full HP), rune_last (damage up below half HP), rune_ward (start with a barrier), rune_swift (act effects on the first turn, no SPD), rune_leech (heal on defeating a foe), rune_veil (resist energy once per battle).
Each: a carved gem/stone tablet with a unique glyph, colour by family (defence blue, offence red, support mint, utility violet).

DELIVERABLES: 256x256 transparent PNGs, runes.webp atlas + runes.json, rune_socket_empty.png and rune_socket_filled_frame.png (96x96), preview.png at 24/40/56 px, NOTES.md.

CONSTRAINTS: glyphs original (no real-world alphabets or religious symbols), no text, no rarity frames, readable at 24 px.

RETURN: incoming/ART-UI-RUNE-001/
```

## 11. ART-CHAR-RIVAL-001 — ผู้บัญชาการคู่แข่ง

```text
CODEX HANDOFF — ART-CHAR-RIVAL-001
Asterveil · Fateweave: rival commanders for the offline arena

You are the character artist for Asterveil · Fateweave. The offline arena (ลานประลองทหารรับจ้าง) pits the player against rival mercenary companies. Each rival company is led by a commander who appears as a portrait on the ladder and a banner crest. Their fighters reuse the existing class art.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-char-rival-001. Add files only under incoming/ART-CHAR-RIVAL-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: public/assets/art/portraits.webp and portraits_mercs.webp (portrait format and style), src/ui/commander-ui.ts (player commander crests and colours), docs/LORE_CHAPTER1_TH.md.

RIVALS (6): a proud young noble captain, a scarred veteran sellsword, a cheerful twin-blade showman, a cold strategist with a monocle, a giant-hearted dwarf-sized smith captain, and the ladder champion (mysterious masked knight with gold accents).

DELIVERABLES: rivals_portraits.webp (square bust portraits, same size/format as portraits.webp) + json, rival_crests.png (6 crests, 256x256 transparent, no text), preview.png (ladder row mock at 390 px), NOTES.md.

CONSTRAINTS: same style as the shipped portraits; distinct silhouettes and colour per rival; no text; original designs.

RETURN: incoming/ART-CHAR-RIVAL-001/
```

## 12. ART-WORLD-TOWER-001 — หอคอยแห่งชะตา

```text
CODEX HANDOFF — ART-WORLD-TOWER-001
Asterveil · Fateweave: Tower of Fate battle backdrop and floor icons

You are the environment artist for Asterveil · Fateweave. The Tower of Fate is a floor-by-floor battle challenge with conditions per floor. Start after ART-UI-MODERN-001 so the floor list uses the same visual language.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-tower-001. Add files only under incoming/ART-WORLD-TOWER-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into feature/fateweave-initial-prototype; do not merge it. Never use names, art or content from other games or projects, and never use the term "ม่านเวล".

READ FIRST: public/assets/art/ruins.webp (battle backdrop format, size and where the units stand), docs/handoffs/ART-PLACEMENT-RULES.md, incoming/ART-UI-MODERN-001 (once merged) for UI language, docs/MASTER_PLAN_TH.md (C, tower).

DELIVERABLES: tower_backdrop.webp (same size and composition rules as ruins.webp: clear standing areas left/right), tower_backdrop_top.webp (variant for the top floors), floor icons (64x64 transparent: normal floor, rest floor, condition floor, boss floor, cleared stamp), tower_exterior.png (1920x1080 key art for the lobby entry card), preview.png, NOTES.md.

CONSTRAINTS: original design; the backdrop must not reduce readability of units, HP bars and intents; no text.

RETURN: incoming/ART-WORLD-TOWER-001/
```

## 13. ART-CHAR-FOES-002 — ศัตรูชุดใหม่สำหรับศึก 4 ต่อ 4

```text
CODEX HANDOFF — ART-CHAR-FOES-002
Asterveil · Fateweave: nine new foes for 4-vs-4 battles

Battles are becoming up to 4 heroes vs up to 4 foes (front 2 / back 2, 1–4 foes per encounter). Each map needs more small foes so groups of 3–4 read as different creatures. Two existing foes also have no art yet.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-char-foes-002. Add files only under incoming/ART-CHAR-FOES-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: docs/handoffs/ART-PLACEMENT-RULES.md (enemies face LEFT; soles anchored; large foes shown ~1.5x), docs/handoffs/ART-CHAR-MERC-ENEMY-001.md (exact atlas/portrait format and style), public/assets/art/units_foes.webp + portraits_foes.webp (style, scale, line weight), incoming/ART-CHAR-BOSS-RUINS-001/ (latest accepted foes).

FOES (physical-looking foes use physical moves, energy-looking foes energy moves; keep that readable)
Difficulty reads from the look (owner, 2026-10-22): map 1 foes look weak and soft, then each map looks tougher (bigger, darker, more spikes/armour, glowing eyes). Vargoth's demons appear in map 1 only in story battles, so they feel dangerous by contrast.
Map 1 ซากชายแดน (ruined frontier fort; soft, round, pastel, no spikes or armour, friendly-silly faces):
 1. dew_slime — สไลม์น้ำค้าง, normal front: small mint-blue jelly with a leaf on top, bouncy (physical).
 2. ember_slime — สไลม์ถ่านไฟ, normal back: small peach-orange jelly with a soft ember glow from a rift crack (energy).
 3. ruin_bat — ค้างคาวซาก, normal back: round fuzzy bat with oversized ears, dusty lilac (physical).
 Story only: vargoth_guard — องครักษ์อสูร, LARGE front: Vargoth's tribe (violet-black armour, ember-orange cracks), tower shield + spiked mace (physical). Clearly the most dangerous-looking foe of map 1.
Map 2 เส้นทางป่าทึบ (forest twisted by the rift: moss, thorns, teal fungus):
 4. thorn_beetle — ด้วงหนาม, normal front: armoured beetle with thorn shell (physical).
 5. spore_puff — ภูตสปอร์, normal back: floating puffball with teal spores (energy).
Map 3 แนวรอยแยก (crystal rift scar: violet crystal, star-veil light):
 6. rift_channeler — อสูรส่งพลัง, LARGE front: hulking demon with crystal conduits on its back (energy).
 7. rift_wisp — วิญญาณรอยแยก, normal back: small violet flame spirit (energy).
 8. shard_crawler — แมงมุมเศษผลึก, normal front: crystal-legged crawler (physical).

DELIVERABLES (same format as ART-CHAR-MERC-ENEMY-001): units_foes2.webp (2 columns × 5 rows of 512×512 frames, 9 foes in the order 1, 2, 3, vargoth_guard, 4, 5, 6, 7, 8, last cell empty, facing LEFT, soles at y=496, transparent) + units_foes2.json (x,y,w,h,footY); portraits_foes2.webp + json (same order, square busts); preview.png: a 390×844 phone composition on public/assets/art/ruins.webp with 4 heroes vs the three map-1 slimes/bat, and a second 390×844 frame with 4 heroes vs 4 map-3 foes (two front, two back, large ones ~1.5x); scale_ladder.png: one foe per map side by side showing the soft → tough progression; NOTES.md with per-foe silhouette notes.

CONSTRAINTS: same chibi proportions, outline weight, lighting and saturation as units_foes.webp; no text, no baked shadow; each foe distinct in silhouette at 64 px.

RETURN: incoming/ART-CHAR-FOES-002/
```

## 14. ART-WORLD-BATTLE-BG-001 — ฉากหลังศึกแยกตามแมพ

```text
CODEX HANDOFF — ART-WORLD-BATTLE-BG-001
Asterveil · Fateweave: battle backdrops for map 2 and map 3

Every battle uses one backdrop today (public/assets/art/ruins.webp, 1536×1024). Map 2 เส้นทางป่าทึบ (forest trail twisted by the rift) and map 3 แนวรอยแยก (crystal rift scar) need their own.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-battle-bg-001. Add files only under incoming/ART-WORLD-BATTLE-BG-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: public/assets/art/ruins.webp (format, camera, horizon height, empty floor area), src/game/visuals/rift-backdrop.ts (how the image is framed around the battle field), incoming/ART-WORLD-KEYART-001/ on art/art-world-keyart-001 (approved palettes; keyart_2 is the forest direction), docs/handoffs/ART-PLACEMENT-RULES.md.

DESIGN: same camera, horizon line and open stone/earth floor band as ruins.webp so 8 actors (4 heroes left, 4 foes right) stand on clear ground with no props behind feet; background interest stays above the horizon and at the edges. Forest: mossy roots, thorn arches, teal fungus light, rift glow far behind. Rift line: violet crystal spires, star-veil sky, cracked glowing floor seams kept dim under actors.

DELIVERABLES: bg_forest.webp, bg_riftline.webp (1536×1024, opaque), preview_<id>.png at 390×844 and 1366×768 with placeholder actor silhouettes, NOTES.md.

CONSTRAINTS: no text/UI/characters baked in; keep floor contrast low enough for HP bars and target rings to read.

RETURN: incoming/ART-WORLD-BATTLE-BG-001/
```

## 15. ART-SKILL-ICON-002 — ไอคอนวาด "โจมตี"

```text
CODEX HANDOFF — ART-SKILL-ICON-002
Asterveil · Fateweave: painted Attack icon

All 33 skills now use the painted icons of ART-SKILL-ICON-001-R1; the shared Attack action is the only line icon left in the battle dock.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-skill-icon-002. Add files only under incoming/ART-SKILL-ICON-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: incoming/ART-SKILL-ICON-001-R1/ (style, outline, light, scale rules, preview layout).

DESIGN: attack — one clean steel sword mid-slash with a short white-gold arc; neutral silver/gold so it fits every class row. Same 256×256 RGBA format, motif 190–205 px inside the centred 224 px circle, readable at 40 px normal and under a 61% black cooldown overlay.

DELIVERABLES: png/attack.png, preview.png (40/56/72 px beside guard, mark, bolt, heal), NOTES.md with bounding box.

RETURN: incoming/ART-SKILL-ICON-002/
```

## 16. ART-WORLD-TILES-002 — ชุดช่องแผนที่ป่าทึบ (แมพ 2)

```text
CODEX HANDOFF — ART-WORLD-TILES-002
Asterveil · Fateweave: forest tile set for map 2 from the approved key art

The owner approved the ART-WORLD-KEYART-001 directions. Map 2 เส้นทางป่าทึบ is in the game now but reuses the meadow/thicket tiles.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-tiles-002. Add files only under incoming/ART-WORLD-TILES-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: docs/handoffs/ART-UI-WORLD-001.md (tile rules), public/assets/world/tileset.webp + src/content/world/tileset.json (128 px tiles: 4 floor variants per zone, camp ground, wall_top/face/inner), public/assets/world/decor.webp + src/content/world/decor.json, incoming/ART-WORLD-KEYART-001/ (keyart_2, landmarks_2, tile_mood_2, palette_2).

DELIVERABLES: tiles_forest.webp + json with forest_0–3 (trail floor), grove_0–3 (deeper floor), forest wall_top/wall_face/wall_inner, all 128×128 seamless; decor_forest.webp + json with 8 transparent props (roots, thorn arch, teal fungus, fallen log, lantern moss, rift-touched stump, fern clump, stone marker); preview.png: a 390×844 phone map composition at runtime scale; NOTES.md.

CONSTRAINTS: same top-down 3/4 camera and lighting as the current tileset; floors lighter than walls so walkable tiles read at a glance; seamless edges.

RETURN: incoming/ART-WORLD-TILES-002/
```

## 17. ART-CHAR-BOSS-CH1-002 — ภาพจริงบอสบทที่ 1

```text
CODEX HANDOFF — ART-CHAR-BOSS-CH1-002
Asterveil · Fateweave: production frames for the approved chapter-1 bosses

The owner approved all ART-CHAR-BOSS-CH1-001 concepts (maps 4–9, Vargoth armoured, Vargoth unleashed).

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-char-boss-ch1-002. Add files only under incoming/ART-CHAR-BOSS-CH1-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: incoming/ART-CHAR-BOSS-CH1-001/ on art/art-char-boss-ch1-001 (designs to follow exactly), docs/handoffs/ART-CHAR-MERC-ENEMY-001.md (runtime format), docs/handoffs/ART-PLACEMENT-RULES.md (enemies face LEFT, large foes ~1.5x).

DELIVERABLES: units_bosses_ch1.webp (2 columns × 4 rows of 512×512, order: lake_spirit, crystal_giant, swamp_witch, flame_general, ancient_guardian, fate_shadow, vargoth_armoured, vargoth_unleashed; facing LEFT, soles y=496) + json; portraits_bosses_ch1.webp + json (same order); preview.png on public/assets/art/ruins.webp at 390×844 with the Knight for scale; NOTES.md.

CONSTRAINTS: keep each concept's silhouette and palette; same chibi proportions and outline as units_foes.webp; transparent, no text, no baked shadow.

RETURN: incoming/ART-CHAR-BOSS-CH1-002/
```

## 18. ART-PET-002 — ภาพจริงสัตว์เลี้ยง

```text
CODEX HANDOFF — ART-PET-002
Asterveil · Fateweave: production sprites for the approved pets

The owner approved all six ART-PET-001 concepts. Pets follow the party on the tile map, sit in the camp and help in battle once every few rounds from beside the party (never in the turn queue).

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-pet-002. Add files only under incoming/ART-PET-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: incoming/ART-PET-001/ on art/art-pet-001 (designs and scale_preview), docs/handoffs/ART-PLACEMENT-RULES.md (party side faces RIGHT), public/assets/art/units.webp (style).

DELIVERABLES: pets.webp: 6 rows (meadow_fox, thicket_piglet, rift_crystal_moth, fort_gargoyle_pup, forest_lantern_owl, gate_starveil_slime) × 4 columns of 256×256 frames: idle_a, idle_b, assist (the helping pose), happy; facing RIGHT, soles at y=240, transparent; pets.json (x,y,w,h,footY); pet_portraits.webp (6 square busts) + json; preview.png showing battle (beside a 100 px Knight), map (128 px tile) and camp sizes; NOTES.md.

CONSTRAINTS: keep each concept's silhouette and palette; readable at 44 px; no text or baked shadow.

RETURN: incoming/ART-PET-002/
```

## 19. ART-VFX-EXEC-WARD-001 — เอฟเฟกต์ Execute และ Ward (เริ่มได้ทันที)

```text
CODEX HANDOFF — ART-VFX-EXEC-WARD-001
Asterveil · Fateweave: effect layers for Execute (Rose-Gold Edge) and Ward (Luminous Aegis)

The owner passed the Bolt slice on 2026-10-22 and your ART-VFX-BOLT-001 layers are now in the game (docs/combat-presentation/bolt-slice/ has the new clips). Match that language. One packaging defect to avoid: cast_thread_00–03 carried a faint dark square outline 4 px inside each cell (alpha up to ~200); keep every cell free of grid/frame lines.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-vfx-exec-ward-001. Add files only under incoming/ART-VFX-EXEC-WARD-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: docs/combat-presentation/vfx-art-direction/README_TH.md and the Execute/Ward v1 storyboards, incoming/ART-VFX-BOLT-001/ on art/art-vfx-bolt-001 (exact atlas/json/pivot/blend format and NOTES table to repeat), src/game/visuals/bolt-fx.ts (how layers are timed).

DELIVERABLES per effect (execute_fx.*, ward_fx.*): Phaser JSON-hash atlas webp + json with the same layer conventions (cast, travel or form, impact/settle, dissolve), preview_dark.png and preview_light.png at 390×844, NOTES.md with the layer/timing table.

CONSTRAINTS: effects only (no characters, UI or text); readable at phone scale; reduced-motion uses the static impact frame.

RETURN: incoming/ART-VFX-EXEC-WARD-001/
```

## 20. ART-WORLD-CH1-MAP-001 — แผนที่ภาพรวมบทที่ 1

```text
CODEX HANDOFF — ART-WORLD-CH1-MAP-001
Asterveil · Fateweave: chapter-1 region map (map selection screen)

The camp's "เลือกแผนที่" screen is a plain list today. Replace it with a painted region map of chapter 1: the Asterveil frontier with all ten expedition maps joined by a travel route. The game draws names, locks, cleared flags/stars and the hard-mode badge in DOM on top, so the painting carries no text.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-ch1-map-001. Add files only under incoming/ART-WORLD-CH1-MAP-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล; the world is แอสเตอร์เวล and the threat is รอยแยก.

READ FIRST: docs/LORE_CHAPTER1_TH.md (story order and places), docs/MASTER_PLAN_TH.md (chapter-1 map table), incoming/ART-WORLD-KEYART-001/ on art/art-world-keyart-001 (approved look of maps 2 and 4–10), public/assets/art/ruins.webp and public/assets/world/tileset.webp (maps 1 and 3 today), incoming/ART-UI-MODERN-001/ (UI direction; the map sits under that HUD style), docs/handoffs/ART-UI-WORLD-001.md (world style lock).

THE TEN PLACES (route order, each recognisable from its own key art):
 1 ซากชายแดน ruined frontier fort · 2 เส้นทางป่าทึบ rift-twisted forest trail · 3 แนวรอยแยก violet crystal rift scar · 4 ทะเลสาบเงาจันทร์ moon-shadow lake · 5 เหมืองผลึกร้าง abandoned crystal mine · 6 บึงหมอกพิษ poison-mist swamp · 7 ป้อมเถ้าถ่าน ash fortress of Vargoth's general · 8 นครลอยฟ้าที่ล่มสลาย fallen floating city · 9 ทุ่งดาวตก field of fallen stars · 10 บัลลังก์รอยแยก the rift throne (Vargoth), visibly the most dangerous place.

DESIGN: hand-painted fantasy region map seen from a high 3/4 angle, portrait orientation, readable on a phone. The route winds from the bottom (map 1, safe and warm) to the top (map 10, dark and violet), so progress reads as climbing toward danger. Each place is a small landmark vignette with clear ground around it for a round node marker; the road between places is light parchment-gold. Keep the top-left/bottom-right corners calm for HUD buttons. The camp (ค่ายทหารรับจ้าง) appears as a small tent-and-fire icon beside map 1.

DELIVERABLES:
- region_ch1.webp: 1080×2340 opaque painting (and region_ch1@2x is not needed).
- region_ch1.json: for each place id 1–10 the node centre {x,y} in image pixels, plus "camp", plus the route as a list of polyline points between consecutive nodes.
- region_ch1_fog.webp: same size, transparent soft cloud overlay that the game can mask per place to hide maps not yet opened (or one fog patch per place as separate transparent PNGs with their offsets in the json).
- preview_390.png and preview_1366.png: the map at phone and centred-portrait PC size with placeholder node circles, sample Thai labels (preview only), one cleared node, one current node and fogged later nodes.
- NOTES.md: palette, node list, how fog is meant to be layered.

CONSTRAINTS: no text, numbers, UI or markers baked into region_ch1.webp; every node area at least 120×120 px of clear ground; same painted style family as the key art and world tiles; original artwork.

RETURN: incoming/ART-WORLD-CH1-MAP-001/
```

## 21. ART-WORLD-MAP-001 — concept แผนที่โลกแอสเตอร์เวล

```text
CODEX HANDOFF — ART-WORLD-MAP-001 (concept stage)
Asterveil · Fateweave: world map of แอสเตอร์เวล

Later releases add more chapters. This is a CONCEPT for owner review: the whole continent, split into regions, one per future chapter, with chapter 1 (the frontier) placed in one corner and the rift's spread visible toward the centre. It will become the chapter-select screen.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-world-map-001. Add files only under incoming/ART-WORLD-MAP-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล; the world is แอสเตอร์เวล and the threat is รอยแยก.

READ FIRST: docs/LORE_CHAPTER1_TH.md, docs/MASTER_PLAN_TH.md (releases A–D), incoming/ART-WORLD-CH1-MAP-001/ if it exists (match its painting style), incoming/ART-WORLD-KEYART-001/.

DESIGN: one hand-painted continent map, landscape 16:9 concept plus a portrait crop showing how it reads on a phone; 5–6 distinct regions (biome, palette and a landmark each) with chapter 1's frontier clearly marked by its ten landmarks in miniature; the rift as a violet scar spreading across the land; sea, mountains and a few unnamed cities for future chapters. Fog over everything beyond chapter 1 in a second version.

DELIVERABLES: world_concept.png (3840×2160), world_concept_fog.png (same with later regions fogged), world_portrait.png (1080×2340 crop), regions.png (the map with numbered region outlines, numbers only, for discussion), NOTES.md with a short proposal per region (biome, mood, possible threat) for the owner to choose from.

CONSTRAINTS: concept only, no runtime atlas; no text except the region numbers on regions.png; original artwork.

RETURN: incoming/ART-WORLD-MAP-001/
```

---

## 22. ART-VFX-FORGE-STRIKE-001 — เอฟเฟกต์ค้อนตีอุปกรณ์ (เริ่มได้ทันที)

ที่มา: ตอนนี้เกมมีป๊อปอัปตีบวก/เพิ่ม Lv ที่ใช้ค้อนวาดด้วยโค้ด (สี่เหลี่ยมเทา) เจ้าของเห็นว่าไม่สวย ต้องการภาพวาดสไตล์เดียวกับ Bolt (`src/ui/forge-strike.ts`, `.forge-strike` ใน `src/ui/components.css` คือของชั่วคราว Claude จะเปลี่ยนเป็นภาพของ Codex)

```text
CODEX HANDOFF — ART-VFX-FORGE-STRIKE-001
Asterveil · Fateweave: painted hammer-on-gear strike effect for the forge (enhance +1 and item Lv +1)

The owner reviewed the placeholder popup (a code-drawn grey block hammer hitting the gear tile) and did not like it. Replace it with painted art in the same language as your ART-VFX-BOLT-001 layers (already in the game under public/assets/fx/bolt_fx.*): painterly, luminous, tapered shapes, soft sky-white cores with warm edges. Here the palette leans warm: molten gold / ember orange / rose-gold sparks over cool navy steel, keeping the Luminous Veil navy UI around it.

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-vfx-forge-strike-001. Add files only under incoming/ART-VFX-FORGE-STRIKE-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: docs/combat-presentation/vfx-art-direction/README_TH.md (palette, blend rules, things not to do), incoming/ART-VFX-BOLT-001/ on art/art-vfx-bolt-001 (exact atlas/json/pivot/blend format and NOTES table to repeat), src/ui/forge-strike.ts and the "Forge strike" block at the end of src/ui/components.css (the current placeholder: timing, layout and what must be replaced), and public/assets/ui/ (how gear item art looks; the piece being struck is a 132 px rarity-framed gear tile whose art you must never repaint).

WHAT HAPPENS (timing is fixed by the game, total 1.7 s, the gear tile is already shown in the middle, 132 px, over a dark vignette):
- 0.00–0.30 s: a hammer swings in from the upper right and is raised.
- 0.30 s: first hit on the tile (small shake). 0.70 s: second, heavier hit; the result label ("+5" or "Lv3") pops up under the tile at 0.72 s.
- 1.36–1.70 s: everything fades.
Two sounds (synth clang) are played at 0.33 s and 0.70 s, so impacts must read exactly at those moments.

LAYERS (each a separate transparent PNG, no background, no grid or frame lines inside cells, premultiplied-safe edges)
- hammer: one painted forge hammer (steel head, wrapped leather/wood handle, small gold inlay), drawn as a single sprite 256x256 with the pivot at the handle's lower end, plus a motion-smear variant (a tapered arc trail) of the head for the downswing; the game rotates and moves the sprite itself.
- hit_flash_a and hit_flash_b: contact flash for hit 1 (small) and hit 2 (big), 6-8 frame flipbooks, 256 px cells, centred on contact; radius reads 40-60 px on a 390 px wide screen.
- sparks: 3-4 spark/ember sprites 32-48 px plus a 6 frame arcing-spark flipbook, gravity-ready (they fall; no baked trajectory).
- shock_ring: thin tapered shock ring, 6 frames, 256 px cells, for hit 2.
- result_glow: soft gold bloom + 8-point star glint that sits behind the result label (256x128), 6 frame flipbook; also a calmer cool-cyan variant for "Lv" results.
- anvil_dust (optional): faint heat-haze/dust at the base, 4 frames.
Pack as forge_strike_fx.webp + forge_strike_fx.json (frame names, sizes, pivots) with the same conventions as bolt_fx, and provide the source PNGs.

ALSO: preview_dark.png and preview_light.png (layers composited over a dark and a bright background at 390x844 scale, with the gear tile placeholder in the middle), a contact sheet, and NOTES.md (blend mode per layer: additive only for flash/glow cores, normal alpha for coloured edges; suggested scale and delay per layer matching the timing above; which single frame is the reduced-motion still).

CONSTRAINTS: effects and the hammer only (no characters, no UI text, no numbers in the art); shapes tapered and intentional, not uniform circles or thick straight beams; no full-screen flashes; readable at phone scale; do not cover the gear art's rarity frame with opaque pixels.

RETURN: incoming/ART-VFX-FORGE-STRIKE-001/
```

## 23. ART-SKILL-ICON-003 — ไอคอนวาดสกิลต้นไม้ใหญ่ 27 สกิล (เริ่มได้ทันที)

ที่มา (2026-10-23): ต้นไม้ใหญ่รุ่น A (นักดาบ นักเวท นักบวช ทวน ธนู) และต้นไม้ใหญ่ของทหารรับจ้าง 4 อาชีพ (โทมะ เซฟา แบรนน์ ลิโอ — เจ้าของอนุมัติให้เลื่อนขึ้นมา) เพิ่มสกิลใหม่ 27 ตัวที่ตอนนี้ใช้ไอคอนเส้นชั่วคราว (`lineIcon()`) ต้องเป็นภาพวาดชุดเดียวกับ `public/assets/ui/skill_icons.webp`

```text
CODEX HANDOFF — ART-SKILL-ICON-003
Asterveil · Fateweave: painted skill icons for the 27 big-tree skills

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Branch art/art-skill-icon-003 from the base. Files only under incoming/ART-SKILL-ICON-003/. Do not change src/, tests/, public/, .github/ or earlier icon folders. PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

READ FIRST: incoming/ART-SKILL-ICON-001-R1/ on branch art/art-skill-icon-001-r1 (the approved revision: scale 75–80% of the cell, 40 px readability rules, per-class palettes, NOTES.md) and public/assets/ui/skill_icons.webp + src/game/visuals/skill_icons.json (the 34 icons already in the game). Match them exactly in style, light, outline, palette family per class and scale.

PRESERVE
- Painted style, top-left light, dark contour, gold trim, the class palette families of R1.
- 256x256 RGBA PNGs, transparent background, no text/numbers/frames/rarity colours.
- Readable at 40 px on navy #0b1730, normal and under a 61% black cooldown overlay; each new icon must differ by silhouette from the class's existing icons.

NEW ICONS (id: meaning; draw what it does)
Duelist (Lyra): parry — a sword deflecting a blow with a spark; lunge — a forward dash-thrust with a speed trail; sweep — one wide horizontal arc slash.
Mage (Eira): storm — a vortex of arcane bolts raining down; aegis — a faceted crystal dome over several small figures; dispel — a shattering rune shield.
Priest (Seren): revive — a rising figure silhouette in soft light (rebirth, not healing); halo — a ring of light over a shield of light; bless — a glowing hand over a raised weapon.
Spear (Garran): hold — a spear planted in the ground with a wall line behind; halt — a thrust stopping a charging silhouette; warcry — a shout-wave over two spearheads.
Archer (Mira): disengage — a backflip silhouette loosing an arrow; pin — arrows nailing a row line to the ground; track — an arrow following a curved dotted path to a target mark.
Alchemist (Toma): smoke — a flask bursting into a grey-violet smoke cloud; fury — a red tonic vial with an angry flare; catalyst — a flask with a chain-reaction burst of green acid.
Scout (Sefa): knives — three thrown knives fanning over a row; decoy — a shadow double drawing a strike away; disarm — a weapon spinning out of a gauntlet.
Warden (Brann): stonearmor — rune-carved stone plates closing around a torso; guardstone — a floating rune stone shielding a small ally figure; tremor — a hammer striking a ground crack with a shock line.
Bard (Lio): dread — a dark minor-key note with a shiver wave; note — one sharp glowing note shot like a dart; solo — a spotlight on one figure with a single rising melody.

DELIVERABLES
- png/<id>.png for all 27 ids above.
- skills_atlas.webp: 256 px cells, 6 columns, row-major, containing the 34 existing icons in their current order followed by these 27 in the order listed above (61 icons); skills_atlas.json in the same format as src/game/visuals/skill_icons.json (order, cols, rows).
- preview.png: every class row at 40/56/72 px, normal and cooldown, existing and new icons side by side.
- NOTES.md: per-icon motif notes and any icon you were unsure about.
```

---

## 29. ART-CHAR-REDESIGN-001 — ออกแบบโอดรานและอิโซลด์ใหม่ (เริ่มได้ทันที) + ART-UNIT-ANIMATION-A7-003 (หลังเจ้าของเลือกแบบ)

ที่มา (เจ้าของ 2026-10-30): C12 Batch 1 ใช้ภาพ option A เป็นต้นแบบของตัวที่สองในอาชีพเดียวกัน ทำให้ `thiran` กับ `metta` และ `wila` กับ `lalin` มีท่า รูปทรง และโครงชุดเหมือนกัน ต่างกันแค่หัวและสี เจ้าของให้เก็บลุคเดิมของ `metta` (คอริน) และ `lalin` (เซรีส) และออกแบบ `thiran` (โอดราน) กับ `wila` (อิโซลด์) ใหม่ทั้งตัว พร้อมเปลี่ยนชื่อที่แสดงทั้งสี่ตัวจากชื่อไทยเป็นชื่อแนวเดียวกับตัวเดิม ID ภายในไม่เปลี่ยนเพราะอยู่ในเซฟ ไอคอนสกิลเป็นของอาชีพ ใช้ร่วมกันทั้งคู่ จึงไม่ต้องทำใหม่ เจ้าของขอแบบเดียวไม่ต้องเลือก (2026-10-30) Codex ส่งภาพที่เสร็จแล้วแบบเดียวต่อตัว เจ้าของตรวจภาพใน PR แล้ว Claude นำเข้าเกม

แอนิเมชัน: ทั้งสองตัวมีชุดท่า A7 อยู่ในเกมแล้ว (`thiran_a7`, `wila_a7`) ซึ่งวาดจากลุคเก่า เมื่อนำภาพนิ่งใหม่เข้าเกม Claude ต้องถอด entry `thiran`/`wila` ออกจาก `src/game/visuals/unit-frames.ts` พร้อมกัน เพื่อให้ใช้ท่าเคลื่อนไหวแบบโค้ดบนภาพใหม่ ไม่ให้โผล่ร่างเก่า แล้วส่ง prompt ที่สอง (A7-003) ให้ Codex วาดชุดท่าใหม่จากภาพที่เลือก แถววิลาใน `CODEX-A7-DANCER-REDRAW-TH.md` (A7-002) ยกเลิก เหลือเฉพาะลลิน

### prompt 1 — ภาพนิ่ง แบบเดียว (ส่งได้ทันที)

เจ้าของ 2026-10-30: ไม่ต้องทำตัวเลือก ให้ทำแบบเดียวที่ดีที่สุด Claude เลือกทิศทางให้แล้ว คือโอดรานแบบ "ช่างประตูผู้พิทักษ์" (ผูกกับเรื่องช่างซ่อมประตูค่าย ถุงมือเหล็กใหญ่และท่าตั้งรับทำให้รูปทรงต่างจากคอรินที่ต่อยไปข้างหน้า) และอิโซลด์แบบ "ไม้เท้ากระดิ่ง" (เส้นไม้เท้าแนวทแยงยาวกับตัวสูงเพรียว อ่านออกที่ 115px และไม่ใกล้พัด/ริบบิ้นของเซรีส)

```text
CODEX HANDOFF — ART-CHAR-REDESIGN-001
Asterveil · Fateweave: one final redesign each for Odran (Saint, id thiran) and Isolde (Dancer, id wila)

GOAL
Replace the static battle unit, portrait and weapon of two characters with ONE finished, striking design each (no option sets). The owner keeps Corin (metta) and Cerise (lalin) exactly as they are. Odran and Isolde were made by re-heading/recolouring Corin and Cerise, so at the 115 px battle size they read as the same characters; the new designs must be recognisable by silhouette alone.

GAME CONTEXT AND FILES (check against the repository before generating)
- Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (not main). Branch art/art-char-redesign-001. Files only under incoming/ART-CHAR-REDESIGN-001/. Do not change src/, tests/, public/, .github/ or earlier incoming folders. Open a PR into the base branch; do not merge.
- Cell mapping: src/game/visuals/assets.ts (thiran = units_mercs frame 7, wila = frame 9). Runtime atlases: public/assets/art/units_mercs.webp, portraits_mercs.webp; weapons in public/assets/ui/equip/gear_items.webp at (6,0) thiran and (6,1) wila.
- Packaging/contract: incoming/ROSTER-30-BATCH-1/README.md and package.py (reuse its crop/normalize routine and pixel-equality checks).
- Story rows: docs/design/ROSTER_30_TH.md (thiran, wila). Rules: Saint = front lane brawler-healer who turns real damage into healing for wounded allies; Dancer = back lane, gives allies cooldown relief, never extra turns.

REFERENCES
- Style (attach to the image tool): the original heroes in units.webp frames 0–3 (Aegis, Lyra, Eira, Seren) and the mercenaries in units_mercs.webp frames 0–5 (Garran, Mira, Toma, Sefa, Brann, Lio) for chibi proportions, painted rendering, dark contour and top-left light.
- Do NOT attach Corin, Cerise, the old Odran/Isolde cells or incoming/ROSTER-30-BATCH-1/references/* to image generation; that caused the duplication. Use them only in the comparison review after generation.

CONFIRMED REQUIREMENTS
- Unit: right-facing static combat pose, 512x512 RGBA with real alpha (no painted checkerboard), figure bounds within 480x460, alpha sole bottom at y496 inclusive, figure top >= y37, pivot (0.5, 497/512), no baked ground shadow, no text. Leave room for the weapon/implement and hair; nothing cropped.
- Portrait: separate 512x512 close-up of the same identity, painted background like the existing portrait set (the UI crops it).
- Weapon: 128x128 cell in the gear atlas style.
- Head size relative to body matches the style references (the A7 anatomy gate later measures head scale against this seed).
- Readable at 115 px on the battle background and 40 px portrait.
- No elements; palette is costume language only. Original artwork only; nothing from Asterveil: Rise Beyond or any other game. Never use the word ม่านเวล.

ASSUMPTIONS
- Names are final (Odran / โอดราน, Isolde / อิโซลด์); ids stay thiran / wila; skill icons are class-shared and stay.
- These static cells become the seeds for the later animation task ART-UNIT-ANIMATION-A7-003, so draw a pose that a full move set can grow from.

VISUAL DESCRIPTION
1) Odran — "Gatewright". Mature man, broad heavy build, short dark hair grey at the temples, short beard, weathered warm face, calm resolve. Shin-length charcoal work coat with olive lining, heavy scarred leather apron with tool loops and a hanging hinge-pin, oversized riveted iron work-gauntlets with hinge plates (the right one larger, like a gate brace), a prayer cord wrapped around the left forearm ending in a small iron gate-ring talisman, sturdy hobnailed work boots. Pose: grounded guard stance, feet planted wide, left gauntlet raised as a shield in front of the chest, right fist low and cocked, weight sunk; reads as "a door that will not open". Accent: a faint warm amber glow in the gauntlet seams (healing light, not fire). Weapon cell: the riveted hinge gauntlet.
2) Isolde — "Bell-staff dancer". Adult woman, tall and long-limbed, poised and kind, short silver-streaked dark hair swept back with one loose lock. Wrapped slate-blue sash tunic over fitted cream trousers and soft wrapped dance boots, a warm ochre half-cape on one shoulder, small brass ankle bells. Implement: a slim ceremonial staff taller than her, hung with a cluster of small brass bells and short cream streamers at the top. Pose: mid-spin on the ball of one foot, staff held diagonally across the body with the bell end raised high behind her, cape flaring; one long clean diagonal line through the silhouette. Weapon cell: the bell-staff.

MUST NOT (checked against Corin / Cerise)
- Odran: no gold shoulder pauldron, no white/ivory tabard with a gold emblem, no front cloth panel, no bead string held in the hand, no forward-punch pose, no brown boot/greave set like Corin's.
- Isolde: no folding fans, no ribbons orbiting the body, no ruffled layered skirt, no harem trousers, no braid, no gold-leaf or crescent hair ornament, no purple/lilac/coral/teal main colours.
- A recolour or head swap fails the task.

PROMPTS FOR THE IMAGE TOOL (adapt to the tool actually available; attach the style references)
- Odran unit: "Chibi painted fantasy RPG battle unit, full body, facing right, transparent background, same proportions and rendering as the attached cast. A broad, heavy, middle-aged gate-repairer turned battle saint: short dark hair grey at the temples, short beard, charcoal shin-length work coat with olive lining, heavy leather apron with tool loops, oversized riveted iron gauntlets with hinge plates (right one larger), prayer cord wrapped on the left forearm with a small iron ring, hobnailed boots. Grounded guard stance, feet wide, left gauntlet raised like a shield, right fist low and ready. Faint warm amber light in the gauntlet seams. Dark contour, light from top-left, no ground shadow, no text."
- Isolde unit: "Chibi painted fantasy RPG battle unit, full body, facing right, transparent background, same proportions and rendering as the attached cast. A tall, long-limbed adult dance teacher: short silver-streaked dark hair swept back, slate-blue wrapped sash tunic, fitted cream trousers, soft wrapped dance boots, warm ochre half-cape on one shoulder, brass ankle bells. Mid-spin on one foot holding a slim ceremonial staff diagonally across her body, the top hung with small brass bells and short cream streamers, raised high behind her; cape flaring. Dark contour, light from top-left, no ground shadow, no text."
- Portraits: the same identity as a chest-up close-up, three-quarter view facing right, painted background matching the attached portrait set.

ASSET AND METADATA WORK
- unit/odran.png, unit/isolde.png, portrait/odran.png, portrait/isolde.png, weapon/odran.png, weapon/isolde.png, plus raw sources.
- package.py: rebuild from the current base, replace only units_mercs/portraits_mercs frames 7 and 9 and gear cells (6,0)/(6,1); assert every other unit, portrait and gear cell decodes pixel-identical to the base; lossless WebP like Batch 1. Commit the packaged atlases under packaged/.
- review/lineup.png: Corin vs Odran and Cerise vs Isolde at 115 px on public/assets/art/battle_forest.webp and as solid black silhouettes; review/native-sizes.png and review/portraits-40.png in the Batch 1 format.
- prompts.json, provenance/ (tool output hints), validation.json (bounds, pivots, sole line, SHA-256 per file), NOTES.md (design rationale, must-not checklist ticked, anything unsure).

GAME INTEGRATION (Claude, not Codex)
Claude packs the atlases into the game, removes the old thiran/wila A7 animation entries at the same time so the old body never appears, captures real 390px screenshots, then sends ART-UNIT-ANIMATION-A7-003.

ACCEPTANCE
- Silhouettes clearly differ from Corin/Cerise at 115 px; contract bounds/sole/pivot pass; other cells pixel-identical; files decode.
- Push with normal git, fetch back, verify every file's SHA-256 against validation.json and decode it with Pillow (an earlier PR was truncated in transit).

SCOPE
Artwork only for these two characters. No rule, save, content, balance or timing changes. The owner gives final visual approval; CI or validation results are not approval.
```

### prompt 1-fix — ART-CHAR-REDESIGN-002 แก้อิโซลด์เท่านั้น (Claude ตรวจ PR #118 แล้ว 2026-10-30)

ผลตรวจ PR #118 ของ Claude: hash 33 ไฟล์ตรง, atlas ที่แพ็กเปลี่ยนเฉพาะ mercs 7/9 และ gear (6,0)/(6,1) ส่วนอื่นตรงทุกพิกเซล, ขนาดไฟล์ไม่เพิ่ม (units_mercs 2.45MB เดิม 2.51MB, portraits 3.69MB เดิม 3.82MB, gear 0.98MB เท่าเดิม) **โอดรานผ่าน** (สัดส่วนหัวเข้าชุด, silhouette ต่างจากคอรินชัด) **อิโซลด์ต้องแก้ 2 ข้อ:** (1) ตัวเล็กกว่าเพื่อน: หัว (ผมบนถึงคาง) ≈115px เทียบเซรีส ≈157px ใน cell 512 (≈0.73) และส่วนสูงตัว ≈410px เทียบ ≈456px เพราะไม้เท้าเฉียงกินพื้นที่ bounds จึงถูกย่อทั้งตัว; สัดส่วนหัว/ตัว 0.28 ต่ำกว่าชุดเกม ≈0.34 จะดูเป็นคนละสไตล์ที่ 115px (2) ภาพนิ่งเป็นท่าหมุนยืนขาเดียว ภาพนี้จะเป็นเฟรมพักของ A7-003 ทุกท่าต้องคืนมาที่นี่ จึงต้องเป็นท่ายืนพร้อมที่เท้าสองข้างแตะพื้น และ (3) ไฟล์ `provenance/generations.json` 15MB เป็น base64 ซ้ำกับ `sources/` ให้ตัดออกเหลือ metadata

```text
CODEX HANDOFF — ART-CHAR-REDESIGN-002 (fix of ART-CHAR-REDESIGN-001, Isolde only)
Read AGENTS.md, CLAUDE.md and docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md first. Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (not main). Create branch art/art-char-redesign-002. Add files only under incoming/ART-CHAR-REDESIGN-002/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond.

Goal: keep Odran exactly as delivered in PR #118 (incoming/ART-CHAR-REDESIGN-001/unit/odran.png, portrait, weapon — copy byte-for-byte; the owner/Claude review passed him). Redraw ONLY Isolde's static battle unit (mercs frame 9, id wila) so she matches the cast's scale and serves as the rest frame for her later animation set. Her portrait (40px check passed) and bell-staff weapon icon stay as delivered unless the new unit changes the staff design; then update the icon to match.

Verified facts (Claude, from the repository):
- Units: public/assets/art/units_mercs.webp, 2 columns of 512×512 cells; Isolde = frame 9, Cerise = frame 8, Corin = 6, Odran = 7 (src/game/visuals/assets.ts). Right-facing, no baked shadow, top ≥ y37, sole at y496 inclusive, pivot (0.5, 497/512), fit within 480×460.
- Measured on PR #118 packaged atlas: Cerise head (hair top → chin) ≈157px, body top → sole ≈456px; Isolde head ≈115px, body ≈410px; head/body ratio 0.28 vs the cast's ≈0.34. Cause: the long diagonal staff widened her bounds and the proportional fit shrank her whole figure.

Requirements for the new Isolde unit:
1. Scale: head height (hair top → chin) 145–165px and hair-top → sole 440–460px in the 512 cell, head/body ratio 0.32–0.36, same chibi proportion as Cerise/Corin/the original mercenaries. Size the figure first; the staff must fit around her, never shrink her.
2. Pose: grounded ready stance — BOTH feet on the ground line (sole y496), weight balanced, facing right, readable at 115px. No mid-spin, no single-foot or airborne pose. This frame becomes the rest/return frame of every A7-003 move.
3. Staff: keep the identity (bell cluster, short attached streamers, dark shaft, brass fittings). Hold it more upright (about 10–30° from vertical) or planted at her side so it stays inside 480×460 at full figure size; bells may sit above her head but stay ≥ y37. Streamers remain attached to the bell cluster.
4. Keep all must-not rules from ART-CHAR-REDESIGN-001 NOTES (no fans, orbiting ribbons, ruffled skirt, harem trousers, braid, crescent ornament, purple/lilac/coral/teal main palette). Keep her face, short silver-streaked dark hair, ochre half-cape, cream fitted legs and navy top so the portrait still matches.
5. Real alpha, no checkerboard, no text, full staff inside the frame.

Deliverables (same structure as 001): unit/isolde.png (512×512 RGBA), unit/odran.png copied unchanged, packaged/units_mercs.webp (frames 7 and 9 replaced, every other cell and pixel identical to the base — assert it), packaged gear/portrait atlases only if the icon changed, sources/ (untouched generator output), prompts.json, validation.json (SHA-256 + bytes + measured head height, body height, head/body ratio, both-feet contact rows), review/lineup.png (Corin, Odran, Cerise, Isolde at 115px on the forest background + black silhouettes, with a horizontal guide at Cerise's chin and hair top), NOTES.md, package.py, verify_remote.py.
Provenance: do NOT store base64 image data in JSON (PR #118's provenance/generations.json was 15 MB duplicating sources/). Record generation id/settings/paths only.

Acceptance (Claude checks before owner review): head 145–165px, body 440–460px, ratio 0.32–0.36, both feet touching y≈496, untouched atlas cells pixel-identical, Odran byte-identical to PR #118, file sizes not larger than the current atlases. Push with normal git, fetch back, verify every SHA-256 and decode every image with Pillow. Owner visual approval is required; CI or these checks are not approval. No merge, no runtime integration.
```

> **พัก (เจ้าของ OD-14, 2026-10-30):** จำกัดอาชีพละ 1 ตัว โอดราน/อิโซลด์พัก ห้ามส่ง/ทำ prompt 2 นี้จนกว่าเจ้าของสั่งเปิดอาชีพละ 2 ถ้า Codex เริ่มแล้วให้หยุดและเก็บงานใน branch โดยไม่ต้องเปิด PR

### prompt 2 — ชุดท่า A7-003 (เจ้าของอนุมัติภาพนิ่ง PR #120 และสั่งส่งทันที 2026-10-30)

เจ้าของ: “อนุมัติ ขอ Prompt สร้าง animation เลย” — seed ใช้ไฟล์จาก PR #120 ได้เลย ไม่ต้องรอ Claude นำเข้าเกม (Claude นำภาพนิ่งเข้าเกมคู่ขนาน ตัวเลข/พิกเซลต้องตรง sha ด้านล่าง)

```text
CODEX HANDOFF — ART-UNIT-ANIMATION-A7-003 (art only)
Asterveil · Fateweave: battle body animation strips for the redesigned Odran (id thiran, Saint) and Isolde (id wila, Dancer)

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md and docs/handoffs/CODEX-A7-DANCER-REDRAW-TH.md first. Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (not main). Create branch art/art-unit-animation-a7-003. Add files only under incoming/ART-UNIT-ANIMATION-A7-003/. Do not change src/, tests/, public/, .github/, existing art or earlier incoming folders. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

SEEDS (owner-approved 2026-10-30; fetch branch art/art-char-redesign-002, PR #120):
- Odran: incoming/ART-CHAR-REDESIGN-002/unit/odran.png  sha256 ca7a30b361eb8e7fd8764cacfd7e56b7cd3f13d3a701586b0b7ee54a92a61ccf
- Isolde: incoming/ART-CHAR-REDESIGN-002/unit/isolde.png sha256 e6d80253147ac8b0cd52edae6c211417fb30779b89b2524963ee724f12b530ba
Verify both hashes before use and copy them byte-for-byte into seeds/. 512×512 RGBA, facing right, sole on y496 (logical ground y497), head (hair top → chin) Odran ≈ as seed, Isolde ≈157px, head/body ≈0.34. Every frame keeps that exact face, hair, costume, implement and the SAME head size relative to the body as the seed, including crouched, spinning and fallen frames (a lying body is as long as the standing seed). Do NOT give the generator the old A7-001 thiran/wila strips, Corin (metta) or Cerise (lalin) as image input; they are a different look.

MOVES — the slots match the runtime map in src/game/visuals/unit-frames.ts so integration only swaps the atlas. Actions: 6 frames, chronological, frame 1 = ready (seed pose), frames 2–3 prepare, frame 4 = contact, 5 follow-through, 6 = back to ready. Reactions: 4 frames, frame 1 = ready. Timing weights per frame (for previews only): actions 1, 1.2, .75, 1, .8, 1; reactions .8, 1, .9, 1.

Odran — broad planted gatewright; every move grows out of his low guard with the hinge gauntlets; heavy, deliberate wind-up, weight absorbed through the legs. Never Corin's straight forward punch or tabard swing.
1. attack (attack / saintstrike / vowstrike): ready → draw the large right gauntlet back low → drive a heavy hooking gauntlet blow forward-right → extended blow with planted feet → pull back into guard → ready
2. arc (saintarc, sweep across the front row): ready → load shoulder and coil left → sweep the gauntlet forearm horizontally across his front → broad follow-through → unwind → ready
3. communion (communion / sharewound, heal-transfer support): ready → bring both gauntlets together at the chest, head bowed → turn and open the left palm toward an ally behind him (screen left) → sustained open-palm offering → lower → ready
4. lastlight (heavy finisher): ready → deep crouch, both gauntlets gathered low → drive a heavy rising two-handed blow → extended follow-through → lift out of the stance → ready
5. hit: ready → recoil and wince, gauntlets still up → catch balance → ready
6. block: ready → raise both gauntlets crossed like a gate → absorb the weight low → reset guard
7. down: knees give way → one gauntlet and knee reach the ground → sink sideways → lie unconscious and hold (does not get up)

Isolde — narrow, light dancer with the bell-staff; moves are staff spins, sweeps and rhythmic staff taps on the ground. Never fans or ribbons; the short streamers stay attached to the bell cluster.
1. attack (basic attack): ready → step back, staff drawn back → sweep the bell end forward-right → extended sweep → recover the staff upright → ready
2. partner (cadence / duet / deepbeat, ally support): ready → tap the staff butt on the ground → half-turn toward an ally behind her (screen left) with the bells raised → bells held up, small sway → turn back → ready
3. circle (rounddance, whole party): ready → crouch and swing the staff out → full turn with the staff circling around her body → staff completes the circle overhead → land the turn → ready
4. closing (closingstep, finishing step): ready → light step forward-right → pivot on the front foot, staff raised high → bring the staff down to strike the ground in front → hold the strike → ready
5. echo (echofoot): ready → lift one knee, staff upright → stamp the foot down while shaking the bells → second smaller stamp/echo → settle → ready
6. hit: ready → recoil, staff pulled in → catch balance → ready
7. block: ready → staff held across the body in both hands → absorb the weight low → reset
8. down: knees give way → staff falls to her side → sink → lie unconscious and hold (does not get up)

GENERATION: one whole continuous strip per move in a single edit request (never frame by frame), the seed attached as the model, transparent background, wide clear gutters between figures. One shared scale per character across all strips, equal to the seed; feet on the same ground line except intended airborne frames. Body only: no VFX, glows, particles, motion lines, shadows or text baked in. Allow room for the full staff and gauntlets; never crop the implement.

QUALITY GATE before delivery: run python3 scripts/unit-anatomy-audit.py --cells on every strip against its seed (median head scale <= 1.15, every measured frame <= 1.20; inspect not-measured frames by eye and say so). Do not deliver a failing strip as final; regenerate it or list it as missing in NOTES.md. Supply R2 only where a move is genuinely ambiguous, and mark the recommended one.

DELIVERABLES (same layout as incoming/ART-UNIT-ANIMATION-A7-001 and A7-002): seeds/ + seeds.json, raw/ (untouched generator strips), spaced/ and cells/<character>-<move>/000.png (seed) + 001…, <character>-preview-390.png comparing every frame with the seed at one scale, audits/ (audit JSON + stdout), prompts.json (exact prompts, references, generation ids — no base64 image data in JSON), strips.json (move → frames, slot order above, shared scale, offsets), validation.json + SHA256SUMS, NOTES.md (Claude handoff), build_handoff.py, verify_remote.py.

Push with normal git, fetch back, verify every SHA-256 and decode every image with Pillow. Owner artwork selection and later in-game motion approval are required; offline checks and CI are not approval. No merge, no runtime integration (Claude packs the atlases, replaces the thiran/wila entries and captures real 390px clips).
```

---

## 30. ART-CHAR-CLASS-NEW-002 — เคล (นักมวย), วินน์ (นักสาป), แอสทริด (โหราจารย์) แบบเดียวต่อตัว (เจ้าของยืนยัน 2026-10-30)

ที่มา: OD-14 จำกัด 15 อาชีพ อาชีพละ 1 ตัว; เจ้าของยืนยันเคล/วินน์/แอสทริด (“ยืนยัน ขอ prompt”) ทิศทางที่ Claude เลือกจาก concept ART-CHAR-CLASS-NEW-001 (เจ้าของไม่เคยเลือก A/B): เคล = Martial **B**, วินน์ = Hexer **A**, แอสทริด = Seer **A** ภาพเท่านั้น Claude นำเข้า/ต่อ atlas/ทำกฎใน P03 ภายหลัง ชุดท่าแอนิเมชันสั่งแยกหลังภาพนิ่งผ่าน

```text
CODEX HANDOFF — ART-CHAR-CLASS-NEW-002 (art only)
Asterveil · Fateweave: one final static design each for the three new classes — Kael (Martial), Wynne (Hexer), Astrid (Seer)

Read AGENTS.md, CLAUDE.md, docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md and docs/design/OWNER_DECISIONS_TH.md (OD-14) first. Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (not main). Create branch art/art-char-class-new-002. Add files only under incoming/ART-CHAR-CLASS-NEW-002/. Do not change src/, tests/, public/, .github/, existing art or earlier incoming folders. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. The group is the ค่ายทหารรับจ้าง; never use the word ม่านเวล.

GOAL: ONE finished design per character (no option sets), recognisable by silhouette at the 115px battle size and distinct from every current ally: Aegis, Lyra, Eira, Seren, Garran, Mira, Toma, Sefa, Brann, Lio, Corin, Cerise (public/assets/art/units.webp and units_mercs.webp; cell map in src/game/visuals/assets.ts). Odran and Isolde are parked; avoid copying them too.

DIRECTION (develop these concept boards into final characters; boards are references, not finished art):
1. Kael — Martial artist, front row, id kael, Thai name เคล. Base: incoming/ART-CHAR-CLASS-NEW-001/02_martial_artist/concept_B.png (single topknot, bare forearms with hand/forearm wraps, low open-palm guard, gold waist sash, leg wraps and sandals; palette #A76A3B #DCA647 #644737 #F0DFC1 #353039 #E7BC70). Story: trained discipline so he no longer fights in anger — calm, controlled, grounded. No weapon, no armour plates, no gold pauldrons, no tabard, no prayer beads (that is Corin, who also fights with fists). Inner energy is never baked into the static unit.
2. Wynne — Hexer, back row, id wynne, Thai name วินน์. Base: incoming/ART-CHAR-CLASS-NEW-001/03_hexer/concept_A.png (hood with drooping tips, stitched cloth doll held close, hanging talismans, crimson thread; palette #342D40 #675064 #A88F88 #732F43 #D3BA9A #E6D4C4). Story: a doll-maker who gathers threads torn at the frontier. Quiet, careful hands; the doll and a crimson thread loop are her identity. Not a skull/necromancer look; no staff; not a mushroom cap shape (Hollow Mycon is a foe).
3. Astrid — Seer, back row, id astrid, Thai name แอสทริด. Base: incoming/ART-CHAR-CLASS-NEW-001/01_seer/concept_A.png (crescent-split mantle with star pattern, astrolabe rings at the side, short silver-lavender hair, gold star pin; palette #202C50 #68608D #B6B9D3 #D9C68A #453C62 #ECE2D3). Story: a star-chart maker who accepts that fate can still choose. Must read differently from Eira (pointed hat + staff): no hat, no staff; the astrolabe rings stay attached/near her hand, not orbiting the whole body.

STATIC BATTLE UNIT (rest frame for the later animation set): 512×512 RGBA per character, facing right, real alpha, no baked ground shadow, no text. Grounded ready stance with BOTH feet on the ground line (sole bottom at y496 inclusive, runtime pivot (0.5, 497/512)), figure top ≥ y37, fits 480×460. Same chibi proportion as the cast: head (hair top → chin) 145–165px, hair top → sole 440–460px, head/body ratio 0.32–0.36. Size the figure first; props must fit around the figure and never shrink it (PR #118's Isolde was shrunk by a diagonal staff). Kael is the broadest; Wynne and Astrid are back-row casters but not smaller than Seren/Eira.

PORTRAIT: 512×512 painted closeup per character with a painted background, same face/hair/costume as the unit; must read at 40px (check like incoming/ART-CHAR-REDESIGN-001/review/portraits-40.png).

WEAPON / GEAR ICON: 128×128 RGBA, item max extent 112px, same painted style as public/assets/ui/equip/gear_items.webp: Kael = his hand/forearm wraps (pair), Wynne = the stitched doll on its crimson thread, Astrid = the astrolabe ring set.

SKILL ICONS: 256×256 painted icons in the style of public/assets/ui/skill_icons.webp (see incoming/ROSTER-30-BATCH-1/icons for the latest 12). No text, no numbers, readable at 44px, each distinct within its class:
- Kael: gatherfist (one focused strike that gathers inner energy, 1 glowing pip), releasefist (all energy released in one blow, 3 pips bursting), flowfist (flowing combo that gathers extra energy), circlefist (circular sweep hitting the whole front row), storedfist (heavy strike holding energy in, pips kept), perfectfist (single perfect finishing blow, 3 pips consumed)
- Wynne: threadhex (one crimson thread knot / curse stack), lifetoll (a tally/toll tag binding a cursed foe who pays when acting), wovenhex (threads woven across the whole front row), longthread (one long trailing thread, lasting curse), tollring (a ring of toll tags around several cursed foes), knothex (a double tight knot, two stacks)
- Astrid: deflectfate (an incoming strike bent away to another foe), turncycle (a dial turning one notch), crossing (two fate lines crossing, redirect + small hit), doubledial (a dial turning two notches), starneedle (a single star needle bolt), readorbit (an orbit chart revealing the next two marks)

DELIVERABLES: unit/{kael,wynne,astrid}.png, portrait/{kael,wynne,astrid}.png, weapon/{kael,wynne,astrid}.png, icons/<skill-id>.png (18), sources/ (untouched generator outputs), prompts.json (exact prompts, references, generation ids — NO base64 image data in any JSON), validation.json + SHA256SUMS (bytes, SHA-256, decode, bounds, measured head height, body height, head/body ratio, both-feet contact columns at y496), review/lineup.png (all 12 current allies + the 3 new units at 115px on the forest battle background + black silhouettes, with guides at a reference ally's hair top and chin), review/portraits-40.png, review/icons-44.png (all 18 icons at 44px on the dock navy), NOTES.md (Claude handoff), package.py, verify_remote.py. Deliver standalone cells only — do NOT repack units_mercs/portraits_mercs/gear_items/skill_icons atlases (another intake is changing them; Claude appends the new cells).

ACCEPTANCE (Claude checks before owner review): head 145–165px, body 440–460px, ratio 0.32–0.36, both feet touching y≈496, every image decodes, silhouettes distinct from the current cast at 115px, icons readable at 44px, no repository file outside the package changed. Push with normal git, fetch back, verify every SHA-256 and decode every image with Pillow. Owner visual approval is required; these checks and CI are not approval. No merge, no runtime integration, no rules/content/save/balance changes.
```

## 31. ART-VFX-REWORK-001 — เอฟเฟกต์ของสกิลที่ปรับใหม่ (พิษ, พายุคม, ก้าวเงา, พลังเวท/ปะทะ)

ที่มา: Claude ตรวจคลิปทบทวน motion ของขั้น 5–6 (2026-11-07) แล้วพบว่า กลไกใหม่ยังไม่มีภาพของตัวเอง เห็นเพียงตัวเลขลอยกับวงแหวนเดิม เจ้าของตอบว่า "ตามที่คุณแนะนำเลย อะไรต้องแก้ไข ขอ prompt codex" งานนี้เป็นงานภาพอย่างเดียว ไม่แตะกติกา ตัวเลข หรือเซฟ

เจ้าของสั่งเพิ่ม 2026-11-07: "เดี๋ยวจะให้ codex ทำภาพและเอาเข้าเกมเองเลย" — รอบนี้ Codex ทำทั้งภาพและนำเข้าเกม (ข้อ "NOT YOURS" ด้านล่างจึงไม่ใช้กับรอบนี้) ให้ทำตาม skill `.claude/skills/fateweave-art-intake/SKILL.md`: pack แบบ lossless, route จาก event จริงในโค้ดภาพ (`src/game/visuals/`) เท่านั้น ไม่เปลี่ยน rules/save/ตัวเลข/playback timing, รัน `npm run coverage:presentation`, typecheck/lint/test/build และ Playwright ที่เกี่ยวข้อง แล้วอัดคลิปจริง 390px ให้เจ้าของดู PR ต้องผ่าน quality + browser การอนุมัติ motion ยังเป็นของเจ้าของ

```text
CODEX HANDOFF — ART-VFX-REWORK-001

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (NOT main). Create branch art/art-vfx-rework-001. Add files only under incoming/ART-VFX-REWORK-001/. Do not change src/, tests/, public/, .github/ or existing art. Open a PR into the base branch; do not merge. Original artwork only; nothing from Asterveil: Rise Beyond. Never use the word ม่านเวล.

GOAL: give five reworked mechanics their own readable effect layers. Today they reuse old art and only a floating number tells the player what happened. Effects only; the game routes them from real battle events and keeps all timing.

READ FIRST: docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md; docs/combat-presentation/vfx-art-direction/README_TH.md (palette, blend rules, things not to do); incoming/ART-VFX-SONG-SHADOW-002/ (exact package format to repeat: art-vfx-three-beat-v1 layers.json, layout.json, generation-prompts.json, validation.json, SHA256SUMS, package.py, verify.py, storyboard-390.png, comparison board); public/assets/fx/blade_fx.* and incoming/ART-VFX-BLADE-001/ (current Sefa blade art to stay consistent with); public/assets/fx/arcane_seal_fx.* and public/assets/fx/bolt_fx.* (current Eira art); src/core/battle/engine.ts lines ~214–223, 319–330, 1068–1072, 1287–1295, 1333, 1362–1366, 1414–1460, 1588 (the real events each effect must match — read them, do not guess).

CHARACTER SEEDS (placement reference only, not new character art): Sefa = public/assets/art/units_mercs.webp cell 3; Kael = units_mercs.webp cell 10; Eira = public/assets/art/units.webp cell 2 (id weaver); enemy placement = foes sheet as in src/game/visuals/assets.ts. 512px cells, ground line y≈497. Heroes stand on the lower half facing up-right toward foes; foes on the upper half.

CONFIRMED SEMANTICS (from engine.ts; the art must claim nothing more):
1. venom_coat (Sefa, skill knives "เคลือบพิษ"): she hits one foe, then her blades are coated for her next 3 hits. Event 'venom' on Sefa herself. Effect: a sickly green-violet sheen runs along her two daggers and drips once. Anchor: caster hands. No hit flash (the hit already has blade art).
2. venom_stack (each coated hit that lands, and a small reusable status mark): event 'venom' on the foe with amount = stacks 1–3 (max 3). Effect: a small poison bloom at the foe's waist, plus ONE compact status emblem (a drop/fang shape, ~28–36 px on a 390 px screen) that the code repeats 1–3 times beside the foe. No numbers or text baked in. Also a quiet round-end tick (venom bites as each round ends): a short inward green pulse, 3 beats, smaller than the bloom.
3. venom_burst (skill disarm "ระเบิดพิษ"): pops every stack on one foe (6 damage per stack) and splashes half onto that foe's row neighbours. Effect: gather on the foe (green-violet inward), one sharp toxic burst at foe centre, then a low sideways splash that can be placed separately on each neighbour. Supply the splash as its own small layer. Only plays when stacks exist.
4. blade_storm (skill backstab "พายุคม"): exactly 4 separate hits of 6 on one foe; the hit loop stops early if the foe falls. Effect: ONE short crossing slash per hit, 4 visibly different angles (supply 4 slash variants, so the code can play them in order), plus one final settle (steel-blue afterimage ring at the foe's feet). Keep the language of the current blade_fx (steel-blue, cold white core). Not one big slash; not a 4-in-1 baked image.
5. shadow_step_hit (skill evade "ก้าวเงา", power 8): Sefa hits one foe for 8 AND becomes evading until her next turn. Effect A (on foe): a quick shadow-cut — a dark-violet blur line that ends in a small cut flash. Effect B (on Sefa): she leaves a translucent afterimage wisp at her feet that reads "she is not quite there". Do not draw a shield or a parry; a dodge only happens later if an enemy attacks her, and the existing song_shadow evade layer still marks readiness — make B match it (steel-blue smoke) rather than replace it.
6. arcane_charge / arcane_release (Eira): whenever her bolt lands she gains 1 arcane charge (max 3) — event 'arcane' amount +1 on Eira; skill dispel "ปลดพลังเวท" spends all charges (8 extra damage each) — event 'arcane' amount −N. Effect: (a) charge gain: one small violet-gold mote that settles beside Eira's hand; supply ONE mote emblem the code repeats 1–3 times; (b) release: the motes snap together at her hand and pour into the spell — a short brighter flare, sized so 1, 2 or 3 charges can be shown by scale (code scales it). Keep the current arcane_seal / bolt palette.
7. clash (Kael, skill storedfist): when his stored fist meets an enemy's announced move, event 'clash'. Effect: a two-sided impact — warm orange from Kael's side, cold enemy-violet from the other — meeting at one bright point with a short shock ring. Anchor: target centre, oriented toward the hero side. No numbers.

LAYERS: every effect = separate 256×256 straight-alpha PNGs, three beats (prepare / peak / end) unless stated (blade_storm: 4 slash variants + 1 settle; status emblems: 1 frame each). Real alpha; no painted checkerboard; ≥12 px clear padding. One common scale per effect across its beats. Record pivots as normalized canvas coordinates; anchors exactly: caster hands, target centre, target waist, target feet, caster feet.

SIZE ON SCREEN (390 px wide): status emblems 28–36 px; venom bloom, venom tick, arcane mote 40–60 px; venom burst, clash, release peak 70–100 px; blade_storm slash ≈ the current blade_fx backstab slash width; shadow afterimage ≈ the current song_shadow evade width (do not apply the old 1.7× multiplier).

TIMING (proposals only; Claude fits them inside the existing stage timing without changing total duration, event order, fast playback or reduced motion): coat 0–120–260–420 ms; stack 0–80–200–320; tick 0–100–260; burst 0–180–300–520 (+ splash 300–520); blade_storm one slash each ~110 ms, settle 440–640; shadow cut 0–90–220, afterimage 0–200–600; arcane gain 0–120–320, release 0–140–260–460; clash 0–100–180–380.

PALETTE: poison = sickly green (#7ee08a-ish) with violet shadows, never neon full-screen; blades = existing steel-blue/cold white; arcane = existing violet-gold; Kael = warm orange/gold; enemy side = cold violet. Additive only for small cores; normal alpha for coloured edges. Must stay readable over the navy rift backdrop and must never cover faces, HP bars, names or status labels.

VARIANTS: R1 for all. Also an R2 for venom_stack emblem only (drop shape vs fang shape); recommend one in NOTES.md.

DELIVER: source/ (byte-identical generator output, one effect per call), R1/ (and R2/ for the emblem) layers, references/ (seed crops used), generation-prompts.json, layout.json, layers.json (art-vfx-three-beat-v1), storyboard-390.png (exact 390 px static placement with the seeds: one row per effect, showing 1/2/3 stacks and 1/2/3 charges with the repeated emblems), comparison-100px.png (old reused art vs new), NOTES.md (blend per layer, pivots, reduced-motion still per effect, any deviation), package.py, verify.py, validation.json, SHA256SUMS.

DELIVERY CHECK: push with normal git (no API upload of images; PR #90 was once cut at ~768 KB), fetch the branch back, compare SHA-256 of every file with validation.json, and fully decode every PNG with Pillow. Report results in the PR.

NOT YOURS: atlas packing, code routing, tests and in-game clips — Claude does these. Artwork selection and motion approval are the owner's decisions; technical checks and CI are not approval.

RETURN: incoming/ART-VFX-REWORK-001/
```

## 34. ART-MAP5-EVENTS-001 — เครื่องหมายเหตุการณ์ข้างทางของแผนที่ 5 เหมืองผลึกร้าง (4 ชิ้น)

ที่มา: เจ้าของสั่ง 2026-11-27 “brief ภาพสำหรับเครื่องหมายเหตุการณ์ในแผนที่ 5” PR #366 ทำเหตุการณ์ข้างทางครบ 4 อย่างแล้ว แต่เครื่องหมายบนแผนที่ยืมภาพจาก `public/assets/world/map_props.webp` (เซลล์เดิมของพ่อค้าเร่ ผู้เดินทาง ซากค่าย ฯลฯ) แล้วย้อมสีด้วย CSS เท่านั้น Claude เลือกยืมเอง ยังไม่ใช่การอนุมัติภาพจากเจ้าของ

**ตรวจจากของจริงแล้ว (2026-11-27)**

| รายการ | ข้อเท็จจริง | ที่มา |
|---|---|---|
| เหตุการณ์ | `mine-trapped-worker` kind `trapped` (6,13) อุโมงค์ตะวันตก · `mine-ore-cart` kind `cart` (5,23) ลานคนงาน · `mine-fresh-vein` kind `vein` (18,13) อุโมงค์ตะวันออก · `mine-ore-merchant` kind `ore-merchant` (19,21) ขอบลาน | `src/content/world/chapter-mine.ts` บรรทัด 68–75 |
| ฉากและทางเลือก | คนงาน: “หินถล่มทับทางแคบ เสียงคนงานเคาะเรียกอยู่หลังกองหิน” · ช่วยขุดออก/เดินผ่าน · รถแร่: “รถแร่คันหนึ่งค้างอยู่บนรางเก่า ผ้าใบคลุมของใช้ที่คนงานไม่ได้ขนออกไป” · สายแร่: “ผนังอุโมงค์แตกเผยสายแร่ที่ยังเรืองแสง” · พ่อค้า: “ตั้งตาชั่งไว้ที่ปากเหมือง รับซื้อแร่เป็นทองและมียาขายด้วย” | `src/ui/th.ts` `eventText` บรรทัด 634–637 |
| วิธีวาดตอนนี้ | `<span class="event-mark sprite" data-kind=…><b class="map-prop"></b><i>!</i></span>` ช่องละ `--t` = **48 CSS px** (ทั้งที่ 390px และบนเดสก์ท็อป) พื้นหลัง `map_props.webp` 512×256 = 4×2 เซลล์ ยืม: คนงาน=ผู้เดินทาง (0,1) ย้อมซีเปีย · รถแร่=ซากค่าย (1,0) ย้อมซีเปีย · สายแร่=ศาล (2,0) หมุนเฉดสีเขียวน้ำเงิน · พ่อค้าแร่=รถพ่อค้าเร่ (3,0) | `src/ui/world-ui.ts:371–372`, `src/ui/game-feel.css:555–574,659` |
| เครื่องหมาย “!” | วงกลมเล็กกว้าง 30% ของช่อง อยู่กลางบน ตั้งแต่ 2% ถึง 32% ของความสูงช่อง เด้งขึ้นลงเมื่อไม่ลดการเคลื่อนไหว (`event-bob`) พ่อค้าแร่ใช้สีเขียวมิ้นต์ — ภาพต้องไม่ให้จุดสำคัญ (หน้า/มือ/ตาชั่ง) อยู่ใต้วงนี้ | `game-feel.css:568–574` |
| จบเหตุการณ์ | `.event-mark.done { display: none }` — เหตุการณ์ที่จบแล้วซ่อนทั้งอัน **พ่อค้าแร่ไม่หายและพ่อค้ารอตลอดรอบ** จึงไม่ต้องมีเฟรม “จบแล้ว” | `world-ui.ts:742–744` |
| รูปแบบพร็อพเหมืองที่เป็นแบบอย่าง | `mine_decor.webp` 768×640 = 6×5 เซลล์ **128 px** จุดยึดกลางล่าง `footY` 124 จาก 128 (`anchor [0.5,1]`) แสดงที่ 48 CSS px สร้างด้วย ImageGen แล้ว `build.py` จัดแอตลาส ไฟล์ตรวจ 60 px/ช่อง | `incoming/ART-WORLD-MINE-PROPS-001/` (`NOTES.md`, `prompts.json`, `runtime/decor_mine.json`), `src/game/visuals/world-art.ts:32–40` |
| ของที่มีอยู่แล้ว ห้ามซ้ำ | `ore_cart` (รถแร่เต็มแร่เขียว บนราง ใช้กับปริศนารถแร่) · `glow_crystal` และผลึกเขียวชุด extras (กลุ่มผลึกตั้งตรงบนหินชนวน) · คนงานไม่ถูกสิง 2 ท่า (นั่งยอง และยืนถือตะเกียง: เสื้อกั๊กน้ำตาล ผ้าพันคอแดง ผมน้ำตาล สัดส่วนจริง) · ลังเก็บ/ถังไม้/จอบพลั่ว/กองแร่ | `mine_decor.webp` (ตรวจด้วยตา) |
| NPC ที่ห้ามหน้าตาชน | ลุงบอร์ก (หัวล้านหนวดแดงส้ม แว่นกอกเกิลบนหัว กันเปื้อนน้ำตาล) · พีโน่ (หมวกปีกเหลืองขนนกขาว เสื้อคลุมม่วง) · ครูฮัลดา (ผมเงินถักเปียยาว เคราขาว กั๊กแดง) · มิมี่ (ผมมวย แว่นกลม เสื้อน้ำเงิน) · เฟิร์น (ผมชมพูหยิก ผ้าคาดผม) · คาเอล (ฮู้ดขาว นกฮูก) และตัวละครรับสมัครบนแผนที่ (แบรนน์, เคล) | `public/assets/lobby/npc/npc_busts.webp`, `units_mercs.webp`, `portraits_mercs.webp` |
| สี/แสงของแผนที่ 5 ที่อนุมัติแล้ว | พื้นลานสว่างโทนครีมทองมีลายฟิลิกรีทอง ส่วนอุโมงค์เป็นหินชนวนมืด มีความมืดรัศมี 1 ช่อง โค้ดลงสีชั้นมืดทับพร็อพ ผลึก/แสงเป็นเขียวมรกต ไม้สีสนิม หินชนวนเทาน้ำเงิน แสงจากบนซ้าย | `docs/validation/map5-mine/README_TH.md` (#357–#363), `incoming/ART-WORLD-MINE-001/preview/map-5-lit.png`, `map-5-dark.png`, ภาพ `props-2026-11-26/09-props-yard.webp` |

**สิ่งที่ Claude ตัดสินใจเอง (ถ้าเจ้าของไม่ตอบ ใช้ตามนี้)**
1. คนงานติดอยู่และพ่อค้าแร่เป็นตัวคน → วาดแบบ **semi-chibi** ตามกติกาเจ้าของ 2026-11-26 ส่วนรถแร่และสายแร่เป็นพร็อพ คงลายเส้นพร็อพเหมืองเดิม (วาดสีแบบภาพวาด เส้นขอบชัด สีสนิม/ชนวน/มรกต) คนงานไม่ถูกสิง 2 ท่าในลานยังเป็นสัดส่วนจริง ถ้าเจ้าของไม่ชอบความต่าง จะสั่งวาดใหม่ภายหลัง
2. รูปแบบไฟล์: แอตลาสเดียว `mine_events.webp` 512×128 (4 เซลล์ × 1 แถว) เซลล์ 128 px จุดยึดกลางล่าง footY 124 เหมือน `mine_decor` Claude เป็นผู้ต่อเข้าเกมด้วย CSS ต่อ `data-kind` (ในโซนเหมือง) และเพิ่มเข้า preload ของแผนที่ 5 ภาพนิ่งเท่านั้น ไม่มีแอนิเมชัน (โค้ดเด้ง “!” และอาจเพิ่มแสงวูบของสายแร่เอง)
3. ไม่มีเฟรม “จบแล้ว” (เหตุผลในตาราง) และไม่มีเงาใต้เท้า (เกมไม่วาดเงาให้พร็อพ แต่ภาพที่มีเงาบางเบาติดตัววัตถุได้เหมือน `mine_decor` ห้ามมีเงาลอยหรือวงแหวน)

**สิ่งที่เจ้าของต้องเลือกภายหลัง:** แบบคนงานติดอยู่ R1 หรือ R2 (Codex ทำ 2 แบบ แนะนำ 1) · อนุมัติภาพรวม 4 ชิ้นบนแผนที่จริง 390px หลัง Claude นำเข้า (การผ่านเทสต์ไม่ใช่การอนุมัติ)

```text
CODEX HANDOFF — ART-MAP5-EVENTS-001

Repository wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype (NOT main). Create branch art/art-map5-events-001. Add files only under incoming/ART-MAP5-EVENTS-001/. Do not change src/, tests/, public/, .github/ or any existing art. Open a PR into the base branch; do not merge it.

GOAL: four dedicated map markers for the side events of Map 5, the abandoned crystal mine. Today they borrow other props from public/assets/world/map_props.webp, tinted by CSS. Art only; Claude wires them into the game. Do not change rules, saves, text or timing.

READ FIRST: docs/handoffs/ANIMATION_PROMPT_QUALITY_TH.md; docs/handoffs/ART-PLACEMENT-RULES.md; incoming/ART-WORLD-MINE-PROPS-001/ (NOTES.md, prompts.json, build.py, runtime/decor_mine.json: the exact format and build approach to repeat); docs/validation/map5-mine/README_TH.md; incoming/ART-WORLD-MINE-001/preview/map-5-lit.png and map-5-dark.png; public/assets/world/mine_decor.webp, mine_tiles.webp, map_props.webp (current borrowed look); public/assets/lobby/npc/npc_busts.webp (people you must not resemble).

STYLE: original art only; never copy Asterveil: Rise Beyond. Characters are SEMI-CHIBI (owner rule 2026-11-26): big head, short thick limbs, clean outlines, saturated cel shading — in-game references foe_mirror_shade, foe_hunter, foe_ruin_bat, foe_water_spirit (public/assets/art/units_foes*.webp). Props keep the painted look of mine_decor.webp: crisp silhouette, warm rust wood, slate blue-grey stone, emerald crystal light, light from top-left, strong dark outline so each reads on both the pale cream-gold lit yard floor and the dark slate tunnel floor.

THE FOUR MARKERS (each a single static image, facing the player: 3/4 top-down view like mine_decor, the person turned slightly toward the viewer):
1. trapped — kind `trapped`, west tunnel. Scene: rockfall has blocked a narrow passage; a worker knocks for help from behind the rocks. Draw a heap of fallen slate chunks and a splintered timber with a dark gap; a semi-chibi worker is half visible in the gap: a yellow-orange hard cap with a small lamp, round dusty face, grey-green overalls, one hand raised and knocking on a rock. R1: head and one raised hand visible. R2: head, both hands pressed against the rocks, a few fallen pebbles. Not a corpse, no blood, no gore. Must NOT resemble the existing miners (brown vest, red scarf, brown hair, lantern) or any camp NPC.
2. cart — kind `cart`, workers' yard. Scene: an old ore cart left behind, canvas tarp over the belongings the workers did not carry out. Draw a small wooden cart with iron rims, slightly tilted with one wheel off its track, a dusty tan-grey canvas tarp tied with rope over a lumpy load, one corner lifted to show a potion bottle neck and a rope coil. It must differ clearly from the existing ore_cart (full of green ore, on rails): no ore heap, no rails, tarp is the main shape, no emerald.
3. vein — kind `vein`, east tunnel. Scene: a cracked tunnel wall exposing a fresh glowing crystal vein. Draw a single chunk of slate wall (about one tile, flat back, broken edge at the front) with a bright emerald seam running diagonally through it, a few small bright shards at the crack and loose rubble. It is a wall fragment with a vein, NOT a free-standing crystal cluster: do not repeat glow_crystal or the extras clusters. Also deliver a separate optional soft emerald glow layer (vein_glow, 128×128, additive-friendly, no hard edge) so the game can pulse it.
4. ore-merchant — kind `ore-merchant`, yard edge. Scene: an ore merchant has set up scales at the mine mouth, buying ore for gold and selling potions. Draw a semi-chibi merchant standing behind a small wooden counter: big round head, short stout body, wide-brimmed flat brown hat with a brass badge, burgundy waistcoat, rolled sleeves. No spectacles (Mimi), no goggles, no feathers, no beard, no pink hair, no hood. On the counter: a brass balance scale, a small crate of green ore, a leather coin pouch, two potion bottles (red, blue). No teal canopy (the roaming merchant cart already uses one). Friendly, one hand resting on the scale.
People to avoid resembling: Bork (bald, red-orange moustache, goggles, brown apron), Pino (yellow feathered hat, purple coat), Halda (long silver braid, white beard, red vest), Mimi (hair bun, round glasses, blue), Fern (pink curls, headband), Kael (white hood, owl), existing yard miners (brown vest, red scarf).

READABILITY AT DISPLAY SIZE: shown at 48 CSS px per tile (2× device pixels = 96 px) over a 390 px wide phone screen. A small round "!" bubble (about 14 px, tile x-centre, top 2–32% of the cell) bobs over the top of every marker. Keep faces, hands, the scale and the vein seam BELOW y = 44 of 128; the top 40 px may hold rock tops, hat brims, tarp peaks or timber only. Silhouette must read at 48 px. Check by exporting each image at 48 px and 96 px.

FORMAT (repeat mine_decor): straight-alpha PNG sources, final cells 128×128, anchor bottom-centre (0.5, 1), footY = 124 of 128, object width at most 112 px (≥8 px clear each side), top clear of the cell edge by ≥3 px, one common scale (the four should feel the same size as a tile prop; people about the height of the existing standing miner in mine_decor, not larger). Real alpha, no painted checkerboard, no ground slab or floor tile, no cast shadow, no ring, no text or letters of any kind. Generate each image on its own at ≥512 px, then downscale with Lanczos into the cell; do not draw in a 4-up sheet in one call (the earlier sheets cut props). Atlas: mine_events.webp 512×128, cells in order trapped (0), cart (1), vein (2), ore-merchant (3), lossless WebP; the vein_glow layer is a separate 128×128 file.

DELIVER under incoming/ART-MAP5-EVENTS-001/: source/ (byte-identical generator outputs, one per call), trapped_R1.png, trapped_R2.png, cart.png, vein.png, vein_glow.png, ore_merchant.png (128×128 each), runtime/mine_events.webp + runtime/mine_events.json (frames, anchor [0.5,1], footY 124; use the R1 trapped worker in the atlas and say so), preview/ (a) markers-48.png: the four at 48 px on a pale yard floor tile and on a dark tunnel floor tile, with the "!" bubble drawn on top at the right size, (b) markers-390.png: the four placed on a 390 px wide crop of map-5-lit.png at the real tile positions (6,13), (5,23), (18,13), (19,21) at 48 px per tile, (c) compare.png: old borrowed marker vs new, side by side, (d) people-compare.png: the two new people beside the existing yard miner and the six camp NPCs, to show they differ), prompts.json (every prompt used), seeds.json (reference crops used; ImageGen reports no numeric seed — say so), validation.json (SHA-256 of every file, dimensions, alpha coverage, bbox, footY per image), NOTES.md (what each shows, which variant of the worker you recommend and why, assumptions), build.py (reproducible, builds the atlas and previews from the sources).

DELIVERY CHECK: push with normal git (no API upload of images; PR #90 was once cut at ~768 KB), fetch the branch back, compare SHA-256 of every file with validation.json, and fully decode every PNG and the WebP with Pillow. Report results in the PR.

ACCEPTANCE: (1) each marker is recognisable from its scene without reading text; (2) semi-chibi people have big heads, short thick limbs, clean outlines, cel shading; (3) the cart is clearly not ore_cart and the vein is clearly not a free-standing crystal; (4) no resemblance to the listed NPCs or existing miners; (5) all four read on both floors at 48 px; (6) nothing important sits under the "!" bubble; (7) true alpha, correct cell size, footY 124, no cut edges; (8) files, hashes and previews match the list above.

NOT YOURS: atlas wiring, CSS, preload, tests, in-game clips and the screenshots on the real map — Claude does these. Artwork selection (R1 or R2) and approval are the owner's decisions; technical checks and CI are not approval.

RETURN: incoming/ART-MAP5-EVENTS-001/
```

**หลัง Codex ส่ง (Claude ทำ ใช้ skill `fateweave-art-intake`):** ตรวจแฮช/alpha/footY → แพ็ก `public/assets/world/mine_events.webp` + rev ใน `world-art.ts` + preload ใน `screen-images.ts` → CSS ต่อ `data-kind` (แทนเซลล์ยืมและ filter) → รัน `npm run coverage:presentation` และสเปกเหมือง → ภาพ 390px ให้เจ้าของเลือกแบบ/อนุมัติ

## 35. ART-UNIT-ANIMATION-LIFE-001 / 002 — ท่ายืนวนลูปและท่าชนะของฮีโร่ฝั่งเรา

ที่มา: เจ้าของสั่ง 2026-11-27 “ข้อ 8–10 ส่ง brief ให้ Codex” ทำข้อ 8 (idle loop 4 เฟรม) และข้อ 10 (ท่าชนะ 6 เฟรม) ส่วนข้อ 9 (เฟรมรับดาเมจ) ไม่ต้องทำ เพราะฮีโร่ทั้ง 15 ตัวมีครบแล้ว ชุด 1 นำร่องคือเอกิส ไลรา ไอรา เซเรน ส่งได้ทันที ชุด 2 (อีก 11 ตัว) ทำหลังเจ้าของอนุมัติ motion ชุด 1 ข้อเท็จจริงที่ตรวจแล้ว ตาราง seed และกล่อง prompt อยู่ใน [CODEX-HERO-LIFE-TH.md](CODEX-HERO-LIFE-TH.md)

## 36. ART-PET-HOME-003 — เฟอร์นิเจอร์ร้านชุดแรก 10 ชิ้น + ไอคอนร้าน + ไอคอน HUD 5 ปุ่มของบ้านสัตว์เลี้ยง

ที่มา: เจ้าของสั่ง 2026-12-03 (แผน [PET_HOME_PLAN_TH](../design/PET_HOME_PLAN_TH.md), OD-64: ของแต่งล้วน ซื้อด้วยทอง ไม่มีผลกับเกม) · Claude เขียน brief 2026-12-03 ตรวจกับโค้ดจริง: `src/core/world/pet-home.ts` (`HOME_FLOOR`, `cellRect`), `src/content/world/rules.ts` (`home`), `src/ui/pet-home.ts` (การวาดชิ้นงาน), `src/ui/pets.css` (`.home-piece`). ราคา ชื่อไทย และ id ในเกมเป็นงานของ Claude หลังรับภาพ

**กติกาการวางที่ภาพต้องตรง (ตรวจจากโค้ด):** พื้นห้อง = 12 คอลัมน์ × 6 แถว บนกรอบ 390×844 (x 7–93 %, y 50–79 %) หนึ่งช่อง ≈ 27.95 × 40.8 px ที่ 390 px (= 55.9 × 81.6 px ที่ 2×) เกมวาดแต่ละชิ้นให้ **กว้างเท่าพื้นที่วาง (w ช่อง) ชิดขอบล่างของพื้นที่วาง กึ่งกลางแนวนอน สูงตามสัดส่วนภาพ** (`left` = กึ่งกลาง, `top` = ขอบล่าง, `translate(-50%,-100%)`) ดังนั้นต้นฉบับกว้าง = w × 128 px เท่ากันทุกชิ้น (สเกลลงจอ ≈ 0.218) ชิ้นสูงยื่นขึ้นไปบังพื้นด้านหลังได้ ชิ้นทึบกั้นทางเดินของฮีโร่และสัตว์ ชิ้นเดินผ่านได้ (พรม/เบาะ) แบนติดพื้น

```text
CODEX HANDOFF — ART-PET-HOME-003
Asterveil · Fateweave: pet-home shop furniture (first 10), shop icon, HUD button icons

GOAL: Ten decorative furniture sprites that sit on the pet-home floor grid, one shop icon, and five HUD button icons. Cosmetic only; they are bought with gold in an in-game shop.

REPO: wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-pet-home-003. Add files only under incoming/ART-PET-HOME-003/. Do not change src/, tests/, public/, .github/ or docs/. Push with normal git (no API image upload), fetch the branch back, compare SHA-256 of every file with validation.json (hash every file except validation.json itself) and fully decode every PNG. Never use files from asterveil-rise-beyond.

READ FIRST: incoming/ART-PET-HOME-001/ (room_bg.png, table_fruit.png, bench.png, rug_a.png, rug_b.png, nest_*.png, NOTES.md, preview-390/) — the new pieces must look like they were drawn in the same session: same outline weight, saturated cel shading, warm wood palette, light direction and contact shadow. Also src/core/world/pet-home.ts (cellRect) and src/ui/pets.css (.home-piece). Art style (owner rule): semi-chibi, clean outlines, saturated cel shading; props are chunky and rounded, readable at ~60 px wide.
ROOM BACKDROPS (added 2026-12-04): the room now has nine owner-approved backdrops in public/assets/pets/home/room_<id>.webp (warm=room_bg, dusk, mint, rose, tent, crystal, treehouse, moonlake, starlight). Their floors range from warm wood to grey-violet stone and pale blue-grey. Every piece must read clearly on all of them: keep a dark outline and do not rely on matching one floor colour.

SCALE RULE: every sprite canvas is exactly (w cells × 128) px wide. The game draws it w cells wide (≈ 28 px per cell at 390 px viewport), bottom-centre anchored at the front edge of its footprint. The lowest non-transparent row (including a soft baked contact shadow) must be the last row of the canvas, and the base of the object must be horizontally centred; the object's base must fit inside the canvas width. Three-quarter front view, light from the same side as the shipped props. No cropped edges, no background, no ground plane, no text or numbers, no rarity frame, no pets, no characters, no real-world brands or religious symbols.

FURNITURE (id — Thai name — footprint w×h cells — solid or walkable — canvas px — idea):
1. bookshelf_low — ชั้นหนังสือเตี้ย — 3×1 — solid — 384×256 — squat wooden shelf, books of mixed colours, a small potted sprout on top
2. lamp_floor — โคมไฟตั้งพื้น — 1×1 — solid — 128×320 — slim brass stand, warm glowing shade (glow stays inside the canvas)
3. plant_pot — กระถางไม้ใบ — 1×1 — solid — 128×192 — round glazed pot with a leafy bush
4. tree_big — ต้นไม้ในร่ม — 2×1 — solid — 256×384 — small indoor tree with a round crown in a wooden tub
5. chest — หีบเก็บของ — 2×1 — solid — 256×160 — iron-banded wooden chest, lid closed, a ribbon of cloth
6. toy_box — กล่องของเล่นสัตว์เลี้ยง — 2×1 — solid — 256×160 — open crate with a ball, a rope bone and a plush mouse
7. climbing_post — เสาให้สัตว์ปีนเล่น — 1×1 — solid — 128×320 — rope-wrapped post with two cushioned platforms
8. fireplace — เตาผิงเล็ก — 3×1 — solid — 384×320 — stone hearth with a gentle fire and a short mantel
9. rug_moon — พรมจันทร์เสี้ยว — 4×2 — walkable (flat, same top-down tilt as rug_a) — 512×320 — navy rug with a gold crescent and star border (do not copy rug_a's star)
10. cushion_round — เบาะกลมนุ่ม — 2×1 — walkable (flat) — 256×128 — plump round floor cushion with tassels

ICONS (transparent PNG, 128×128, glyph inside a 112×112 safe area, bold silhouette, readable at 24–28 px on both #1b2233 and #8f5934 backgrounds, no text; same style as the furniture):
- icon_shop — shop button: a tiny armchair with a gold coin or price tag (no digits)
- hud_egg — hatch an egg: a golden speckled egg in a small nest
- hud_bowl — feed: a pet food bowl with a fruit and a bone-shaped biscuit
- hud_status — pet mood/status: a paw print with a small heart
- hud_play — let pets out to play: a ball with motion swooshes
- hud_chair — sit: a wooden chair, side view

DELIVERABLES: furniture/<id>.png (RGBA, exact canvas sizes above), icons/<name>.png (RGBA 128×128), preview-390/ (a) all ten pieces on the real room plate public/assets/pets/home/room_bg.webp at 390×844, plus the same layout on room_crystal.webp and room_moonlake.webp, placed bottom-centre on grid cells exactly as the game does, with the shipped table/bench/nest beside them for scale; (b) every piece and icon on #1b2233 and on #f2efe6 (edge check); (c) the six icons at 28 px and 44 px on #1b2233), manifest.json (id, file, w×h cells, walkable, canvas size, lowest-alpha-row, SHA-256), validation.json, NOTES.md with the generation prompts and any retries, and build_assets.py if you post-process.

ACCEPTANCE: (1) every furniture PNG is exactly the stated size, RGBA, transparent corners, no matte fringe on either test background, lowest alpha row = canvas bottom; (2) base centred, so on the room preview each piece looks planted inside its footprint; (3) distinct silhouettes — no two pieces confusable at 60 px wide; (4) same outline weight, palette and lighting as ART-PET-HOME-001 props; (5) icons recognisable at 28 px without text; (6) no text, characters, pets or brand marks; (7) tall pieces do not exceed the stated canvas; (8) SHA-256 matches after fetching back.

NOT YOURS: atlas packing, game ids/prices/Thai names, CSS, shop UI, tests, in-game clips — Claude does these. Artwork selection and approval are the owner's decisions; technical checks are not approval. If a piece fails the checks, deliver your best version and say which check it fails.

RETURN: incoming/ART-PET-HOME-003/
```

**หลัง Codex ส่ง (Claude ทำ ใช้ skill `fateweave-art-intake`):** ตรวจแฮช/alpha/ขนาด → แปลง WebP lossless ที่ `public/assets/pets/home/` → เพิ่มของใน `rules.home.furniture` + `FURNITURE_ART` (ราคา draft ที่เจ้าของไม่ได้กำหนด) → ไอคอนแทน emoji ปุ่ม HUD/ร้าน → ภาพ 390 px ให้เจ้าของเลือก/อนุมัติ (ถ้าเพิ่มของใหม่ต้องดูแล `maxPlaced` และ migration เซฟโดย skill `fateweave-rules-and-sim`)
## 37. ART-PET-HOME-004 — ภาพห้องบ้านสัตว์เลี้ยงอีก 3 ฉาก (ฉากหลังที่ผู้เล่นซื้อด้วยทอง)

> **2026-12-03:** ห้องชื่อ “เต็นท์พัก” แต่เจ้าของ “ฉากหลังไม่ติดว่าต้องเป็นเต้น เป็นอะไรก็ได้ หลายๆ ธีม” — 004 ส่งได้ตามเดิม ธีมใหม่ที่ฉากต่างกันจริงอยู่ใน [ART-PET-HOME-005](CODEX-TENT-ROOM-TH.md)

ที่มา: เจ้าของสั่ง 2026-12-03 “ทำภาพห้องวาดใหม่แต่ละแบบ ส่ง brief ให้ Codex เลย / เปลี่ยนฉากหลังห้องไม่ฟรี ต้องซื้อเหมือนกัน” · ฉากหลังในเกม (save v76, PR #432) ซื้อด้วยทอง 200 (draft) แล้วสลับฟรี ตอนนี้เป็นโทนสี CSS บนภาพ ART-PET-HOME-001 จนกว่าภาพจริงจะเข้า · id/ชื่อ/ราคาอยู่ใน `rules.home.backdrops` (`src/content/world/rules.ts`) Claude แปลงเป็น WebP และเปลี่ยน `tone` เป็นภาพ

```text
CODEX HANDOFF — ART-PET-HOME-004
Asterveil · Fateweave: three alternative pet-home room plates (purchasable backdrops)

GOAL: Three new room background plates, each a complete redraw of the existing cozy pet lodge in a different mood. Same layout and geometry as the shipped plate so every prop, pet and hero already in the game stands correctly on any of them.

REPO: wnau34-nptrn/asterveil-fateweave, base branch feature/fateweave-initial-prototype. Create branch art/art-pet-home-004. Add files only under incoming/ART-PET-HOME-004/. Do not change src/, tests/, public/, .github/ or docs/. Push with normal git (no API image upload), fetch the branch back, compare SHA-256 of every file with validation.json (hash every file except validation.json itself) and fully decode every PNG. Never use files from asterveil-rise-beyond.

READ FIRST: incoming/ART-PET-HOME-001/ (NOTES.md placement section, room_bg.png, prompts.json — reuse its wording and settings, nest/table/bench/rug PNGs, preview-390/), src/core/world/pet-home.ts (HOME_FLOOR: floor x 7–93 %, y 50–79 %), src/content/world/rules.ts `home` (backdrops, grid 12×6). Art style (owner rule): semi-chibi game world, clean outlines, saturated cel/painterly shading like the shipped plate.

KEEP IDENTICAL TO room_bg.png (same composition, only mood/palette/decoration change):
- 780×1688 RGB PNG; rows 0–843 the upper wall half; rows 844–1333 contain ONLY floor, with the playable area x 7–93 %, y 50–79 % of the 390×844 frame left empty and readable; rows 1334–1687 continue the horizontal planks behind the DOM HUD.
- Same structure and positions: back wall facing the viewer, one tall arched window in the centre, a wall lamp on each side, a bookshelf on the right, the paw-print cloth banner top-left, hanging vines at the top. Colours, light and small decoration change; the window view and ornaments change (see below).
- The floor stays a mid-tone, low-contrast warm-or-matching wood so the shipped props (warm brown nest/table/bench, navy rugs) and heroes/pets keep a clear silhouette: no strong patterns, highlights or objects on the floor, no cast shadows from invisible objects, no floor rug, no furniture, no nest, no characters, no pets, no text or numbers, no UI.
- Same painterly cel style, outline weight and detail density; no photo realism.

THE THREE ROOMS (id — Thai name — mood):
1. dusk — ยามพลบค่ำ — deep indigo twilight: window shows a violet-to-teal evening sky with the first stars and a thin crescent moon above distant hills and the floating castle silhouette; lamps glow warm amber and are the main light; walls and wood cooled to plum/dark walnut; vines carry small glowing blue blossoms.
2. mint — สวนมิ้นต์ — bright garden room: window opens on a sunny mint-green garden with rolling lawn and a hedge arch; walls painted soft mint/sage with light pine timber; lamps replaced by glass lanterns with warm light; vines heavy with green leaves and tiny white flowers; bookshelf stays.
3. rose — ชมพูกลีบกุหลาบ — soft rose room: window shows a pink cherry-blossom grove with drifting petals; walls blush pink with pale rosewood trim; lamps with rose-glass shades; vines with pink and white blossoms; a few petals may rest ON THE WALL BASE only (never on the playable floor).

DELIVERABLES: room_dusk.png, room_mint.png, room_rose.png (780×1688, RGB, exactly), preview-390/ (for each room: the 390×844 view with the shipped nest_empty, table_fruit, bench and rug_a/rug_b composed at the anchors in NOTES.md, plus the room alone; and a 3-up contact sheet with room_bg.png for comparison), floor-check.png (for each room, the playable floor area x 7–93 %, y 50–79 % cropped and shown with a 12×6 grid overlay so emptiness and contrast can be judged), manifest.json (id, file, size, SHA-256), validation.json, NOTES.md with the generation prompts and any retries, build_assets.py if you post-process.

ACCEPTANCE: (1) each plate is exactly 780×1688 RGB; (2) wall/floor split, window, lamps, bookshelf, banner and floor planks sit in the same places as room_bg.png (compare by overlay); (3) the playable floor is empty, low-contrast and does not hide the shipped props, pets or heroes in the 390 px previews; (4) the three rooms are distinct at a glance in the contact sheet and each reads as its name; (5) same style, outline weight and detail density as room_bg.png; (6) no characters, pets, furniture, rugs, nest, text, numbers or UI; (7) SHA-256 matches after fetching back.

NOT YOURS: WebP conversion, wiring the backdrops, shop UI, prices, tests and in-game screenshots — Claude does these. Artwork selection and approval are the owner's decisions; technical checks are not approval. If a plate fails a check, deliver your best version and say which check it fails.

RETURN: incoming/ART-PET-HOME-004/
```

**หลัง Codex ส่ง (Claude ทำ ใช้ skill `fateweave-art-intake`):** ตรวจแฮช/ขนาด → แปลง WebP lossless `public/assets/pets/home/room_<id>.<hash>.webp` (โหลดเฉพาะฉากที่ใช้) → แทน `tone` ใน `rules.home.backdrops` ด้วยภาพ (ฉากที่ภาพยังไม่เข้ามาคงโทนสีเดิม) → ภาพ 390 px ให้เจ้าของเลือก/อนุมัติ
