# PET-HOME H1 — บ้านสัตว์เลี้ยง (ระยะแรก ทำบนเครื่อง)

เจ้าของสั่ง 2026-12-03 “ตามที่แนะนำ เปิดงานบ้านสัตว์เลี้ยง” · แผน [PET_HOME_PLAN_TH.md](../../../design/PET_HOME_PLAN_TH.md)

ภาพ Chromium 390 × 844 จาก `tests/browser/pet-home.spec.ts` · ห้องและพร็อพจาก ART-PET-HOME-001 (Codex PR #421) เจ้าของ 2026-12-03 “รับทั้งชุด แล้วนำเข้าเกมแทนห้องที่วาดด้วย CSS เลย” — แปลง WebP lossless (ตรงพิกเซล) ที่ `public/assets/pets/home/` รวม ~2.2 MB (ห้อง 1.24 MB) โหลดเฉพาะเมื่อเปิดบ้าน:

| ไฟล์ | สิ่งที่เห็น |
| --- | --- |
| [home-pets-390.png](home-pets-390.png) | สัตว์ 4 ตัวในห้อง ป้ายไข่รอฟักบนปุ่มฟักไข่ |
| [home-cheer-mood-390.png](home-cheer-mood-390.png) | ท่าดีใจ สัตว์ใกล้ ๆ ขึ้น ✨ แตะหมูมอสขึ้น ❤️/🎵 |
| [home-feed-390.png](home-feed-390.png) | แผงให้อาหารจากด้านล่าง ใช้คำสั่งเดิม (ทอง 100 → 85) |
| [home-hero-pick-390.png](home-hero-pick-390.png) | OD-64 เลือกฮีโร่ที่เดินในบ้าน (เลือก Eira) |
| [home-motion-390.png](home-motion-390.png) | เปิดการเคลื่อนไหว: สัตว์ 5 ตัวเดิน/วิ่ง/พัก ผู้เล่นเดินไปจุดที่แตะ |

ทดสอบ: typecheck, lint, vitest ทั้งหมด (รวม `tests/pet-home.test.ts`), build, Playwright `pet-home`, `pets-camp-map`, `pet-feed` (Chromium เท่านั้น ยังไม่ได้ตรวจ Safari/อุปกรณ์จริง)

ไม่เปลี่ยนเซฟ (v74) กฎ หรือตัวเลข · รายชื่อสัตว์ที่เรียกกลับรังเก็บในเครื่อง (`asterveil.fateweave.petHome.recalled`)

## ART-PET-HOME-002 ชุด A — ท่าเดิน/นั่งของฮีโร่ + ท่าดีใจจากท่าชนะ

เจ้าของ 2026-12-03 รับภาพ “รับทั้ง 4 ตัว แล้วนำเข้าเกมเลย” (Codex PR #423) · แพ็กด้วย `python3 -I scripts/pack-pet-home-heroes.py incoming/ART-PET-HOME-002/set-a` → atlas lossless ต่อฮีโร่ 4×2 (เดิน 0–5, นั่ง 6–7, ครึ่งขนาด) 0.6–0.8 MB โหลดเฉพาะฮีโร่ที่เลือก + `src/ui/pet-home-heroes.json`; ท่าดีใจเล่นท่าชนะที่อนุมัติแล้ว (`<art>_victory`) ปรับสเกลจากเฟรม 1 = seed ให้ยืนบนเส้นเดียวกับท่ายืน

คลิป 390 × 844 (Chromium, ภาพหน้าจอตามเวลาจริง + ffmpeg; ไม่ใช่มือถือจริง) จาก `PET_HOME_CLIPS=1 npx playwright test tests/browser/pet-home-clips.spec.ts`: [เอกิส](clips/guardian.webm) · [ไลรา](clips/tracer.webm) · [ไอรา](clips/weaver.webm) · [เซเรน](clips/healer.webm) — เดิน 2 ช่วง นั่ง ดีใจ เดินต่อ — เจ้าของดูคลิปแล้วตอบ “อนุมัติทั้ง 4 ตัว merge ได้เลย” (2026-12-03)

## H3 — ร้านของแต่งบ้านและการจัดห้อง (save v75)

เจ้าของสั่ง “ทำระบบ H3 ต่อ” (2026-12-03) · ภาพจาก `tests/browser/pet-home.spec.ts` (decorating): [ร้าน](home-decor-shop-390.png) · [โหมดวาง (กริด + เหตุผลที่วางไม่ได้)](home-decor-place-390.png) · [หลังย้าย/หมุน/เก็บ](home-decor-moved-390.png) — ซื้อพรมเล็ก (200 → 140 ทอง) และม้านั่ง (→ 0) วางพรม แตะรังถูกปฏิเสธ “ทับรังสัตว์” ย้ายโต๊ะ หมุน เก็บม้านั่ง แล้วโหลดหน้าใหม่ผังยังอยู่ (Chromium เท่านั้น)

## H4 — เยี่ยมบ้านเพื่อน + สมุดเยี่ยม

เจ้าของสั่ง “ทำ H4 ต่อ” (2026-12-03) · จาก `tests/browser/pet-home-visit.spec.ts` (สองบัญชีผ่าน Worker จริงในโปรเซสเดียว, เจ้าของบ้านไม่ได้เปิดเกม): [บ้านของเพื่อน](home-visit-390.png) · [แขกฝากข้อความ](home-visit-guestbook-390.png) · [เจ้าของอ่าน/ลบ](home-guestbook-owner-390.png) · [แท็บเพื่อนมีปุ่ม 🏠](../../friends-od56-2026-11-19/friends-tab-390.png) (Chromium เท่านั้น)

## H5 — ห้องสดเรียลไทม์

เจ้าของสั่ง “เปิด session ใหม่ ทำ H5 ต่อ” (2026-12-03) · จาก `tests/browser/pet-home-live.spec.ts` (สองบัญชีผ่าน Worker จริง + `HomeRoom` ปลอมในโปรเซสเดียว ผ่าน `routeWebSocket`, นาฬิกาเดินตามเวลาจริง): [เจ้าของเห็นเพื่อนเดินมาและดีใจ](home-live-owner-390.png) · [แขกในบ้านเพื่อน](home-live-guest-390.png) — ตรวจว่าเห็นกันเดินถึงจุดเดียวกัน (ต่างกัน < 0.5 %) สัตว์ 3 ตัวอยู่จุดเดียวกันทั้งสองจอ ดีใจเห็นข้ามเครื่อง และกดกลับแล้วหายจากอีกจอทันที (Chromium เท่านั้น ไม่ใช่มือถือจริง ไม่ได้ลองบน Cloudflare จริง)

## ART-PET-HOME-002 ชุด B–D — ท่าเดิน/นั่งของฮีโร่อีก 11 ตัว (เจ้าของอนุมัติแล้ว)

Codex PR #426 (B: Garran, Mira, Toma, Sefa), #427 (C: Brann, Lio, Corin `metta`, Cerise `lalin`), #428 (D: Kael, Wynne, Astrid) · Claude ตรวจ 2026-12-03: SHA-256 ครบทุกไฟล์ตรง `validation.json` (58/59/55 ไฟล์), PNG ถอดรหัสได้, สตริปเดิน 4608×768 (6 เฟรม) นั่ง 1536×768 (2 เฟรม) พื้นหลังโปร่งใส ฝ่าเท้าแถว 752 ทุกเฟรม · แพ็กด้วย `pack-pet-home-heroes.py` ได้ atlas lossless 0.40–0.66 MB ต่อตัว (โหลดทีละตัว) ท่าดีใจแมปจากท่าชนะที่อนุมัติแล้ว (ชุด B–D ฝ่าเท้าของ seed อยู่แถว 497 จึงปรับเทสต์ให้รับ 496–512)

ข้อสังเกตที่ Codex แจ้ง: ตัวตรวจกายวิภาค `unit-anatomy-audit.py` ติดธงสเกลหน้าของ **Toma** (1.14–1.16×) และ **Sefa** (1.17–1.21×) Codex ทำเครื่องหมาย “candidate” ส่วน Garran, Mira, Kael (ท่านั่งแก้เป็น 1.04×) ไม่มีธง — เจ้าของควรดูคลิปสองตัวนี้เป็นพิเศษ (ผมดูคลิป Sefa แล้วเดิน/นั่ง/ดีใจต่อเนื่องไม่กระตุก แต่ไม่ใช่การอนุมัติภาพ)

คลิป 390 × 844 (Chromium, ไม่ใช่มือถือจริง): [garran](clips/garran.webm) · [mira](clips/mira.webm) · [toma](clips/toma.webm) · [sefa](clips/sefa.webm) · [brann](clips/brann.webm) · [lio](clips/lio.webm) · [metta](clips/metta.webm) · [lalin](clips/lalin.webm) · [kael](clips/kael.webm) · [wynne](clips/wynne.webm) · [astrid](clips/astrid.webm) — เจ้าของดูคลิปแล้วตอบ “อนุมัติทั้ง 11 ตัว merge ได้เลย” (2026-12-03)

## ART-PET-HOME-003 — brief ส่ง Codex แล้ว (ยังไม่มีภาพ)

เฟอร์นิเจอร์ 10 ชิ้น + ไอคอนร้าน + ไอคอน HUD 5 ปุ่ม ดู [คิว §36](../../../handoffs/CODEX-ART-QUEUE-TH.md)
## ฉากหลังห้อง (save v76)

เจ้าของสั่ง 2026-12-03 “เพิ่มให้สามารถเปลี่ยนฉากหลังได้ด้วยจะดีมาก” · แผงแต่งห้องมีหัวข้อ “ฉากหลังห้อง” 4 แบบ (ห้องอบอุ่น = เดิม, ยามพลบค่ำ, สวนมิ้นต์, ชมพูกลีบกุหลาบ) **ซื้อด้วยทอง 200 (draft) ครั้งเดียวแล้วสลับได้ฟรี** (เจ้าของสั่ง “เปลี่ยนฉากหลังห้องไม่ฟรี ต้องซื้อเหมือนกัน”; ห้องอบอุ่นแถมฟรี; ตกแต่งล้วน; ledger `home:buy:<serial>` เหมือนเฟอร์นิเจอร์) เซฟ `home.backdrops` (ที่ซื้อแล้ว) + `home.backdrop` (ที่ใช้อยู่) (v76, ค่าเริ่มต้น = ไม่เก็บ) ภาพ: [ยามพลบค่ำ](home-backdrop-dusk-390.png) · [สวนมิ้นต์](home-backdrop-mint-390.png) (Chromium 390 px)

สมมติฐาน: ตอนนี้มีภาพห้องเดียว (ART-PET-HOME-001) ฉากอื่นจึงเป็น **โทนสี (CSS filter) บนภาพเดิม** ใช้ชั่วคราวให้ระบบพร้อม; ถ้าเจ้าของอยากได้ภาพห้องวาดใหม่แต่ละแบบ เจ้าของสั่งให้ทำภาพห้องใหม่แต่ละแบบ: brief [คิว §37](../../../handoffs/CODEX-ART-QUEUE-TH.md) (ART-PET-HOME-004) แล้วสลับ `tone` เป็นภาพ; ห้องที่แขกเยี่ยมยังแสดงฉากเดิม (ไม่ส่งฉากของเจ้าของผ่านเซิร์ฟเวอร์)
