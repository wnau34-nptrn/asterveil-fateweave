# ตรวจรับเสียงเอฟเฟกต์ SFX-INTAKE-002

คัดเสียง CC0 สำหรับ Asterveil Fateweave จำนวน 27 คิวรวมฝีเท้าบนหิน แต่ละคิวมีไฟล์หลักและไฟล์สำรอง `-alt.wav` เปิด [หน้าฟังเสียง](preview.html) จากโฟลเดอร์ที่ดาวน์โหลดหรือ checkout ไว้

## ต่อสู้

| ไฟล์ | คิว | เหตุการณ์ในเกม | แหล่ง + ไฟล์ต้นฉบับ + ช่วงที่ตัด | วินาที | Mean / Peak (dBFS) |
| --- | --- | --- | --- | ---: | ---: |
| [battle/rhythm-lead.wav](battle/rhythm-lead.wav) | `rhythmLead` | กวีหรือนักรำเริ่มท่า · ดีดสายหนึ่งโน้ต | [S1](#722897) · `Lyre harp single note (MP3 HQ)` 0.000–0.115 s | 0.115 | -25.0 / -18.8 |
| [battle/rhythm-lead-alt.wav](battle/rhythm-lead-alt.wav) | `rhythmLead` · สำรอง | กวีหรือนักรำเริ่มท่า · ดีดสายหนึ่งโน้ต | [S2](#music-jingles) · `jingles_PIZZI04.ogg` 0.009–0.114 s | 0.105 | -25.0 / -17.2 |
| [battle/rhythm-hit.wav](battle/rhythm-hit.wav) | `rhythmHit` | ท่าดนตรีกระทบ · กลองมือหนึ่งที | [S3](#506117) · `Ethnic Drums - 2.wav (MP3 HQ)` 0.074–0.244 s | 0.170 | -25.0 / -9.7 |
| [battle/rhythm-hit-alt.wav](battle/rhythm-hit-alt.wav) | `rhythmHit` · สำรอง | ท่าดนตรีกระทบ · กลองมือหนึ่งที | [S3](#506117) · `Ethnic Drums - 2.wav (MP3 HQ)` 0.467–0.622 s | 0.155 | -25.0 / -10.5 |
| [battle/victory.wav](battle/victory.wav) | `victory` | ชนะศึกหรือจบการเดินทาง · สายดีดไล่ขึ้น | [S2](#music-jingles) · `jingles_PIZZI02.ogg` 0.007–0.948 s (tempo ×0.73) | 1.290 | -25.0 / -13.7 |
| [battle/victory-alt.wav](battle/victory-alt.wav) | `victory` · สำรอง | ชนะศึกหรือจบการเดินทาง · สายดีดไล่ขึ้น | [S2](#music-jingles) · `jingles_PIZZI10.ogg` 0.009–0.791 s (tempo ×0.7) | 1.130 | -25.0 / -14.5 |
| [battle/defeat.wav](battle/defeat.wav) | `defeat` | แพ้ศึกหรือทีมล้ม · สายดีดไล่ลง | [S2](#music-jingles) · `jingles_PIZZI07.ogg` 0.000–1.280 s | 1.280 | -25.0 / -13.3 |
| [battle/defeat-alt.wav](battle/defeat-alt.wav) | `defeat` · สำรอง | แพ้ศึกหรือทีมล้ม · สายดีดไล่ลง | [S2](#music-jingles) · `jingles_PIZZI01.ogg` 0.012–0.987 s (tempo ×0.87) | 1.120 | -25.0 / -14.2 |
| [battle/cancel.wav](battle/cancel.wav) | `cancel` | ท่าถูกยกเลิก · เวทดับหรือแตกสั้น | [S4](#Chisper) · `WAV/magic-vanish-disappear.wav` 0.000–0.320 s | 0.320 | -25.0 / -10.5 |
| [battle/cancel-alt.wav](battle/cancel-alt.wav) | `cancel` · สำรอง | ท่าถูกยกเลิก · เวทดับหรือแตกสั้น | [S5](#Basic) · `Ice Spell Impacts/Ice Spell Impact 1.wav` 0.053–0.333 s + [S6](#impact-sounds) · `impactGlass_light_003.ogg` 0.000–0.180 s (เข้าที่ 0.038 s) | 0.280 | -25.0 / -9.4 |
| [battle/flask-release.wav](battle/flask-release.wav) | `flaskRelease` | ปล่อยขวดยา · ลมเหวี่ยงและแก้วแตะกัน | [S7](#855704) · `Whoosh - Big stick - OS ST 1 (MP3 HQ)` 0.134–0.339 s + [S8](#828850) · `Bottle_Clink_3 (MP3 HQ)` 0.518–0.678 s (เข้าที่ 0.033 s) | 0.205 | -25.0 / -11.0 |
| [battle/flask-release-alt.wav](battle/flask-release-alt.wav) | `flaskRelease` · สำรอง | ปล่อยขวดยา · ลมเหวี่ยงและแก้วแตะกัน | [S9](#802470) · `Stick - Whooshes (Multi-take 3) (MP3 HQ)` 0.190–0.380 s + [S6](#impact-sounds) · `impactGlass_light_001.ogg` 0.000–0.140 s (เข้าที่ 0.039 s) | 0.190 | -25.0 / -9.3 |
| [battle/zap.wav](battle/zap.wav) | `zap` | เวทอาร์เคนกระทบ · แรงกระแทกมนตร์ | [S5](#Basic) · `Ice Spell Impacts/Ice Spell Impact 4.wav` 0.089–0.549 s + [S4](#Chisper) · `WAV/magic-vortex-swirl.wav` 0.129–0.529 s (เข้าที่ 0.016 s) | 0.460 | -25.0 / -10.0 |
| [battle/zap-alt.wav](battle/zap-alt.wav) | `zap` · สำรอง | เวทอาร์เคนกระทบ · แรงกระแทกมนตร์ | [S5](#Basic) · `Water Spell Impacts/Water Spell Impact 3.wav` 0.085–0.515 s + [S4](#Chisper) · `WAV/magic-portal-close.wav` 0.006–0.396 s (เข้าที่ 0.026 s) | 0.430 | -25.0 / -9.3 |
| [battle/buff.wav](battle/buff.wav) | `buff` | เสริมพลัง · เสียงไล่ขึ้นสว่าง | [S10](#Healing) · `Impacts/Healing Spell Impact 4.wav` 0.093–0.553 s | 0.460 | -25.0 / -9.7 |
| [battle/buff-alt.wav](battle/buff-alt.wav) | `buff` · สำรอง | เสริมพลัง · เสียงไล่ขึ้นสว่าง | [S2](#music-jingles) · `jingles_PIZZI08.ogg` 0.007–0.437 s | 0.430 | -25.0 / -14.3 |
| [battle/debuff.wav](battle/debuff.wav) | `debuff` | ติดสถานะ · โทนต่ำและมืด | [S4](#Chisper) · `WAV/dark-magic-curse.wav` 0.039–0.509 s | 0.470 | -25.0 / -10.6 |
| [battle/debuff-alt.wav](battle/debuff-alt.wav) | `debuff` · สำรอง | ติดสถานะ · โทนต่ำและมืด | [S2](#music-jingles) · `jingles_PIZZI09.ogg` 0.009–0.439 s | 0.430 | -25.0 / -15.3 |

## แผนที่

| ไฟล์ | คิว | เหตุการณ์ในเกม | แหล่ง + ไฟล์ต้นฉบับ + ช่วงที่ตัด | วินาที | Mean / Peak (dBFS) |
| --- | --- | --- | --- | ---: | ---: |
| [world/step.wav](world/step.wav) | `step` | ก้าวหนึ่งครั้งบนหญ้า | [S6](#impact-sounds) · `footstep_grass_002.ogg` 0.000–0.115 s | 0.115 | -30.0 / -10.1 |
| [world/step-alt.wav](world/step-alt.wav) | `step` · สำรอง | ก้าวหนึ่งครั้งบนหญ้า | [S6](#impact-sounds) · `footstep_grass_004.ogg` 0.000–0.105 s | 0.105 | -30.0 / -10.6 |
| [world/step-stone.wav](world/step-stone.wav) | `step (พื้นหิน)` | ก้าวหนึ่งครั้งบนพื้นแข็ง | [S11](#811375) · `250607_06h43 Albi - Walking up stone staircase (MP3 HQ)` 1.223–1.338 s | 0.115 | -30.0 / -11.4 |
| [world/step-stone-alt.wav](world/step-stone-alt.wav) | `step (พื้นหิน)` · สำรอง | ก้าวหนึ่งครั้งบนพื้นแข็ง | [S6](#impact-sounds) · `footstep_concrete_003.ogg` 0.000–0.105 s | 0.105 | -30.0 / -9.8 |
| [world/bump.wav](world/bump.wav) | `bump` | เดินติดกำแพงหรือหิน · ทึบสั้น | [S6](#impact-sounds) · `impactMining_002.ogg` 0.000–0.140 s | 0.140 | -30.0 / -16.7 |
| [world/bump-alt.wav](world/bump-alt.wav) | `bump` · สำรอง | เดินติดกำแพงหรือหิน · ทึบสั้น | [S6](#impact-sounds) · `impactMining_003.ogg` 0.000–0.130 s | 0.130 | -30.0 / -15.9 |
| [world/encounter.wav](world/encounter.wav) | `encounter` | เจอศัตรู · จังหวะกลองเตือนก่อนเข้าไฟต์ | [S2](#music-jingles) · `jingles_HIT10.ogg` 0.006–0.666 s | 0.660 | -30.0 / -18.9 |
| [world/encounter-alt.wav](world/encounter-alt.wav) | `encounter` · สำรอง | เจอศัตรู · จังหวะกลองเตือนก่อนเข้าไฟต์ | [S2](#music-jingles) · `jingles_HIT06.ogg` 0.016–0.515 s | 0.520 | -30.0 / -18.8 |
| [world/chest.wav](world/chest.wav) | `chest` | เปิดหีบ · ตัวสลักและบานไม้ | [S12](#573654) · `Wooden Chest Open.wav (MP3 HQ)` 0.482–1.052 s | 0.570 | -30.0 / -9.3 |
| [world/chest-alt.wav](world/chest-alt.wav) | `chest` · สำรอง | เปิดหีบ · ตัวสลักและบานไม้ | [S13](#rpg-audio) · `metalLatch.ogg` 0.041–0.171 s + [S13](#rpg-audio) · `creak2.ogg` 0.009–0.394 s (เข้าที่ 0.075 s) | 0.460 | -30.0 / -9.3 |
| [world/chest-rare.wav](world/chest-rare.wav) | `chestRare` | เปิดหีบหายาก · กลไกและประกายตาม | [S12](#573654) · `Wooden Chest Open.wav (MP3 HQ)` 0.482–0.972 s + [S4](#Chisper) · `WAV/twinkle-star-sparkle.wav` 0.000–0.550 s (เข้าที่ 0.230 s) | 0.780 | -30.0 / -13.6 |
| [world/chest-rare-alt.wav](world/chest-rare-alt.wav) | `chestRare` · สำรอง | เปิดหีบหายาก · กลไกและประกายตาม | [S13](#rpg-audio) · `metalLatch.ogg` 0.041–0.191 s + [S4](#Chisper) · `WAV/fairy-dust-sparkles.wav` 0.000–0.530 s (เข้าที่ 0.120 s) | 0.650 | -30.0 / -9.3 |
| [world/rest.wav](world/rest.wav) | `rest` | พักแรม · เสียงฟื้นพลังที่มีหางนุ่ม | [S4](#Chisper) · `WAV/healing-spell.wav` 0.136–1.376 s | 1.240 | -30.0 / -16.7 |
| [world/rest-alt.wav](world/rest-alt.wav) | `rest` · สำรอง | พักแรม · เสียงฟื้นพลังที่มีหางนุ่ม | [S10](#Healing) · `Impacts/Healing Spell Impact 7.wav` 0.046–0.946 s | 0.900 | -30.0 / -13.3 |
| [world/rune.wav](world/rune.wav) | `rune` | กดแผ่นรูน · แตะกลไกแล้วกังวานสั้น | [S13](#rpg-audio) · `metalClick.ogg` 0.086–0.186 s + [S4](#Chisper) · `WAV/magic-wand-sparkle.wav` 0.000–0.210 s (เข้าที่ 0.035 s) | 0.260 | -30.0 / -9.5 |
| [world/rune-alt.wav](world/rune-alt.wav) | `rune` · สำรอง | กดแผ่นรูน · แตะกลไกแล้วกังวานสั้น | [S13](#rpg-audio) · `bookPlace2.ogg` 0.036–0.141 s + [S4](#Chisper) · `WAV/sparkle-burst.wav` 0.000–0.180 s (เข้าที่ 0.038 s) | 0.230 | -30.0 / -12.2 |
| [world/rune-reset.wav](world/rune-reset.wav) | `runeReset` | รูนผิดลำดับ · เสียงลดลงและกลไกคืนตำแหน่ง | [S4](#Chisper) · `WAV/magic-portal-close.wav` 0.006–0.306 s | 0.300 | -30.0 / -17.6 |
| [world/rune-reset-alt.wav](world/rune-reset-alt.wav) | `runeReset` · สำรอง | รูนผิดลำดับ · เสียงลดลงและกลไกคืนตำแหน่ง | [S13](#rpg-audio) · `metalLatch.ogg` 0.041–0.146 s + [S4](#Chisper) · `WAV/magic-vanish-disappear.wav` 0.000–0.220 s (เข้าที่ 0.031 s) | 0.270 | -30.0 / -9.4 |
| [world/lever.wav](world/lever.wav) | `lever` | โยกคันโยกหนึ่งครั้ง | [S14](#94121) · `Mechanical2.wav (MP3 HQ)` 0.184–0.484 s | 0.300 | -30.0 / -11.0 |
| [world/lever-alt.wav](world/lever-alt.wav) | `lever` · สำรอง | โยกคันโยกหนึ่งครั้ง | [S15](#696746) · `lever.wav (MP3 HQ)` 0.005–0.295 s | 0.290 | -30.0 / -11.6 |
| [world/push.wav](world/push.wav) | `push` | ดันก้อนหินหนึ่งช่อง · หินครูด | [S16](#743262) · `Stone Sliding (MP3 HQ)` 0.000–0.390 s | 0.390 | -30.0 / -12.5 |
| [world/push-alt.wav](world/push-alt.wav) | `push` · สำรอง | ดันก้อนหินหนึ่งช่อง · หินครูด | [S17](#489622) · `RockSlide01 (MP3 HQ)` 0.297–0.687 s | 0.390 | -30.0 / -17.9 |
| [world/secret.wav](world/secret.wav) | `secret` | ค้นพบทางลับ · สัญญาณเวทสั้น | [S2](#music-jingles) · `jingles_PIZZI06.ogg` 0.005–0.665 s + [S4](#Chisper) · `WAV/teleport-in-arrival.wav` 0.344–0.804 s (เข้าที่ 0.050 s) | 0.660 | -30.0 / -19.2 |
| [world/secret-alt.wav](world/secret-alt.wav) | `secret` · สำรอง | ค้นพบทางลับ · สัญญาณเวทสั้น | [S2](#music-jingles) · `jingles_PIZZI13.ogg` 0.011–0.591 s | 0.580 | -30.0 / -20.7 |
| [world/herb.wav](world/herb.wav) | `herb` | เก็บสมุนไพร · ใบไม้เสียดสีใกล้มือ | [S18](#570759) · `Leaves Rustling (MP3 HQ)` 0.099–0.269 s | 0.170 | -30.0 / -10.3 |
| [world/herb-alt.wav](world/herb-alt.wav) | `herb` · สำรอง | เก็บสมุนไพร · ใบไม้เสียดสีใกล้มือ | [S18](#570759) · `Leaves Rustling (MP3 HQ)` 0.950–1.110 s | 0.160 | -30.0 / -11.3 |
| [world/open.wav](world/open.wav) | `open` | เปิดช่องเหตุการณ์ · กระดาษหรือฝาพับสั้น | [S13](#rpg-audio) · `bookOpen.ogg` 0.015–0.151 s | 0.145 | -30.0 / -10.7 |
| [world/open-alt.wav](world/open-alt.wav) | `open` · สำรอง | เปิดช่องเหตุการณ์ · กระดาษหรือฝาพับสั้น | [S19](#interface-sounds) · `open_003.ogg` 0.010–0.155 s | 0.145 | -30.0 / -17.4 |
| [world/close.wav](world/close.wav) | `close` | ปิดหน้าต่างหรือปลดลูกจ้าง · เสียงปิดเบา | [S13](#rpg-audio) · `bookClose.ogg` 0.071–0.211 s | 0.140 | -30.0 / -12.1 |
| [world/close-alt.wav](world/close-alt.wav) | `close` · สำรอง | ปิดหน้าต่างหรือปลดลูกจ้าง · เสียงปิดเบา | [S19](#interface-sounds) · `close_002.ogg` 0.000–0.135 s | 0.135 | -30.0 / -19.0 |

## ค่าย

| ไฟล์ | คิว | เหตุการณ์ในเกม | แหล่ง + ไฟล์ต้นฉบับ + ช่วงที่ตัด | วินาที | Mean / Peak (dBFS) |
| --- | --- | --- | --- | ---: | ---: |
| [camp/upgrade.wav](camp/upgrade.wav) | `upgrade` | อัปดาวหรือเลื่อนขั้น · สายดีดไล่ขึ้น | [S2](#music-jingles) · `jingles_PIZZI15.ogg` 0.014–0.774 s | 0.760 | -25.0 / -13.4 |
| [camp/upgrade-alt.wav](camp/upgrade-alt.wav) | `upgrade` · สำรอง | อัปดาวหรือเลื่อนขั้น · สายดีดไล่ขึ้น | [S4](#Chisper) · `WAV/magical-transformation.wav` 0.035–0.715 s | 0.680 | -25.0 / -14.1 |
| [camp/anvil.wav](camp/anvil.wav) | `anvil` | ค้อนกระทบทั่งหนึ่งครั้ง | [S20](#386113) · `Anvil - Lokomo 125 kg - Hammer on 3mm steel 1 time short (MP3 HQ)` 0.000–0.300 s | 0.300 | -25.0 / -9.7 |
| [camp/anvil-alt.wav](camp/anvil-alt.wav) | `anvil` · สำรอง | ค้อนกระทบทั่งหนึ่งครั้ง | [S21](#521972) · `Blacksmith Hammer (MP3 HQ)` 0.015–0.355 s | 0.340 | -25.0 / -9.3 |
| [camp/equip.wav](camp/equip.wav) | `equip` | สวมอุปกรณ์ · ผ้าและหัวเข็มขัด | [S13](#rpg-audio) · `clothBelt.ogg` 0.039–0.279 s | 0.240 | -28.0 / -9.3 |
| [camp/equip-alt.wav](camp/equip-alt.wav) | `equip` · สำรอง | สวมอุปกรณ์ · ผ้าและหัวเข็มขัด | [S13](#rpg-audio) · `clothBelt2.ogg` 0.068–0.308 s | 0.240 | -28.0 / -9.3 |

## ที่มาและสิทธิ์

รหัสแหล่งในแต่ละแถวชี้มาที่ชื่อผู้สร้างและหลักฐานด้านล่าง แหล่งทั้งหมดเผยแพร่แบบ [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/) คลิป Freesound ตัดจากเสียงตัวอย่าง MP3 HQ ที่ผู้สร้างเผยแพร่ในหน้าคลิป ชื่อในตารางใช้ชื่อที่แสดงบนหน้านั้น คลิป Kenney ตรวจสิทธิ์กับ [หน้าแพ็กของ Kenney](https://kenney.nl/assets) และใช้ไฟล์จาก [สำเนาคลังเสียง CC0 ที่ระบุแพ็กต้นทาง](https://github.com/Mcamento8/open-game-sfx-index/blob/main/SOURCES.md) ช่วงตัดอ้างอิงเวลาในสื่อต้นทางที่ใช้ก่อนปรับความเร็ว

| รหัส | ผู้สร้างและแหล่งต้นทาง | หลักฐาน CC0 |
| --- | --- | --- |
| <a id="722897"></a>S1 | [Biggertigger2006 · Lyre harp single note](https://freesound.org/people/Biggertigger2006/sounds/722897/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="music-jingles"></a>S2 | [Kenney · Music Jingles](https://kenney.nl/assets/music-jingles) | หน้า Kenney ระบุ Creative Commons CC0 และลิงก์ไป CC0 1.0 |
| <a id="506117"></a>S3 | [SpaceJoe · Ethnic Drums - 2.wav](https://freesound.org/people/SpaceJoe/sounds/506117/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="Chisper"></a>S4 | [Qvantor · Chisper Magic Sound Effects](https://qvantor.itch.io/magic-sfx-spells-sparkles-teleports-portals) | หน้าผู้สร้างและ LICENSE.txt ใน ZIP ระบุ CC0 1.0 ไฟล์เวทเป็นเสียงที่ออกแบบและเรนเดอร์ด้วย Chisper |
| <a id="Basic"></a>S5 | [Lentikula · Basic Spell Impacts](https://lentikula.itch.io/freecc0-basic-spell-impacts-sfx) | หน้าผู้สร้างระบุ CC0 และลิงก์เงื่อนไข |
| <a id="impact-sounds"></a>S6 | [Kenney · Impact Sounds](https://kenney.nl/assets/impact-sounds) | หน้า Kenney ระบุ Creative Commons CC0 และลิงก์ไป CC0 1.0 |
| <a id="855704"></a>S7 | [Sadiquecat · Whoosh - Big stick - OS ST 1](https://freesound.org/people/Sadiquecat/sounds/855704/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="828850"></a>S8 | [wjb_88 · Bottle_Clink_3](https://freesound.org/people/wjb_88/sounds/828850/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="802470"></a>S9 | [Sadiquecat · Stick - Whooshes (Multi-take 3)](https://freesound.org/people/Sadiquecat/sounds/802470/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="Healing"></a>S10 | [Lentikula · Healing Spell Impacts](https://lentikula.itch.io/healing-spell-impacts) | หน้าผู้สร้างระบุ CC0 และลิงก์เงื่อนไข |
| <a id="811375"></a>S11 | [Sadiquecat · 250607_06h43 Albi - Walking up stone staircase](https://freesound.org/people/Sadiquecat/sounds/811375/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="573654"></a>S12 | [The_Frisbee_of_Peace · Wooden Chest Open.wav](https://freesound.org/people/The_Frisbee_of_Peace/sounds/573654/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="rpg-audio"></a>S13 | [Kenney · RPG Audio](https://kenney.nl/assets/rpg-audio) | หน้า Kenney ระบุ Creative Commons CC0 และลิงก์ไป CC0 1.0 |
| <a id="94121"></a>S14 | [BMacZero · Mechanical2.wav](https://freesound.org/people/BMacZero/sounds/94121/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="696746"></a>S15 | [Krokulator · lever.wav](https://freesound.org/people/Krokulator/sounds/696746/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="743262"></a>S16 | [qubodup · Stone Sliding](https://freesound.org/people/qubodup/sounds/743262/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="489622"></a>S17 | [falcospizaetus · RockSlide01](https://freesound.org/people/falcospizaetus/sounds/489622/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="570759"></a>S18 | [ericnorcross81 · Leaves Rustling](https://freesound.org/people/ericnorcross81/sounds/570759/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="interface-sounds"></a>S19 | [Kenney · Interface Sounds](https://kenney.nl/assets/interface-sounds) | หน้า Kenney ระบุ Creative Commons CC0 และลิงก์ไป CC0 1.0 |
| <a id="386113"></a>S20 | [ldezem · Anvil - Lokomo 125 kg - Hammer on 3mm steel 1 time short](https://freesound.org/people/ldezem/sounds/386113/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |
| <a id="521972"></a>S21 | [Kastenfrosch · Blacksmith Hammer](https://freesound.org/people/Kastenfrosch/sounds/521972/) | หน้าคลิประบุ Creative Commons 0 และลิงก์เงื่อนไข |

## ผลตรวจทางเทคนิค

- WAV PCM 16-bit mono 32 kHz ทั้ง 54 ไฟล์ รวม 1,452,296 ไบต์ ไฟล์ใหญ่สุด 82,604 ไบต์
- วัด mean/peak ของไฟล์ปลายทางด้วย FFmpeg `volumedetect` ผลรวมทั้งชุด mean -30.0 ถึง -25.0 dBFS และ peak สูงสุด -9.3 dBFS
- ตรวจจุดเริ่มสัญญาณด้วย RMS ทุก 1 มิลลิวินาที ที่เกณฑ์สูงกว่าระหว่าง −50 dBFS กับ 23 dB ต่ำกว่าช่วงต้นที่ดังที่สุด หัวเสียงที่ตรวจได้อยู่ภายใน 6 มิลลิวินาทีทุกไฟล์ มีเฟดหัว 1 มิลลิวินาทีและเฟดปลายทุกชั้นเสียง
- เปิด `preview.html` ใน Chromium และกดเล่นผ่านปุ่มครบ 54/54 ไฟล์ โดยเบราว์เซอร์ยืนยันการเริ่มเล่นและความยาวของไฟล์ ไม่มีข้อผิดพลาดของหน้าและไม่มีการเลื่อนแนวนอนที่ความกว้าง 390 px
- เสียงเปิดหีบหายากเพิ่มชั้นประกายหลังเสียงกลไก เสียงขว้างขวดใช้คลิปลมเหวี่ยงกับเสียงแก้ว เพลงชนะและแพ้ใช้เสียงสายดีดไล่ขึ้นและไล่ลงตามลำดับ

## คิวที่ยังต้องทดลองในเกม

- รายการเสียงครบตามโจทย์ ตัวสำรอง `step-stone-alt.wav` เป็นพื้นคอนกรีตสำหรับเทียบโทนพื้นแข็ง ส่วนคิว `equip` และ `step-stone` เป็นชื่อส่งมอบให้ Claude ใช้เมื่อผูกเหตุการณ์หรือเลือกเสียงตามผิวพื้น
- ในสาขาฐานมีคลิปสำหรับ `cancel`, `flaskRelease`, `zap`, `buff` และ `debuff` อยู่แล้ว ชุดนี้ให้ตัวเลือกเทียบแทนได้ ทดลองเลือกในเกมกับเพลงและบนมือถือก่อนตัดสินใจใช้
