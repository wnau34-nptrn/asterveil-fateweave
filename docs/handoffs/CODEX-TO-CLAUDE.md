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

## 2026-12-02 — ข้อเสนอบ้านสัตว์เลี้ยงแนวตั้ง (Codex · `codex/pet-home-handoff`)

- [ข้อเสนอและม็อกอัป](../design/PET_HOME_PROPOSAL_TH.md) ครอบคลุมฉากบ้าน สัตว์หลายตัวและอิโมจิ HUD ฟักไข่/อาหาร/สถานะ ร้านและการแต่งห้อง และสมุดเยี่ยม
- เจ้าของระบุให้ใช้จอแนวตั้งและเพิ่มการเห็นเจ้าของกับแขกเดินพร้อมกันแบบเรียลไทม์ เกณฑ์ตรวจรวมท่าทาง สัตว์และอิโมจิทั้งสองจอ การหลุดแล้วกลับ และเยี่ยมขณะเจ้าของออฟไลน์
- บิลด์ `7fbd82a` ผ่าน Chromium 2 กรณีที่ 390 × 844 สำหรับฟักไข่/เลือกสัตว์และให้อาหาร ม็อกอัปส่งให้ Claude สำหรับออกแบบและพัฒนาต่อ

## 2026-12-02 — ป้ายจ้างรายวัน (Codex · `fix/daily-hiring-board`)

