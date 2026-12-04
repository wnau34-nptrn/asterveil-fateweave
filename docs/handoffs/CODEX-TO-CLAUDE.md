## 2026-12-04 — โรงตีเหล็ก: ทำหลายขั้น/หลายชิ้นในครั้งเดียว + ตัดโควตาแลกแร่ (Claude · `claude/forge-batch-1204`)

- เจ้าของ: ข้อเสนอ UX ข้อ 1–3 “ทำข้อ 1-3 ได้เลย” (ไอเดียห้องโรงตีเหล็ก #440 เจ้าของยกเลิก)
- ตีบวก/เพิ่มเลเวลเลือกเป้าหมาย (ทีละขั้น/5/สูงสุดที่จ่ายไหว) ส่งคำสั่งเดียว; รีไซเคิลติ๊กหลายชิ้น; แลกแร่ไม่มีโควตา จำนวนอิสระ กดครั้งเดียว — แก้กฎ: ลบ `smeltCap`, `smeltLeft`→`smeltMax`; เซฟ v76 เดิม
- เทสต์: typecheck/lint/vitest + `tests/forge-batch.test.ts` ใหม่, Playwright `forge-batch.spec.ts` ใหม่ + spec โรงตีเหล็กเดิม (ปรับ smelt/tab order); sim ผลชนะไม่เปลี่ยน — [validation](../validation/forge-batch/README_TH.md)
- ข้อ 4 (“ทำข้อ 4 ต่อได้เลย”): `ForgeWorkbench.resume()` เปิดร้านซ้ำกลับงาน/ชิ้นล่าสุด; จากหน้าตัวละครข้ามหน้าเลือกงานอยู่แล้ว; แก้ world.spec smelt ให้ตรงกฎใหม่

## 2026-12-04 — นำเข้าภาพ ART-PET-HOME-003 เฟอร์นิเจอร์ 10 ชิ้น + ไอคอน (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “Codex ส่งภาพ 003 มาแล้ว นำเข้าเกมเลย” แฮชครบ 31 ไฟล์ตรง validation.json ขนาด/RGBA ตาม brief แปลงเป็น WebP lossless
- เพิ่ม id ใน `FURNITURE_IDS` + `rules.home.furniture` (ชื่อไทย/footprint ตาม brief ราคา 60–240 ทอง limit 1–4 เป็นร่าง) id ใหม่ต่อท้าย เซฟ v75/76 เดิมใช้ได้; ภาพที่ `HOME_FURNITURE_003`, ไอคอน `HOME_ICONS` แทน emoji/ไอคอนเดิมของปุ่ม HUD 5 ปุ่มและปุ่มนั่ง
- ทดสอบ: typecheck, lint, vitest (+ เทสต์ครอบ id/แฮชภาพ), Playwright pet-home ([ห้องไม้](../validation/pets/pet-home/furniture-003-warm-390.png), [ถ้ำผลึก](../validation/pets/pet-home/furniture-003-crystal-390.png), [ร้าน](../validation/pets/pet-home/furniture-003-shop-390.png))
- เจ้าของ 2026-12-04: “ภาพผ่านหมด ราคาตามนั้น” (ภาพและราคาร่างอนุมัติ); `maxPlaced` ยัง 16

## 2026-12-04 — นำเข้าภาพ ART-PET-HOME-004/005/006 (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “Codex ส่งภาพมาแล้ว นำเข้าเกมเลย” ตรวจ SHA-256 ครบ 55 ไฟล์ตรง validation.json, decode ผ่าน แปลงเป็น WebP lossless (ตรวจพิกเซลตรงต้นฉบับ)
- 004+005: ฉากหลังเต็นท์พักเป็นภาพวาดจริง 9 ฉาก (`room_<id>.webp` ~1 MB โหลดเฉพาะฉากที่ใช้ + swatch 128px ในรายการ) แทน CSS filter; เพิ่ม 5 ธีม tent/crystal/treehouse/moonlake/starlight ราคา 200 ทอง (ร่าง) id ใหม่เพิ่มต่อท้าย เซฟ v76 เดิมใช้ได้ ไม่ต้อง bump; `tone` ถูกลบจาก type, ภาพอยู่ที่ `HOME_BACKDROP_ART`
- 006: ประตูค่ายเป็นภาพ R1 (`public/assets/lobby/tent_door.webp`) + แผ่นป้ายเปล่ากับข้อความ DOM “ทางเข้า” แทน SVG; R2 อยู่ใน `incoming/ART-PET-HOME-006/R2` ถ้าเจ้าของเลือก R2 แค่แปลงไฟล์นั้นแทน
- ทดสอบ: typecheck, lint, vitest ทั้งชุดผ่าน (+ เทสต์ hash ภาพฉากหลัง), Playwright pet-home/pets-camp-map/pet-home-visit 10/10 ([ภาพรวม](../validation/pets/pet-home/backdrops-004-005-sheet.png), [ประตู](../validation/pets/pet-door/camp-door-390.png))
- เจ้าของ 2026-12-04: “ใช้ R1 ฉากหลังผ่านหมด” — ประตู R1, ฉากหลังทั้งหมดอนุมัติ

## 2026-12-03 — เต็นท์พัก: เอร่าเดิน/นั่งแล้วตัวโตขึ้น (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: “เดินแล้วตัวโตขึ้น นั่งแล้วตัวโตขึ้น” (ภาพเอร่า) สาเหตุ: seed ของเอร่าใน ART-PET-HOME-002 set A เป็นภาพที่ใหญ่กว่า cell ในเกม (สูง 512 กับ 457 px) แต่ `scripts/pack-pet-home-heroes.py` วางท่าเดิน/นั่ง/เชียร์ตาม seed ตรงๆ จึงโตขึ้น ~12% ตัวอื่น seed ตรงกับเกม
- แก้: สคริปต์แปลงพิกัด seed → ตัวยืนในเกม (ความสูงและเส้นเท้าเดียวกัน) และ assert ท่าเดินสูงไม่เกิน ±10% ของตัวยืน; รันใหม่ทั้ง 4 ชุด ภาพ webp ไม่เปลี่ยน เปลี่ยนเฉพาะ box/cheer ของ weaver ใน `pet-home-heroes.json`
- ทดสอบ: vitest pet-home, Playwright pet-home + clips ผ่าน; วัดความสูงในเบราว์เซอร์ ยืน/เดิน/นั่ง/เชียร์ เท่ากันแล้ว ([ภาพ](../validation/pets/pet-home/eira-size-fix-390.png)) ยังไม่ได้ดูบน iPhone จริง

## 2026-12-03 — ประตูเต็นท์ + เปลี่ยนชื่อเป็น “เต็นท์พัก” (Claude · `claude/focused-hopper-3aehsl`)

- เจ้าของ: ย้ายทางเข้าบ้านสัตว์เลี้ยงไปที่ประตูเต็นท์ (ตรงธงเต็นท์กลาง) เป็นกรอบประตูสวยๆ มีป้าย ไม่ใช่เบาะฟัก; ต่อมา “มันจะไม่ใช่ห้องสัตว์เลี้ยงแล้ว แต่จะเป็นห้องภายในเต็นท์ ป้ายก็อาจจะเป็นแค่คำว่าทางเข้า” และเลือกชื่อที่ Claude แนะนำ “เต็นท์พัก” (“ตามนั้น”)
- `#pet-den` เป็นประตูโค้ง SVG ในโค้ด (ไม่มีไฟล์ภาพใหม่) อยู่ใน world ที่ pan ได้; `place()` ใน lobby-ui วางที่จุด (1074, 612) ของภาพ 2400×1000 ด้วย scale เดียวกับ backdrop; ป้าย “ทางเข้า” + badge ไข่; สัตว์ที่เลือกนั่งหน้าประตู
- ข้อความ UI “บ้านสัตว์เลี้ยง/รังสัตว์เลี้ยง/บ้านของ/เยี่ยมบ้าน…” → “เต็นท์พัก/เต็นท์ของ/เยี่ยมเต็นท์…” (pet-home, game-shell, friends-panel, lobby-ui) id/โค้ด/เซฟไม่เปลี่ยน
- เจ้าของ: ฉากหลังด้านใน “ไม่ติดว่าต้องเป็นเต้น เป็นอะไรก็ได้ หลายๆ ธีม” → brief ART-PET-HOME-005 ธีมใหม่ 5 ธีม [CODEX-TENT-ROOM-TH](CODEX-TENT-ROOM-TH.md); 004 (สามอารมณ์) ส่งได้ตามเดิม (เขียน prompt แล้ว ยังไม่ส่ง Codex)
- ทดสอบ: typecheck, lint, vitest 2521 ผ่าน, Playwright pet camp/home/visit/feed/live 11 ผ่าน; ภาพ [pet-door](../validation/pets/pet-door/) เจ้าของยังไม่ได้ดูบนเครื่องจริง

## 2026-12-03 — PET-HOME H5 ห้องสดเรียลไทม์ (Claude · `claude/pet-home-h5`)

- เจ้าของสั่ง “เปิด session ใหม่ ทำ H5 ต่อ” (OD-64: เพื่อนสองฝ่าย แขก ≤4 + เจ้าของ) รายละเอียด [แผน §H5](../design/PET_HOME_PLAN_TH.md)
- เซิร์ฟเวอร์: `GET /v1/home/room` (WebSocket, token เป็น subprotocol) ตรวจสวิตช์ `PET_HOME` เพื่อน บล็อก บ้านเปิด Origin อัตราเข้า แล้วส่ง `JoinInfo` ให้ DO `HomeRoom` ใหม่ (hibernation, migration v5, binding `HOME_ROOM`, dev เปิด `PET_HOME=on`); ปฏิเสธเป็น socket ที่บอกเหตุผล
- ห้อง (`server/home-room.ts`) ตรวจพื้น เฟอร์นิเจอร์ ความเร็ว อัตราข้อความ; หลุด = away 8 วิ (alarm) ต่อกลับ id เดิม; หน้าที่สองแทนหน้าแรก; สัตว์เดินตาม `PetRoute` จาก seed ห้อง (`core/world/home-live.ts`)
- เครื่อง: `ui/home-live-link.ts` + `PetHome` (ป้ายห้องสด ชื่อแฝง ไหลตำแหน่ง แก้ตำแหน่งจากห้อง refresh เมื่อเจ้าของแต่งห้อง); ออฟไลน์ไม่เปลี่ยน ไม่แตะเซฟ (v75)
- เทสต์: Vitest 2,521 ผ่าน (ใหม่ `tests/home-live.test.ts` 9 เคส: pure + Worker/ห้องผ่าน fake socket ใน `server-fakes.ts`), Playwright `pet-home-live.spec.ts` สองบัญชีเห็นกันเดิน/สัตว์ตรงกัน + spec บ้านเดิมผ่าน, typecheck/lint/build, `wrangler deploy --dry-run` เห็น `HomeRoom`
- ยังไม่ได้ลองบน Cloudflare จริงสองเครื่อง; ตัวเลข `LIVE` เป็นร่าง [ภาพ 390 px](../validation/pets/pet-home/README_TH.md)

## 2026-12-03 — บ้านสัตว์เลี้ยง: เปลี่ยนฉากหลังห้อง (save v76) (Claude)

- Branch `claude/pet-home-backdrop`: เจ้าของสั่ง “เพิ่มให้สามารถเปลี่ยนฉากหลังได้” → `home.backdrop` (v76, optional), คำสั่ง `homeBackdrop`, `setHomeBackdrop`, 4 ฉากใน `rules.home.backdrops` (เจ้าของสั่งต้องซื้อ: 200 ทอง draft ครั้งเดียว, ledger `home:buy`, คำสั่ง `buyBackdrop`), แผงแต่งห้องมีปุ่มเลือก; ฉากอื่นเป็นโทนสี CSS บนภาพห้องเดียวจนกว่าจะมีภาพจริง (brief ART-PET-HOME-004 ส่งแล้ว: คิว §37).
- เทสต์: typecheck, lint, vitest ทั้งหมด (2514 ผ่าน; อัปค่า SAVE_VERSION 75→76 ในเทสต์เดิม), Playwright pet-home + pet-home-visit. ไม่แตะกฎการต่อสู้/ตัวเลข. [README](../validation/pets/pet-home/README_TH.md)

## 2026-12-03 — ART-PET-HOME-002 ชุด B–D intake + brief ART-PET-HOME-003 (Claude)

- Branch `claude/pet-home-art-003` (PR #430; เจ้าของอนุมัติคลิป 11 ตัว “อนุมัติทั้ง 11 ตัว merge ได้เลย”). ตรวจ Codex PR #426/#427/#428: แฮชทุกไฟล์ตรง, alpha/ขนาด/ฝ่าเท้าแถว 752 ผ่าน; Toma และ Sefa ติดธง anatomy-audit (candidate) แจ้งเจ้าของให้ดูเป็นพิเศษ.
- แพ็ก 11 ตัวด้วย `pack-pet-home-heroes.py` → `src/ui/pet-home-heroes.json` + `public/assets/pets/home/hero_*.webp` (0.40–0.66 MB/ตัว); เทสต์ `pet-home` รับครบ 15 ตัวและฝ่าเท้า cheer 496–512; คลิป 390 px 11 ไฟล์ (`PET_HOME_CLIPS=1 PET_HOME_HEROES=… playwright test pet-home-clips`).
- brief ART-PET-HOME-003 (10 ชิ้น, ไอคอนร้าน + HUD 5) เพิ่มใน CODEX-ART-QUEUE §36 และแผน PET_HOME_PLAN; ไม่เปลี่ยนเซฟ/กฎ/ตัวเลข.
- เปิด: ปิด #426–#428 (ซ้ำ); ส่ง prompt §36 ให้ Codex. รายละเอียด [README](../validation/pets/pet-home/README_TH.md).

## 2026-12-03 — PET-HOME H4 เยี่ยมบ้านเพื่อน + สมุดเยี่ยม (Claude · `claude/pet-home-h4`)

- เจ้าของสั่ง “ทำ H4 ต่อ” (OD-64: เพื่อนสองฝ่ายเท่านั้น) รายละเอียด [แผน §H4](../design/PET_HOME_PLAN_TH.md)
- เซิร์ฟเวอร์: มุมมองบ้านสำหรับแขก (`core/world/home-visit.ts`, DO `/home` ไม่ผูก session → เปิดได้ตอนเจ้าของออฟไลน์) Worker `/v1/home/*` ตรวจ `mutualFriend` บ้านที่ยังไม่ปลดล็อกสัตว์ = `home_closed`; D1 migration **0008** `home_guestbook` + purge; ตัวกรองข้อความเดียวกับแชท
- เครื่อง: ปุ่ม 🏠 ในแท็บเพื่อน → บ้านเพื่อนแบบอ่านอย่างเดียว เดินด้วยฮีโร่ของเรา 📖 สมุดเยี่ยม (แขกเขียน เจ้าของลบ)
- เทสต์: Vitest 2,512 (ใหม่ `tests/home-visit.test.ts` ผ่าน Worker+SQLite: สิทธิ์ บล็อก ตัวกรอง เพดานรายวัน ลบ purge) typecheck/lint/build ผ่าน; Chromium `pet-home-visit` (สองบัญชี), `pet-home`, `friends-od56`, `pets-camp-map`, `pet-feed` ผ่าน; [ภาพ](../validation/pets/pet-home/README_TH.md)
- deploy จะ apply migration 0008 ผ่าน workflow เดิม; H5 (ห้องสด Durable Object) ยังไม่เริ่ม

## 2026-12-03 — PET-HOME H3 ร้านของแต่งบ้าน + ผังห้อง, save v75 (Claude · `claude/pet-home-h3`)

- เจ้าของสั่ง “ทำระบบ H3 ต่อ” ตาม OD-64 (ของแต่งซื้อด้วยทอง ไม่มีโบนัส; ผู้เล่นเลือกฮีโร่ในบ้าน) รายละเอียด [แผน §H3](../design/PET_HOME_PLAN_TH.md)
- กฎ `core/world/home.ts` + คำสั่ง 6 แบบในชั้นคำสั่งค่าย (เซิร์ฟเวอร์รันโค้ดเดียวกัน กันคำขอซ้ำด้วย requestId) ledger `home:buy:<serial>`; เซฟ v75 `profile.home` (ไม่มี = ห้องเริ่มต้น; v74 โหลดได้) ตรวจผังทีละชิ้น; ฮีโร่/สัตว์ที่พักย้ายจากค่าในเครื่องเข้าเซฟ
- UI แผงแต่งห้อง (ร้าน/ของในห้อง/วางจากคลัง) โหมดวางบนกริด 12×6 บอกเหตุผลก่อนส่งคำสั่ง; ตัวละคร/สัตว์เดินชนของตามผังจริง
- เทสต์: Vitest 2,509 (ใหม่ `tests/home.test.ts`, `game-command` ครอบคลุมคำสั่งใหม่; ทดสอบที่ตรึงเลขเวอร์ชันเปลี่ยน 74→75) typecheck/lint/build ผ่าน; Chromium `pet-home` 4, `pets-camp-map` 4, `pet-feed`, `camp-level`, `formation` ผ่าน; [ภาพ](../validation/pets/pet-home/README_TH.md)
- ตัวเลขราคาเป็นร่าง; ยังไม่มีภาพเฟอร์นิเจอร์เพิ่ม (ART-PET-HOME-003 ยังไม่สั่ง) H4/H5 (เยี่ยม/ห้องสด) ยังไม่เริ่ม

## 2026-12-03 — PET-HOME H2: ห้องจาก ART-PET-HOME-001 (Claude · `claude/pet-home-art` ต่อจาก #420, รวม Codex #421)

- Claude ตรวจ #421: SHA-256 16 ไฟล์ตรง, PNG เปิดได้, พร็อพ alpha จริง มุมใส ฐานแตะขอบล่าง ไม่มีขอบม่วงแดง; ข้อสังเกตลายไข่บน `nest_egg` แบน เจ้าของตอบ “รับทั้งชุด แล้วนำเข้าเกมแทนห้องที่วาดด้วย CSS เลย”
- แปลง 7 PNG เป็น WebP lossless (ตรวจตรงพิกเซล) `public/assets/pets/home/` (`HOME_ART` ใน `src/ui/pet-art.ts`) วางตามจุดยึดใน NOTES ของแพ็กเกจ ฉากยืดเต็มกรอบเพื่อให้พิกัด % ของพื้น/กรอบชนตรงภาพ; ลบห้อง CSS; แถบบนเพิ่มพื้นเข้มให้อ่านชื่อได้
- เทสต์: typecheck/lint/build, Vitest 2,495, Chromium `pet-home` 3 ผ่าน; [ภาพ 390 px](../validation/pets/pet-home/README_TH.md) (ยังไม่ใช่การอนุมัติภาพในเกมของเจ้าของ)
- ART-PET-HOME-002 ชุด A (Codex #423, SHA-256 57 ไฟล์ตรง) เจ้าของ “รับทั้ง 4 ตัว แล้วนำเข้าเกมเลย”: `scripts/pack-pet-home-heroes.py` แพ็ก atlas ต่อฮีโร่ + ท่าดีใจจากท่าชนะเดิมที่ปรับสเกลให้ตรงท่ายืน; แก้ปุ่มสัตว์ไม่ให้รับพื้น hover/active ของปุ่มทั่วไป; [คลิป 390 px](../validation/pets/pet-home/README_TH.md) เจ้าของ “อนุมัติทั้ง 4 ตัว merge ได้เลย” แล้วขอ prompt ชุด B–D (เขียนใน CODEX-PET-HOME-TH.md); Vitest 2,496 ผ่าน

## 2026-12-03 — PET-HOME H1 บ้านสัตว์เลี้ยง (Claude · `claude/pet-home-h1`)

- เจ้าของสั่ง “ตามที่แนะนำ เปิดงานบ้านสัตว์เลี้ยง” ([ข้อเสนอ](../design/PET_HOME_PROPOSAL_TH.md)) เขียน[แผน H1–H5](../design/PET_HOME_PLAN_TH.md) (ทำบนเครื่อง vs Worker/D1/Durable Object, เซฟ v75 สำหรับร้าน/ผังห้อง, คำถามเจ้าของ 3 ข้อ) และ [brief Codex ART-PET-HOME-001/002](CODEX-PET-HOME-TH.md) (เขียน prompt แล้ว ยังไม่ส่ง)
- H1: รังในค่ายเปิดบ้าน (`src/ui/pet-home.ts`, กฎห้องบริสุทธิ์ `src/core/world/pet-home.ts`) แตะพื้นเดิน/ลูกศร นั่ง ดีใจ สัตว์ที่ฟักแล้วเดิน วิ่ง พัก อิโมจิอารมณ์ HUD ฟักไข่/ให้อาหาร/สถานะ (หน้าจัดการเดิม)/ปล่อยเล่น/แต่งห้อง (แจ้งว่ามาระยะถัดไป) ปุ่มคำสั่งยังเป็น `data-lobby` เดิม ไม่เปลี่ยนเซฟ v74 กฎ หรือตัวเลข ห้องวาดด้วย CSS รอภาพ
- เทสต์: typecheck/lint/build ผ่าน, Vitest 2,494 ผ่าน, Chromium `pet-home` (3) `pets-camp-map` (4) `pet-feed` (1) ผ่าน; เทสต์เดิมเปลี่ยนเป็นรัง → บ้าน → แผงสถานะ [ภาพ 390 px](../validation/pets/pet-home/README_TH.md)
- เจ้าของตอบคำถาม (OD-64): “1. ให้ผู้เล่นเลือกฮีโร่เอง อีก 2 ข้อตามที่คุณแนะนำ / ขอ prompt ส่ง codex” → เพิ่มปุ่มเลือกฮีโร่ในบ้าน (ค่าของเครื่องจนถึงเซฟ v75) และ prompt copy-ready ART-PET-HOME-001 + 002 ชุด A (เดิน/นั่ง; ดีใจใช้ท่าชนะเดิม) ยังไม่ได้ส่ง Codex
- เจ้าของยังไม่ได้ดูภาพ — ภาพไม่ใช่การอนุมัติ
- ย้ายบันทึกเก่าไป [archive/2026-12-03](archive/2026-12-03/CODEX-TO-CLAUDE-moved.md)

## 2026-12-03 — LIFE-002 R7 ท่าชนะ 3 ตัว + บรีฟ R8 (Claude · `claude/optimistic-fermi-a9k6xt`)

- Codex ส่ง R7 (#384 `c0e0980`) ตามบรีฟ “ชุด 2 R7” (ของถือตัดจาก seed, สเกลจากหัว, พื้น magenta) Claude ตรวจ SHA-256 116 ไฟล์ แพ็กด้วย `build_victory.py --life002-r7` ทำคลิป 390 px ครบ 7 ตัว
- เจ้าของ “ตามที่แนะนำ เอาเข้า 3 ตัว ที่เหลือส่ง Codex แก้”: การ์แรน แบรนน์ เซฟา เข้าเกม (atlas `<sheet>_victory`) มิรา โทมา โคริน เซริส → บรีฟ “ชุด 2 R8” (ท่าต้องต่างจากท่ายืน ≥15% ความสูงตัว, ไม่กระโดดจากเฟรมแรก, โครินเห็นหน้า)
- W1e ท่ายืน 7 ตัว merge แล้ว (#418) เทสต์ที่คาดเฟรม 0 ยอมรับท่ายืนแล้วใน unit-a4…a9/wba/wbb
- เทสต์: Vitest unit-victory/presentation coverage/encounter budget, typecheck, lint ผ่าน; [README](../validation/hero-life-2026-11-27/life002-r7/README_TH.md)
- R8 (#384 `3d6e6e2`): มิรา โทมา โคริน เซริส แพ็กด้วย `build_victory.py --life002-r8` คลิป 390 px เจ้าของ “อนุมัติทั้ง 4 ตัว เอาเข้าเกม” ([README](../validation/hero-life-2026-11-27/life002-r8/README_TH.md)) ทุกตัวที่ใช้งานมีท่ายืนและท่าชนะแบบวาดครบแล้ว

## 2026-12-03 — LIFE-001 W1c ท่ายืนไลรา ไอรา เซเรน (Claude · `claude/optimistic-fermi-a9k6xt`)

- เจ้าของสั่ง “ทำท่ายืนของสามตัวต่อเลย” ดัดภาพแบบเอกิส W1b แต่ดัดจากเฟรม 0 ในเกม (seed ย่อมาไม่ตรงเฟรม 0) ด้วย `build_idle_w1c.py` + mask ใน `w1c-trio-idle/tools/warp_idle_trio.py` 8 เฟรม × 400 ms
- เฟรม 1–7 อยู่ใน atlas เสริม `<sheet>_idle` (`idle-atlases.json`) โหลดเบื้องหลังแบบท่าชนะ เพราะ atlas หลักเกินงบดาวน์โหลด ระหว่างรอใช้ลมหายใจโค้ด (`drawnIdle` ใน registry, `unitFrameView` สลับ texture)
- เทสต์: Vitest 2,488, Chromium hero-life/unit-a1…a10/unit-loading/เอฟเฟกต์ 17 ไฟล์ผ่าน เทสต์เดิมที่คาดเฟรม 0 ยอมรับเฟรมท่ายืนแล้ว
- เจ้าของ “อนุมัติ” 2026-12-03 หลังดู [คลิป 390 px](../validation/hero-life-2026-11-27/w1c-trio-idle/README_TH.md)
- W1d (เจ้าของ “ท่ายืนแบบดัดภาพของตัวอื่น”): ลีโอ เคล วินน์ แอสทริด ด้วยเครื่องมือเดียวกัน (`w1d-idle/tools/warp_idle_w1d.py`, `build_idle_w1c.py --w1d`) เจ้าของ “อนุมัติ” หลังดู [คลิป](../validation/hero-life-2026-11-27/w1d-idle/README_TH.md)
- W1e (เจ้าของ “ทำท่ายืนอีก 7 ตัวที่เหลือต่อเลย”): มิรา การ์แรน แบรนน์ เซฟา โทมา โคริน (`metta`) เซริส (`lalin`) ด้วย `w1e-idle/tools/warp_idle_w1e.py` + `build_idle_w1c.py --w1e` เจ้าของตอบ “ไม่ดูคลิป อนุมัติเลย” จึงไม่ได้อัดคลิป ([README](../validation/hero-life-2026-11-27/w1e-idle/README_TH.md))

## 2026-12-02 — SFX-INTEGRATION-002 (Claude · `codex/blade-audio-samples`, PR #413, includes #414)

- คิวสังเคราะห์ที่เหลือเล่นคลิป CC0 จาก SFX-INTAKE-002 แล้ว: จังหวะกวี ชนะ/แพ้ แผนที่ 13 คิว ค่าย `upgrade`/`anvil` และคิวใหม่ `equip` (สวมอุปกรณ์ในค่ายและกระเป๋าแผนที่ ไม่ใช้เสียง `guard` อีก) ตารางเลือกไฟล์และเหตุผลอยู่ใน [docs/AUDIO.md](../AUDIO.md#sfx-intake-002-cues-2026-12-02)
- เปลี่ยน `zap` เป็นแรงกระแทกอาร์เคน และ `flaskRelease` เป็นลมเหวี่ยงกับขวดกระทบ ส่วน `cancel`/`buff`/`debuff` คงเดิม `runeReset` ใช้ไฟล์สำรอง ไม่ใช้ `step-stone` เพราะแผนที่มีแค่ชื่อโซน ไม่มีข้อมูลพื้นผิว
- เทสต์: vitest เสียง 21 ผ่าน, typecheck/lint/build ผ่าน, Chromium 51 เทสต์ที่เกี่ยวกับเสียงผ่าน ตัวตรวจ `tests/browser/fixtures/sample-probe.ts` ยืนยันว่า WAV เริ่มเล่นจริง (ก้าว กำแพง หีบ ชนะ แพ้ กวี สวมอุปกรณ์ อัปดาว แยกของ) และไม่มีเสียงเมื่อปิดเสียงประกอบ
- คลิปให้เจ้าของฟัง: `blade-clip-preview/Asterveil-SFX-Intake2-BGM60.mp4` (390 px, 65 วินาที, เพลงตามตำแหน่งเล่นจริง 60%) เลือกไฟล์จาก README และค่าระดับ ยังไม่ได้ฟังจริง รอเจ้าของตัดสิน
- เจ้าของฟังคลิปแล้วอนุมัติ “ฟังแล้วโอเค merge ได้เลย” แก้เทสต์ชนะศึกแรกให้ติดตั้ง sample probe ก่อนตรวจ (shard 4/4) แล้ว merge #413 เป็น `367c5049` เกต quality + browser ผ่านครบ และ Pages deploy สำเร็จ

## 2026-12-02 — SFX-INTAKE-002 (Codex · `assets/sfx-intake-002`, PR #414)

- เจ้าของขอเสียง CC0 แทนคิวสังเคราะห์ที่เหลือ ส่งมอบ [54 WAV](../../incoming/SFX-INTAKE-002/README.md) ครบ 27 คิวพร้อมตัวสำรองและ [หน้าฟัง](../../incoming/SFX-INTAKE-002/preview.html) โดยใช้ `codex/blade-audio-samples` (PR ฐาน #413) เป็นฐาน
- ตรวจ WAV PCM 16-bit mono 32 kHz ครบทุกไฟล์ วัดระดับด้วย FFmpeg พีกสูงสุด −9.3 dBFS หัวเสียงภายใน 6 ms และ Chromium เริ่มเล่นจากหน้า preview ครบ 54/54 ที่ 390 px
- Claude เลือกไฟล์หลักหรือสำรองแล้วผูกเหตุการณ์ในเกม ภายในสาขาฐานมีคลิป `cancel`, `flaskRelease`, `zap`, `buff` และ `debuff` ให้เทียบอยู่แล้ว ยังต้องทดสอบการฟังพร้อมเพลงและตรวจอุปกรณ์จริง

## 2026-12-02 — เสียงบอส (Claude · `codex/blade-audio-samples`, PR #413)

- เจ้าของ: "ทำเสียงบอสด้วยเลย" บอส 10 ตัวใช้เสียงคำรามตามรูปร่าง (ปีศาจ หิน ภูตเสียงต่ำ) และเสียงกระทบของตระกูลซ้อนเสียงทุ้มบอส ดังพอ ๆ กับ heavyHit เสียงผลลัพธ์ (โล่ หลบ ยกเลิก) ยังเหมือนเดิม ที่มาของไฟล์อยู่ใน [AUDIO.md](../AUDIO.md)
- ทดสอบ: vitest เสียง 20 ผ่าน (เพิ่มเคสบอส 5 ตระกูล), typecheck/lint ผ่าน, Chrome audio 2 เทสต์ผ่าน
- คลิปให้เจ้าของฟัง: `blade-clip-preview/Asterveil-Boss-SFX-BGM60.mp4` (เพลงบอส 60%) / `-SFX-only.mp4` (คราก์มอร์ ยักษ์ผลึก ภูตธารา) ตรวจแล้วเสียงครบ 28 จังหวะ รอเจ้าของฟังก่อน merge

## 2026-12-02 — เสียงเฉพาะของศัตรู 5 ตระกูล (Claude · `codex/blade-audio-samples`, PR #413)

- เจ้าของ: "เสียงของศัตรูด้วยนะ" `foeFamily()` จัดศัตรูทุกตัว (78 encounter ครบ) เป็น soldier/brute/stone/beast/spirit ตาม art ช่วงเตรียมท่าเล่นเสียงร้องของตระกูลและไม่ตัดที่ contact ส่วนตอนโดน HP จริงเล่นเสียงกระทบของตระกูล โล่รับเต็ม หลบ และยกเลิก ยังใช้เสียงผลลัพธ์เดิม คลิป CC0 จาก Fantasy Ambient Pack อยู่ใน `src/platform/sfx-samples/foe/` ตารางที่ [AUDIO.md](../AUDIO.md)
- ทดสอบ: vitest เสียง 20 ผ่าน (เพิ่มเทสต์ตระกูลศัตรู), lint/typecheck/build ผ่าน, Chrome audio 2 เทสต์ผ่าน
- คลิปให้เจ้าของฟัง: `blade-clip-preview/Asterveil-Foe-SFX-BGM60.mp4` / `-SFX-only.mp4` (hunter, stalker, golem, sprite) อัดด้วย AudioWorklet ตรวจแล้วเสียงครบ 32 จังหวะ รอเจ้าของฟังก่อน merge

## 2026-12-02 — เปลี่ยนเสียงสังเคราะห์ในศึกเป็นเสียงอัดจริง (Claude · `codex/blade-audio-samples`, PR #413)

- เจ้าของ: "เสียงจิ๊วๆ เล็กๆ ยังมีอยู่เลย เปลี่ยนเป็นเสียงจริงๆ ที่ใช้สำหรับเกม" เพิ่ม 22 คลิป CC0 ใน `src/platform/sfx-samples/` (ทุกคิวในศึก ปุ่มกด ค้อนตีเหล็ก เหรียญ/รางวัล/ประตู/ยา) ตัด ปรับระดับ และใช้ synth เดิมเป็น fallback ตารางที่มาใน [AUDIO.md](../AUDIO.md)
- คลิปทดสอบใน Chrome: ทุกคิวในศึกเป็นไฟล์เสียง ไม่มี oscillator ดังเลย ยังเป็น synth: โน้ตกวี/นักรำ, เพลงชนะ/แพ้ และเสียงบนแผนที่/ค่ายที่ยังไม่มีคลิปตรง
- ทดสอบ: typecheck/lint/build ผ่าน, vitest เสียง 19 ผ่าน, Chrome: blade impact + Arcane Bolt `zap` เป็นไฟล์อัด และ Execute เล่น heavy hit
- คลิปให้เจ้าของฟัง: `blade-clip-preview/Asterveil-Recorded-SFX-BGM60.mp4` / `-SFX-only.mp4` (ฉากทดสอบชั่วคราว ไม่ได้ commit) รอเจ้าของฟังก่อน merge

## 2026-12-02 — เสียงกระทบหนักของ Execute/Finisher/Backstab (Claude · `codex/blade-audio-samples`, PR #413)

- ทั้งสามท่าเปลี่ยนจาก synth `crit` เป็น `heavyHit` ไฟล์ `heavy.wav` 420 ms ซ้อน `sword_hit_flesh_a` กับเสียงทุ้มจาก `punch_hit_e` (CC0 Fantasy Ambient Pack) ดังกว่าเสียงฟันปกติราว 6 dB เล่นที่ contact เดิมเฉพาะเมื่อผู้โจมตีทำ HP damage จริง สูตรและที่มาใน [AUDIO.md](../AUDIO.md)
- ไม่แตะกติกา เซฟ หรือเวลาแอนิเมชัน `data-sfx` ยังรายงาน `crit` และ synth `crit` ยังเป็น fallback
- ทดสอบ: vitest เสียง/คิว 19 ผ่าน, typecheck/lint/build ผ่าน, Chrome ยืนยันว่า Execute เริ่ม WAV 420 ms (ไม่ใช่ 260 ms) และเทสต์ฟื้น AudioContext เดิมผ่าน; vitest ทั้งชุดบน Windows มี 6 รายการล้มจาก CRLF/hash/timeout ที่ไม่เกี่ยวกับเสียง
- คลิปให้เจ้าของฟังรวมอยู่ใน `blade-clip-preview/Asterveil-Recorded-SFX-*.mp4` (ดู entry ด้านบน) คลิป Heavy-Hit/Dodge-Block เดิมลบแล้ว เพราะ MediaRecorder ทำเสียงหายบางช่วง ยังไม่ได้ทดสอบบนมือถือจริง

## 2026-12-02 — ทดลองเสียงอาวุธจากคลิปจริง

- เจ้าของแจ้งว่าเสียงฟันสังเคราะห์ลดความสนุก ทดลองสามคลิปจาก [Fantasy Ambient Pack](../FANTASY_AMBIENT_REVIEW_TH.md) ที่เจ้าของยืนยันว่าเป็น CC0 บนสาขา `codex/blade-audio-samples`
- เสียงเหวี่ยงใช้ตามท่าฟันหรือแทง เสียงกระทบใช้เมื่อท่าตรงกันและ HP ลดจากผู้โจมตี ส่วนการดูดซับกายภาพทั้งหมดใช้เสียงโล่ รายละเอียดแหล่งเสียงและ fallback อยู่ใน [AUDIO.md](../AUDIO.md)
- ชุดทดสอบเสียงและการเลือกคิวผ่าน 18 รายการ, lint และ build สำหรับ Pages ผ่าน, Chromium ยืนยันการเริ่มเล่น WAV จากการโจมตีในเกมหลังพัก AudioContext ยังต้องฟังเทียบกับเพลงในเกมและทดสอบบนมือถือจริง

## 2026-12-02 — ตำแหน่งสัตว์เลี้ยงในสนามต่อสู้ (Codex · `fix/pet-battle-slot`)

- เจ้าของให้ดำเนินการนำ [PR #408](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/408) เข้าเกม รวมการเปลี่ยนแปลงจากสาขาเกมล่าสุดและแก้ข้อขัดแย้งในเอกสารสองไฟล์
- สัตว์เลี้ยงใช้พิกัด 6 ช่องฝั่งเดียวกับฮีโร่ เลือกช่องว่างล่างสุดในแนวหลังก่อน แล้วจึงเลือกแนวหน้า ฮีโร่ที่ล้มยังอยู่ในช่องของตัวเอง
- ชุดทดสอบครอบคลุมผัง 62 แบบสำหรับทีม 1–5 คน และ Chromium ที่ 390/320 พิกเซลสำหรับช่องว่างทั้งสองแนว การเปลี่ยนขนาดจอ และฮีโร่ที่ล้ม

## 2026-12-02 — ตรวจรับเสียงเอฟเฟกต์ (Codex · `assets/sfx-intake`)

- เจ้าของขอคัดเสียงจากไฟล์แนบและบันทึกขึ้น GitHub เก็บ [21 เสียง CC0](../../incoming/SFX-INTAKE-001/README.md) จาก 4 แพ็ก พร้อมไฟล์ต้นฉบับอ้างอิงและเหตุการณ์เกมที่เสนอ
- ตรวจการถอดรหัสต้นฉบับ 173 ไฟล์ วัด true peak ไฟล์ส่งมอบ −14.0 ถึง −8.5 dBTP และถอดรหัส/เรนเดอร์ Web Audio ใน Chromium ผ่าน 21/21
- TomMusic จำกัดการแจกจ่ายตัวชุดเสียง คลังนี้อยู่ใน incoming และรอทดลองจังหวะกับเกม มิกซ์กับดนตรี และฟังบนอุปกรณ์จริงก่อนผูก

## 2026-12-02 — ภาพไอเทมในตลาดและหน้าทรัพยากร (Codex · `fix/painted-item-art`)

- ตลาดแสดงภาพจริงจาก atlas ครบ 4 รายการ เศษกลางใช้ภาพตราจากกระเป๋า ยาไล่อสูรใช้ขวดเดียวกับร้านยาและในแผนที่
- ใช้ภาพทรัพยากรร่วมกันในคลังค่าย โรงตีเหล็ก ต้นทุนอัปดาว/สกิล กระเป๋า รางวัลการต่อสู้ และสรุปการเดินทาง ตรวจเฟรมอุปกรณ์ ตำรา และของบอสที่ใช้ภาพอยู่แล้ว
- ใช้ไฟล์ภาพที่มีในเกมทุกรายการ คงไอคอนควบคุมและป้ายสถานะ ทดสอบโหลดและถอดรหัสภาพตลาดทั้งสี่ที่ความกว้าง 390 px