- [PR #409](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/409) เข้า `feature/fateweave-initial-prototype` หลัง quality และ browser ผ่าน
- เจ้าของอนุมัตินำเข้าเกม ค่าจ้าง 40 ทอง สุ่ม 15 และ 30 ทอง วันละ 2 ครั้ง ป้ายเปลี่ยนฟรีเวลา 06:00 น. การกลับค่ายคงรายชื่อ ช่องที่จ้างแล้ว และจำนวนครั้งที่สุ่ม
- เซฟ v74 เก็บวันของป้าย เซฟเดิมรักษารายชื่อเดิมถึงวันใหม่ และ replay ประวัติก่อนเปิดระบบยังใช้ค่าจ้างเดิม
- เกมซิงก์วันก่อนแสดงหน้าแรกในโหมดออฟไลน์และขณะอยู่ค่าย เซิร์ฟเวอร์ใช้เวลา 06:00 น. กรุงเทพฯ และปฏิเสธคำสั่งจากป้ายที่หมดอายุ
- Typecheck, lint, build, เทสต์เซฟ/กฎ/เซิร์ฟเวอร์ 110 เคส และ Chromium 4 เคสผ่าน รวมเปิดเซฟซ้ำและข้ามเวลารีเซ็ตขณะเปิดป้ายจ้าง

## 2026-11-30 — คืนภาพคทาของไอราให้ครบ (Codex)

- [PR #407](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/407), branch `fix/eira-staff-framing`. กู้ส่วนคทาจากภาพเดิมก่อนตัดขอบ จัดภาพเต็มตัวให้อยู่ในช่อง และแทนเฟรมยืน/กลับท่ายืน A1 ทั้งห้าเฟรม
- ตรวจภาพค่าย ภาพหน้า และเฟรมชนะที่ใช้แผ่นภาพแยก เทียบพิกเซลยืนยันเซลล์ตัวละครอื่นทั้งห้าช่องและเฟรมต่อสู้อีก 17 เฟรมตรงกับเดิม
- Chromium ที่ 390px ผ่านทุกแท็บไอร่าในแผนที่และค่าย และต่อสู้ 26 เคส ชุดเทสต์รวมผ่าน 2,475 เคส
- ทำให้เทสต์ชุบชีวิตรอปุ่มพร้อมก่อนหยุดนาฬิกาจำลอง และให้เทสต์โหลดแผนที่ปล่อยไฟล์หลังตรวจการแตะ

## 2026-11-30 — แก้ HUD จอมือถือและอาการติดเกาะกลางน้ำ (Codex)

- Branch `fix/mobile-exploration-viewport`. ย้ายสถานะน้ำไปบรรทัดของตัวเองและจำกัดความกว้างของ HUD ให้อยู่ในกรอบเกม
- เพิ่มปุ่ม «รอน้ำลง» เมื่อทางออกถูกน้ำขึ้นปิดทั้งหมด ใช้คำสั่งรอน้ำเดิมและเดินต่อจากเซฟเดิมได้
- เทสต์ด่านทะเลสาบ 16 เคสผ่าน และเทสต์ Chromium เซฟติดเกาะกับ HUD ที่ 320, 390 และ 480 พิกเซลผ่าน

## 2026-11-29 — LIFE-002 ทดลองท่าชนะสามตัว (Codex)

- เจ้าของให้ Codex รับช่วง intake ของ Kael R4b, Wynne R4 และ Astrid R5 จาก PR ภาพ #384 บนสาขา `codex/life-002-victory-trial` ([PR #405](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/405)). เจ้าของ “อนุมัติ” motion ทั้งสามตัวหลังดูคลิป 390 px วันที่ 2026-11-29.
- สร้าง atlas เสริมแบบ lossless และใช้จังหวะท่าชนะเดิม 5 เฟรม × 140 ms พร้อมค้างเฟรมท้าย.
- ตรวจแฮชแพ็กต้นทาง และยืนยันจุดวางตัวเทียบ seed. Typecheck, lint, unit-victory, presentation coverage, Chromium motion preference และ unit loading ผ่าน.
- [คลิป 390 px และผลตรวจ](../validation/hero-life-2026-11-27/life002-trial/README_TH.md).
- 2026-12-03 เจ้าของยืนยันอีกครั้ง “ผมอนุมัติ ดูคลิปแล้ว เอาเข้าเกมได้” Claude รวมสาขาฐานเข้า #405 (แก้ชนเฉพาะเอกสาร) แล้ว merge หลังเกตผ่าน

## 2026-11-29 — PET-7 ขั้นพิเศษสัตว์เลี้ยง Lv5/Lv10 (Codex)

- Squash merge PR #404 จาก `codex/pet-7` เข้า `feature/fateweave-initial-prototype` ที่ `09cc49da`. [PR #404](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/404)
- เจ้าของอนุมัติให้หมาจิ้งจอกเพิ่มดาเมจ 2 เมื่อเป้าเหลือ HP ≤30% ที่ Lv5 และงับต่อหนึ่งครั้งหลังโค่นเป้าที่ Lv10. นกฮูกคงท่าเร่งคูลดาวน์.
- ครบขั้นของสัตว์หกตัว. Lv10 การ์กอยล์ยืดอายุโล่ใบที่สองอีกหนึ่งรอบ. เพิ่ม encounter version เมื่อมีสัตว์ รวมบอสโลก.
- เซฟ v73 ให้ศึกค้างจาก v72 ที่พาสัตว์ Lv5 ขึ้นไปเริ่มใหม่จากจุดเข้าศึก เพื่อให้ replay ใช้กฎชุดเดียวกัน.
- Typecheck, lint, build, preview/replay และ Chromium เฉพาะส่วนผ่าน. CI ผ่าน quality, validate และ browser ทั้ง 4 shard.
- `npm run sim` ผ่าน 15 ไฟล์ 40 เทสต์. จำลอง 1,170 ศึก และหมาจิ้งจอก Lv10 เพิ่มอัตราชนะ casual 0.6 จุดเปอร์เซ็นต์เทียบกับทีมไม่มีสัตว์. [PET7_SIM](../validation/pets/PET7_SIM.md)

## 2026-11-29 — เจ้าของอนุมัติคลิป PET-5 และยืนยันเรื่องนกฮูก (Codex)

- เจ้าของ “อนุมัติ [คลิป PET-5](../validation/pets/pet5/README_TH.md)” และ “นกฮูกจะเก็บท่าเร่งคูลดาวน์ไว้”
- PET-7 รอคำสั่งเริ่มจากเจ้าของและการพิจารณาท่าหมาจิ้งจอกแทน Mark

## 2026-11-29 — ปิด PET-6 และเตรียม PET-7 (Codex)

- Squash merge [#403](https://github.com/wnau34-nptrn/asterveil-fateweave/pull/403) จาก `claude/pet-6-levelling` เข้า `feature/fateweave-initial-prototype` ที่ `de53d3ed`
- CI ของ `cbaed142` ผ่านครบ: quality, validate และ browser shard 1–4
- PET-6 เพิ่มการให้อาหารด้วยทองหรือเศษไข่เหลือ เพดานเลเวลตามค่าย เศษไข่จากอีลิท และสัตว์ในศึกบอสโลก
- แก้เทสต์เพลงใน world.spec.ts ให้รอหน้าศึกบอสเปิดก่อนตรวจเพลง และเพิ่มเวลาเฉพาะเทสต์ปริศนาที่โหลดเซฟซ้ำ (Chromium production build ผ่านทั้งคู่)
- รอคำตอบเจ้าของเรื่องท่าเร่งคูลดาวน์ของนกฮูกและการอนุมัติ [คลิป PET-5](../validation/pets/pet5/README_TH.md)
- รอเจ้าของสั่งเริ่ม PET-7 แล้วเสนอท่าหมาจิ้งจอกแทนขั้นที่ใช้ Mark ให้เจ้าของพิจารณา ตาม [handoff](PET6_TO_CODEX_TH.md)

## 2026-11-28 — PET-6 เลเวลสัตว์: อาหารซื้อด้วยทอง, เพดาน, เศษไข่อีลิท, สัตว์ในบอสโลก (Claude · `claude/pet-6-levelling`)

- `core/world/pets.ts`: `feedPet` (คำสั่งค่าย `feedPet { pet, bags, food }`; 15 ทอง/ถุง, Lv n→n+1 = n ถุง, เศษไข่ที่เกินจากไข่ที่ยังต้องฟัก = อาหารฟรี), `petLevelCap` = Lv ค่าย ÷ 3, `settlePetShards` อีลิทแผนที่ 4–5 ให้ 1 เศษ (นับที่เกิดใหม่ด้วย) · ledger `pet:feed:<kind>:<fed>` / `pet:shards:<n>` · หน้าในรังมีปุ่มให้อาหาร (ปิดพร้อมเหตุผล)
- บอสโลก: `wbEncounter` พาสัตว์ที่เลือกไว้ ดาเมจจากท่าตีของสัตว์ไม่นับ (`EnemyState.petDealt`; OD-63 Q5) · encounter บอสโลก +1 · เซฟยัง v72 (รูปเซฟไม่เปลี่ยน)
- นกฮูก: ไม่พบคำตอบเจ้าของ → คงท่าเร่งคูลดาวน์ไว้ (คำถามยังค้าง) · ขั้นพิเศษ Lv5/Lv10 ยังไม่ทำ
- Sim [PET6_SIM](../validation/pets/PET6_SIM.md): เลี้ยงถึงเพดาน (Lv6 ที่ค่าย Lv19) ใช้ 225 ทอง, ทองที่ sim ใช้กับสกิล/จ้าง −18%, จบแมพเท่าเดิม 6/6 → คงตัวเลขร่าง · [390px](../validation/pets/pet6/README_TH.md)
- เทสต์: `tests/pet-levels.test.ts` 14, `tests/browser/pet-feed.spec.ts` + `pets-camp-map.spec.ts` ผ่าน, vitest ทั้งชุด 2461 ผ่าน, typecheck, lint, build, coverage:presentation, `npm run sim`

## 2026-11-28 — PET-5 สัตว์เลี้ยงในศึก: ท่า, เอฟเฟกต์ ART-PET-004, ชิปนับรอบ (Claude · `feature/pet-5-battle-assist`)

- สัตว์ยืนในสนาม (idle / ท่า `assist` ตอน event ของสัตว์เล่น) + ชิป “สัตว์ n/3” จาก `nextPetRound` · นำเข้า ART-PET-004 (#398, SHA-256 ตรง; atlas lossless คัดลอกตรง `public/assets/fx/pet_assist_fx.*`, โหลดเฉพาะศึกที่มีสัตว์) · `game/visuals/pet-assist-fx.ts` วาดจาก event `sourceId` `pet` เท่านั้น (counter/weaken/heal/barrier/cooldown) · ลดการเคลื่อนไหว = ภาพ peak นิ่ง · ป้ายจิ้งจอก “สัตว์งับ”, สัตว์ไม่ได้ท่า counter
- ไม่เปลี่ยนกฎ/เซฟ (v72) · ยังเปิด: เจ้าของต้องดูคลิป [pet5](../validation/pets/pet5/README_TH.md) และพูดอนุมัติเอง; **คำถามค้าง: เก็บหรือเปลี่ยนท่าเร่งคูลดาวน์ของนกฮูก** (ไม่ได้แก้)
- เทสต์: `tests/pet-assist-fx.test.ts` 6 ผ่าน, `tests/browser/pet-assist.spec.ts` (เบราว์เซอร์ 8 + คลิป 7), vitest ทั้งชุด, typecheck, lint, build · ถัดไป PET-6 (Opus)

## 2026-11-28 — PET-4 สัตว์เลี้ยงช่วยในศึก (Claude · `feature/pet-4-battle-assist`)

- เจ้าของ “ไม่อยากให้สกิลของสัตว์เลี้ยงไปผูกติดกันสกิลของตัวละคร”: หมาจิ้งจอกตีศัตรู HP น้อยสุด (`strike`, ไม่ต้อง Mark/ไม่รับโบนัสกรด-เพลง), ผีเสื้อเปิดจุดอ่อนไม่ติด Mark (+1→+3)
- ท่าช่วยจบรอบ 3, 6, 9 … ใน resolver (`withPet`/`petPlan`/`petAssist` ใน `engine.ts`; หลังพิษ, ไม่อยู่ในคิว SPD, ไม่มี HP, ไม่เป็นเป้า, ไม่เหนื่อย/คริ/สุ่ม; event `sourceId: 'pet'`) · ค่า Lv1→Lv10 จาก `gameRules.pets` (`assistEvery: 3`) · ทุกศึกยกเว้นบทนำ; บอสโลกยังไม่มีสัตว์ (PET-6) · บรรทัดพยากรณ์ในหน้าแผนศัตรู (`petForecastThai`, ใช้ `petPlan` เดียวกัน)
- **ไม่รวม**ขั้นพิเศษ Lv5/Lv10 (§5.2b), เอฟเฟกต์ ART-PET-004 และชิปนับรอบ (PET-5) · เซฟ v72: เซฟ v71 ที่พาสัตว์และค้างกลางศึก เริ่มศึกนั้นใหม่จาก entry · encounter version +1 ทุกศึก (ยกเว้นบอสโลก) · แก้บั๊ก: รายการเวอร์ชันเซฟที่รับยังไม่มี 71
- เจ้าของ 2026-11-28: เลือกไข่ทอง R1 ให้ ART-PET-003 (“เลือก R1”) แล้วพูด “อนุมัติ” หลังดูคลิปฟัก/เดิน/รัง และหลังย้ายรังไปแถวเจ้าหน้าที่ (แชตก่อนอ่านว่าอนุมัติภาพสัตว์ใน PET-3c — เป็นการตีความของ agent) · PET-3/3b/3c merge แล้ว (#394, #396, #400); Codex #399 ปิดแล้วเพราะไฟล์มากับ #400; Codex #398 (ART-PET-004) เปิดค้างไว้จนถึง PET-5
- Sim [PET4_SIM](../validation/pets/PET4_SIM.md): advisor ชนะ 100% ทุกแถว; ผู้เล่นทั่วไปบนบอส+อีลิท 95.2% → −0.2…+0.4 (Lv1) / −0.2…+0.9 (Lv10); spread 0.6 / 1.1 ผ่าน (นกฮูกไม่ได้ช่วย) — ช่วยต่ำกว่าเป้า 3–5% (เพดานแค่ 4.8 จุด) จึงคงตัวเลขร่างไว้ ให้ปรับใน PET-6 ตอนมีเลเวลจริง · campaign ไม่เปลี่ยน (sim ไม่ฟักสัตว์)
- เทสต์: `tests/pet-assist.test.ts` 17 ผ่าน, vitest ทั้งหมด, typecheck, lint, build · ถัดไป PET-5 (Sonnet)

## 2026-11-28 — PET-3c นำภาพ ART-PET-003 เข้าเกม (Claude · `feature/pet-3c-art-intake`)

- เจ้าของเลือก **R1** (PR #399 ของ Codex; ตรวจ SHA-256/Pillow ผ่าน ไม่แตะนอก `incoming/`) · คัดลอก 4 atlas เข้า `public/assets/pets/` · แอนิเมชันฟักใช้ไข่จริง, ท่าเดินบนแผนที่ (`.walking` ตามก้าว), ตะกร้ารัง (ว่าง/มีไข่), ไอคอนพร (`pet-art.ts`) · ไม่เปลี่ยนกฎ/เซฟ
- #398 (ART-PET-004 เอฟเฟกต์ท่าช่วย) ยังไม่นำเข้า — รอ PET-4/5 · ท่าเดินจิ้งจอก/ลูกการ์กอยล์ขยับน้อย (เจ้าของตัดสิน)
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 4 ผ่าน, lint, typecheck · คลิป → [ผลตรวจ](../validation/pets/pet3/README_TH.md) · ยังเปิด: เจ้าของดู motion; #399 ปิดได้หลัง PR นี้ merge

## 2026-11-28 — PET-3b แอนิเมชันฟักไข่ (Claude · `feature/pet-3b-hatch-animation`)

- เจ้าของขอ “อยากให้มี animation ฟักไข่”: overlay `.pet-hatch` ใน `lobby-ui.ts` (`hatchOverlay`) + CSS ใน `pets.css` · ไข่วาดด้วยโค้ด (สั่น→ร้าว→แตก+แฟลช→สัตว์เด้งออก) · ลดการเคลื่อนไหว/วาดซ้ำ = ผลสุดท้าย · เสียง `claim` เมื่อฟัก · ไม่เปลี่ยนกฎ/เซฟ
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 3 ผ่าน (รวมแอนิเมชันแบบมี motion) · ภาพ/คลิป → [ผลตรวจ](../validation/pets/pet3/README_TH.md) · ยังเปิด: ภาพไข่จริงจาก Codex (ถ้าเจ้าของต้องการ), เจ้าของดู motion

## 2026-11-28 — PET-3 สัตว์เลี้ยงในค่ายและบนแผนที่ (Claude · `feature/pet-3-camp-map-art`)

- OD-63: นำ ART-PET-002 (PR #55, เจ้าของอนุมัติภาพ 2026-11-28) เข้า `public/assets/pets/` (lossless ไม่แก้) · `ui/pet-art.ts` CSS sprite · รังสัตว์ `#pet-den` ในค่าย + หน้า `ui/pet-panel.ts` (ฟักไข่/เลือกพา/ไม่พา ผ่าน `hatchEgg`/`choosePet` เดิม) · แผนที่: สัตว์ตามหลังผู้นำ 1 ช่อง (ภาพเท่านั้น), ชิปพรใน HUD, จุดตะเกียง `petSightings` ในหมอก
- ไม่เปลี่ยนกฎ/เซฟ (v71) · `setMap` เก็บ `#pet-follower` ไว้ข้ามแผนที่
- เทสต์: `tests/browser/pets-camp-map.spec.ts` 2 ผ่าน, vitest ทั้งชุด 2421 ผ่าน, typecheck, lint · คลิป 390px (`PET_CLIPS=1`, เฟรมจริง + ffmpeg เพราะ Playwright เข้ารหัสวิดีโอไม่ได้ในคอนเทนเนอร์) → [ผลตรวจ](../validation/pets/pet3/README_TH.md)
- ยังเปิด: เจ้าของต้องดูคลิป motion; การ์ดไกด์ค่ายบังรังชั่วคราว; ท่า `assist` ยังไม่ใช้ (PET-4/5); อัปเลเวล (PET-6)

## 2026-11-28 — PET-2 พรแผนที่ของสัตว์เลี้ยง 6 อย่าง (Claude · `claude/pet-2-blessings`)

- OD-63: `core/world/pet-blessings.ts` (pure) + จุดต่อใน `world.ts`/`mine.ts`/`profile.ts` · โชค (หีบธรรมดา→หายาก 5/10%, สุ่ม 1 ครั้งจาก stream ของ run เฉพาะเมื่อพาตัวนี้) · หาของ (+แร่ 1/2 ทุกหีบ + ค้นค่ายร้าง) · มองไกล (รัศมีหมอก +1 รวมจุดออกเดินทางและเหมืองส่วนสว่าง) · เฝ้ายาม (โอกาสศึกสุ่ม −10/15% ของตัวเอง ปัดลง; อีลิท/บอส/เหตุการณ์ไม่โดน) · ไฟนำทาง (`petSightings` หีบ/เหตุการณ์ในหมอกระยะ ขอบหมอก+2/3 — ฟังก์ชันให้ UI, ไม่เซฟ) · ฟื้นฟู (ทุก 10 ก้าว HP 2/3%) · Lv1/Lv6 จาก `gameRules.pets` (`blessingLevel` 6, `renewalSteps` 10)
- ไม่ bump เซฟ/`MapDefinition.version`: state ถูกเซฟตรง (ไม่ replay การเดิน), run ที่ไม่มีสัตว์ใช้ roll เดิมทุกตัว (เทสต์ยืนยัน)
- เทสต์: `tests/pet-blessings.test.ts` 10 · sim `tests/pet-sim.test.ts` (ใน `npm run sim`) → [PET2_SIM](../validation/pets/PET2_SIM.md) · vitest ทั้งชุด 2421 ผ่าน, typecheck, lint, build
- เจ้าของ 2026-11-28 “อนุมัติภาพสัตว์ทั้ง 6 ตัว” (ART-PET-002, PR #55; ท่าทางยังต้องดูคลิป 390px)
- ยังเปิด: ไม่มี UI (PET-3), ท่าศึก (PET-4); sim ฝั่งผู้เล่นสคริปต์ไม่อ่านหมอก ⇒ มองไกล/ไฟนำทางวัดได้แค่หมอกที่เปิด; ฟื้นฟูไม่เห็นผลเพราะทีม replay HP เต็มแทบตลอด

## 2026-11-28 — PET-1 ไข่/ฟัก/เลือกสัตว์เลี้ยง, เซฟ v71 (Claude · `claude/pet-1-eggs`)

- OD-63 “ตามคำแนะนำ”: เนื้อหา 6 ตัว (`gameRules.pets`, id จาก ART-PET-002, ตัวเลขร่าง §5.2b) · `core/world/pets.ts` hatch/choose/runPet/settlePetEgg · `unlocks.pets: 4` · ไข่เลือกได้จากผ่านแมพ 4 (และ 5) ครั้งแรกใน `settle` · คำสั่ง `hatchEgg`/`choosePet` + event `petEgg` · ledger `pet:egg:<map>`/`pet:hatch:<kind>` · เซฟ v71 (`profile.pets`, `run.pet` ล็อกตลอดการเดินทาง; เซฟ ≤v70 ได้ไข่ตามประวัติผ่านแมพ 4/5)
- ยังไม่มีผลในเกม: ไม่มี UI/พรแผนที่/ท่าศึก/อาหาร (PET-2…6) · รายละเอียด [SYSTEMS_REFERENCE §Pets](../design/SYSTEMS_REFERENCE.md)
- เทสต์: `tests/pets.test.ts` 16 (กติกา, settle, migration, รูปเซฟเสีย, คำสั่ง, เซิร์ฟเวอร์ receipt + replay `verify`) · vitest ทั้งชุด 2410 ผ่าน, typecheck, lint, build · เทสต์อื่นแก้แค่เลขเวอร์ชัน 70→71 และเซฟเก่าที่ผ่านแมพ 4/5 ได้ไข่
- log นี้เกิน 40 KB: ย้ายรายการก่อน 2026-11-27 ไป [archive/2026-11-28](archive/2026-11-28/CODEX-TO-CLAUDE.md)

## 2026-11-28 — วิเคราะห์ระบบสัตว์เลี้ยง (เอกสารอย่างเดียว) (Claude · `claude/pet-system-analysis`)

- เจ้าของ “เอาเข้าระบบสัตว์เลี้ยง แต่ยังไม่ต้องแก้เกม ให้ research และวิเคราะห์ก่อน”: [PET_SYSTEM_ANALYSIS_TH](../design/PET_SYSTEM_ANALYSIS_TH.md) — สิ่งที่อนุมัติแล้ว/เปิด, เทียบเกมอื่น, ทาง A/B/C (แนะนำ A ทำเป็นขั้น), 6 ตัวพร้อมพรแผนที่+ท่าจบรอบ, ไข่เลือกได้จากบอสแมพ 4, อัปด้วยแร่+ผง, เซฟ v71, ชุด PET-1…6, คำถาม Q1–Q9
- ไม่แตะโค้ด/กติกา/เซฟ · ตรวจ `git diff --check` · เจ้าของตอบ “ตามคำแนะนำ” + อาหารซื้อด้วยทอง → OD-63, merge PR #391; ถัดไป PET-1 · ART-PET-002 (PR #55) ยังไม่มีคำอนุมัติภาพจริง

## 2026-11-28 — ปุ่มจัดทีมอัตโนมัติ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “เพิ่มปุ่มจัดทีมอัตโนมัติ ที่หน้าจัดทีม กดปุ่มเดียวจัดทีมให้ทั้งตัวจริงและสำรอง”: คำสั่ง `autoTeam` (`core/world/auto-team.ts`) ตัวจริง 5 (คนรักษา+แทงก์ก่อน, แนวละ ≤3) + สำรองเต็ม จากค่าความแข็งปัจจุบัน ไม่ดึงคลังสมาชิก · [รายละเอียด](../validation/auto-team-2026-11-28/README_TH.md)
- เทสต์: vitest 2392, typecheck, lint, build, Chromium `auto-team` 390/320 + team/roster/lessons ผ่าน

## 2026-11-28 — บอสโลกเปิดหลังแผนที่ 3 + อันดับดาเมจ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “บอสโลกเปิดหลัง Map 3 และเพิ่ม Leader board”: feature `worldBoss` (`unlocks.worldBoss: 3`, กติกา+เซิร์ฟเวอร์ตรวจ) · แท็บ “อันดับ” (ดาเมจรวมรายสัปดาห์, รายบอส, สัปดาห์ก่อน, top 20 + อันดับของคุณ, ชื่อ `ค่าย-XXXXX` แบบแชท) · แต่ละแถวมีทีม (เลเวลค่าย + ฮีโร่/ดาว ของครั้งที่ดาเมจสูงสุด, คอลัมน์ `team` ใหม่ใน `hits`/`wb_hits`) · `GET /v1/worldboss/board` · [รายละเอียด](../validation/world-boss-board-2026-11-28/README_TH.md)
- เทสต์: vitest 2385, typecheck, lint, build, Chromium บอสโลก/บทสอน/server-play/อันดับ ผ่าน · ยังไม่ได้ลองบน staging

## 2026-11-28 — AUTO ปลดล็อกที่แผนที่ 2 + บทสอนใช้ (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “ระบบ auto battle เปิดใช้ได้ map 2 และเพิ่มระบบสอบใช้ให้ด้วย” (ตีความ “สอบใช้” = สอนใช้): `LobbyFeature` เพิ่ม `auto` (`unlocks.auto: 1`) · `BattleSession.auto` จาก `featureOpen` ปุ่มแสดงเมื่อปลดล็อกเท่านั้น · บทสอน `open:auto` ในค่าย + `auto` ในศึกทั่วไป/บอสโลกครั้งแรก ([รายละเอียด](../validation/auto-battle/README_TH.md))
- ไม่แตะ rules/save · เทสต์: tsc, eslint, vitest 2379, build, Chromium `auto-battle` 6/6 (ใหม่: ล็อกบนแผนที่ 1 + บทสอนชี้ปุ่ม), `lessons`, `world-boss-p11`, `world-boss-trio-ui`, `gacha` ผ่าน

## 2026-11-28 — หน้าสกิลแสดงทุกสกิลเป็นการ์ด ติดตั้งด้านขวา (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “อยากให้เป็นสกิลทุกสกิลที่สามารถใช้ได้พร้อมรายละเอียด… กดติดตั้งด้านขวา” → เสนอแล้วตอบ “ตามแนะนำ”: เอาตัวเลือกสกิล (select) ออก ทุกสกิลเป็นการ์ด (`skillCard` ใน `character-view.ts`, `skillsView`) ปุ่มติดตั้ง/ถอดด้านขวา, ล็อกพับไว้ท้าย (ปุ่ม “ไปโหนด”), เพิ่ม Lv พับในการ์ด (จำสถานะพับ), ช่องเต็มแล้วกดติดตั้ง → เลือกช่องที่จะแทน (Esc/ยกเลิกได้), แตะช่องด้านบนเลื่อนไปการ์ด
- ไม่แตะ rules/save · คำสั่ง loadout เดิม (`host.loadout`)
- เทสต์: tsc, eslint, vitest, build, Chromium `unified-skills`, `team-character-navigation`, `painted-skill-icons`, `character`, `equipment-comparison`, `magic-power`, `roster-batch1`, `skill-audit`, `boss-equipment`, `tree-shots`, `ui-shots`, `lessons`, `world` (ส่วนสกิล) ผ่าน; selector ในเทสต์ปรับจาก select เป็นการ์ด

## 2026-11-28 — กดอุปกรณ์ในกระเป๋าแล้วเปิด popup รายละเอียด (Claude · `claude/exciting-keller-y9xau2`)

- เจ้าของ “แก้ไขให้กดอุปกรณ์แล้วรายละเอียด popup แสดงขึ้นมา แก้ไขที่เดิมต้องเลื่อนลงไปดูด้านล่าง”: ช่องในกระเป๋าแท็บอุปกรณ์ (`character-panel.ts`) เปิดการ์ดไอเท็มใน `<dialog>` ซ้อน `#gear-detail-dialog` แบบเดียวกับ popup รายละเอียดสกิล แทนการ์ดใต้ตาราง (ไม่แสดงการ์ดของชิ้นแรกค้างไว้แล้ว)
- ปิดด้วย ✕/Esc/แตะนอกกรอบ แล้วโฟกัสกลับช่องเดิม · สวมใส่/รายละเอียด/พัฒนาใน popup ปิด popup ก่อนทำงาน · กลับจากหน้าเทียบโฟกัสช่องในกระเป๋า · ไม่แตะ rules/save
- เทสต์: tsc, eslint, vitest, Chromium `character`, `equipment-comparison`, `boss-equipment`, `world` (ส่วนกระเป๋า/อุปกรณ์), `lessons`, `ui-shots` ผ่าน (เทสต์ปรับให้กด Esc ระหว่างเลือกชิ้น)

## 2026-11-27 — ท่ายืนเอกิส W1b + ไลรา R4 อนุมัติแล้ว (Claude · #381 / #382)

- เจ้าของดูคลิปยืนยันแล้ว “อนุมัติ”: ไลรา R4 (#382 merge แล้ว) และท่ายืนเอกิสแบบดัดภาพ W1b (#381) · W1b ขยับแรงขึ้นตามคำขอ “ให้ขยับแรงขึ้น” (อก 6 หัว 4 ผม 5.3 ผ้าคลุม 6 ปลายผ้า 5 px บน seed) เฟรม 32–38 บน atlas เอกิสเดิม 1.47 MB
- แก้เทสต์ให้รับท่ายืนวนลูป: `unit-a2`/`unit-a3` (เอกิสพักอยู่ได้ที่ 0/32–38), `unit-loading` นับ atlas ท่าชนะ 4 ไฟล์ · ท่ายืนจากภาพหยุดก่อนท่าชนะและกลับมาในศึกถัดไป
- LIFE-002 ส่งแล้ว (Codex PR #384, แฮชครบ 50 ไฟล์): ผ่านเฉพาะลิโอ R1; มิร่า R2/เซฟา R1/เซรีส ตกแค่เช็กพื้นเฟรม 1 เพราะกติกาใน brief (20+ px) ต่างจากที่ Codex ตรวจ (alpha ≥128 จุดเดียว) — เฟรม 1 คือ seed เดิม ตัวอื่นติดสัดส่วน/อาวุธ/ภาพเสีย
- เปิดค้าง: merge #381 เมื่อ CI ผ่าน · นำเข้า LIFE-002 ที่ผ่าน + prompt แก้ตัวที่เหลือ · prompt ท่ายืนแบบดัดภาพของไลรา/ไอรา/เซเรน · มือถือจริงยังไม่ทดสอบ (ต่อใน chat ใหม่ตาม CURRENT_STATE) · [ผลตรวจ](../validation/hero-life-2026-11-27/README_TH.md)

## 2026-11-27 — ท่าชนะจากภาพ R3 เข้าเกม (Claude · `claude/hero-victory-r3`)

- เจ้าของ “ตรวจสอบ codex” → “ขอ Prompt แก้ไลราและนำที่คุณแนะนำเข้าเกม”: นำเข้าเอกิส R3 ไอรา R3b เซเรน R3 จาก PR #377 เป็น atlas แยก `<sheet>_victory` (โหลดเบื้องหลัง ไม่กันเริ่มต่อสู้ atlas หลักไม่เปลี่ยน) เล่นครั้งเดียวเมื่อชนะจริงแล้วค้างเฟรมสุดท้าย · prompt ไลรา R4 และนำร่องท่ายืนเอกิสแบบดัดภาพ (W1) อยู่ใน brief
- แก้: `bodySprite()` รู้จัก texture `unit-victory-`; repaint เบื้องหลังเมื่อภาพมาถึงใช้ state ของ hero life ใหม่
- เทสต์: typecheck, lint, vitest ทั้งชุด + `unit-victory`, coverage:presentation, Chromium `hero-life` 4/4 · [ผลตรวจ/คลิป](../validation/hero-life-2026-11-27/README_TH.md)
- เจ้าของอนุมัติคลิปท่าชนะ “อนุมัติ” (2026-11-27) · เปิดค้าง: ไลรา R4 · W1 (Codex ส่งแล้ว รอตรวจ) · มือถือจริงยังไม่ทดสอบ

## 2026-11-27 — ฮีโร่มีชีวิตชีวาในฉากต่อสู้ แบบเบา (Claude · `claude/hero-life-code`, PR #376)

- เจ้าของสั่ง “ทำ ข้อ 1, 2, 3 และ 6” → ดูคลิปรอบแรกแล้ว “มันตลกอ่ะ” → “เก็บข้อ 3 ไว้ เอาเข้าเกมได้”, “ทำตามที่คุณแนะนำ”: ตัดท่าตามอาชีพ/โยก/ลอย/เอน/กระโดด เหลือหายใจแบบเดิม (ช้าลงเมื่อเลือด <30%), แสงโล่, วงแสงทองที่เท้าเจ้าของเทิร์น, ประกายตอนชนะ, ทรุดตอนแพ้ ท่าจริงให้ Codex วาด (ART-UNIT-ANIMATION-LIFE-001)
- โค้ด: `src/game/visuals/hero-life.ts` (ต่อเฟรม ไม่มี tween วน) + `BattleScene` (`applyLife`, `finish`, `lifeProbe`) + `battle-ui` (`readyId`, `finish` จาก outcome จริง) · `idleLoop`/`victory` ในภาพแทนโค้ดได้
- เทสต์: typecheck, lint, vitest, build, Chromium `hero-life` 3/3 + battle/auto · [ผลตรวจและคลิป 390px](../validation/hero-life-2026-11-27/README_TH.md)
- เปิดค้าง: ยังไม่วัดบนมือถือจริง · ส่ง brief ให้ Codex วาดท่ายืน/ท่าชนะ

Older entries (2026-11-26 – 2026-11-27): [archive/2026-12-03](archive/2026-12-03/CODEX-TO-CLAUDE.md).
