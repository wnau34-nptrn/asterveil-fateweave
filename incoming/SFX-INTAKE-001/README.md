# ตรวจรับเสียงเอฟเฟกต์ SFX-INTAKE-001

คัด 21 เสียงสำหรับ Asterveil Fateweave จาก 4 แพ็ก CC0 โดยเทียบประเภทเสียงกับเหตุการณ์ในเกมและวัดระยะเวลา ช่วงเริ่มเสียง ระดับสัญญาณ และปลายเสียง ไฟล์ชุดนี้อยู่ใน `incoming/` เพื่อให้นำไปทดลองทีละเหตุการณ์ ระบบเสียงที่ผู้เล่นได้ยินยังมาจาก [ตัวเล่นเสียงของเกม](../../src/platform/sfx.ts)

## ไฟล์ที่ผ่าน

คอลัมน์เหตุการณ์แสดง `SfxName` ที่เสนอให้ทดลอง เครื่องหมาย — คือเสียงเฉพาะท่าที่ยังไม่มีชื่อให้ผูกโดยตรง สำหรับเสียงที่ใช้ตามจังหวะกระทบ ให้เทียบจุดเริ่มและแรงกระแทกกับภาพของท่าก่อนผูก

| ไฟล์ | เหตุการณ์ | การใช้งานที่เสนอ | ต้นฉบับ | วินาที |
| --- | --- | --- | --- | --- |
| [battle/swing.wav](battle/swing.wav) | `swing` | จังหวะเหวี่ยงอาวุธระยะประชิด | RPG · `battle/swing2.wav` | 0.15 |
| [battle/swing-alt.wav](battle/swing-alt.wav) | `swing` | เสียงสำรองสำหรับจังหวะเหวี่ยง | RPG · `battle/swing.wav` | 0.21 |
| [battle/steel-block.wav](battle/steel-block.wav) | `steelBlock` | จังหวะปัดหรือรับอาวุธด้วยโลหะ | RPG · `battle/sword-unsheathe2.wav` | 0.36 |
| [battle/clang.wav](battle/clang.wav) | `clang` | จังหวะค้อนกระทบโลหะในโรงตีเหล็ก | RPG · `inventory/metal-ringing.wav` | 0.52 |
| [magic/heal-impact.wav](magic/heal-impact.wav) | `heal` | จังหวะฟื้น HP | Healing · `Impacts/Healing Spell Impact 9.wav` | 1.19 |
| [magic/heal-impact-alt.wav](magic/heal-impact-alt.wav) | `heal` | เสียงสำรองสำหรับการรักษา | Healing · `Impacts/Healing Spell impact 8.wav` | 1.29 |
| [magic/fire-impact.wav](magic/fire-impact.wav) | — | จังหวะเวทไฟกระทบเป้าหมาย | Basic · `Fire Spell Impacts/Fire Spell Impact 4.wav` | 1.53 |
| [magic/ice-impact.wav](magic/ice-impact.wav) | — | จังหวะเวทน้ำแข็งกระทบเป้าหมาย | Basic · `Ice Spell Impacts/Ice Spell Impact 5.wav` | 1.19 |
| [magic/lightning-impact.wav](magic/lightning-impact.wav) | `zap` | แรงกระแทกของเวทสายฟ้า ทดลองกับท่าหนักก่อน | Basic · `Lightning Spell Impacts/Lightning Spell Impact 1.wav` | 2.92 |
| [magic/water-impact.wav](magic/water-impact.wav) | — | จังหวะเวทน้ำหรือท่าของ Water Spirit กระทบเป้าหมาย | Basic · `Water Spell Impacts/Water Spell Impact 1.wav` | 1.76 |
| [magic/barrier.wav](magic/barrier.wav) | `barrier` | กางโล่เวท | Chisper · `magic-shield.wav` | 2.44 |
| [magic/spell-cast.wav](magic/spell-cast.wav) | — | เริ่มร่ายเวทที่มีเวลาเตรียมท่า | Chisper · `magic-spell-cast.wav` | 2.18 |
| [magic/dark-curse.wav](magic/dark-curse.wav) | `debuff` | คำสาปสำคัญหรือท่าบอสที่มีเวลาแสดงท่า | Chisper · `dark-magic-curse.wav` | 4.25 |
| [magic/blessing.wav](magic/blessing.wav) | `rest` | ฟื้นพลังที่จุดพักหรือรับพรนอกศึก | Chisper · `healing-spell.wav` | 3.57 |
| [magic/teleport-out.wav](magic/teleport-out.wav) | — | หายตัวหรือออกจากพื้นที่ | Chisper · `teleport-out.wav` | 1.85 |
| [magic/teleport-in.wav](magic/teleport-in.wav) | — | ปรากฏตัวหรือเข้าพื้นที่ | Chisper · `teleport-in-arrival.wav` | 1.91 |
| [ui/click.wav](ui/click.wav) | `click` | กดปุ่มเมนู | RPG · `interface/interface1.wav` | 0.18 |
| [ui/coin.wav](ui/coin.wav) | `coin` | รับหรือจ่ายเหรียญ | RPG · `inventory/coin3.wav` | 0.31 |
| [ui/claim.wav](ui/claim.wav) | `claim` | รับรางวัล | Chisper · `twinkle-star-sparkle.wav` | 1.43 |
| [world/door.wav](world/door.wav) | `door` | เปิดประตูที่มีเสียงบานพับ | RPG · `world/door.wav` | 0.85 |
| [world/potion.wav](world/potion.wav) | `potion` | ปรุงหรือใช้ยา | RPG · `inventory/bubble.wav` | 0.45 |

## ที่มาและสิทธิ์

ทั้งสี่แหล่งใช้ [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) ซึ่งอนุญาตให้แก้ไขและแจกจ่ายไฟล์ต่อได้ เก็บชื่อผู้สร้างและชื่อไฟล์ต้นฉบับไว้เพื่อตรวจย้อนกลับ

| แพ็กในตาราง | ผู้สร้างและแหล่ง |
| --- | --- |
| Healing | Lentikula · [Healing Spell Impacts](https://lentikula.itch.io/healing-spell-impacts) |
| Basic | Lentikula · [Basic Spell Impacts](https://lentikula.itch.io/freecc0-basic-spell-impacts-sfx) |
| Chisper | Qvantor · [สร้างด้วย Chisper](https://chisper.qvantor.org/) และระบุ CC0 1.0 ใน `LICENSE.txt` ของ `chisper-magic-sound-effects.zip` |
| RPG | artisticdude · [RPG Sound Pack](https://opengameart.org/content/rpg-sound-pack) |

งดนำ Free Fantasy 200 SFX Pack ขึ้นรีโปสาธารณะ เนื่องจากผู้สร้างอนุญาตให้ใช้ในเกมแต่ห้ามแจกจ่ายตัวชุดเสียง ตัวไฟล์แนบมีขนาดเกินขีดจำกัดการโอน จึงยังไม่ได้ตรวจคุณภาพเสียงรายไฟล์ [เงื่อนไขของ TomMusic](https://tommusic.itch.io/free-fantasy-200-sfx-pack)

## ผลตรวจทางเทคนิค

- ต้นฉบับที่เข้าถึงได้ถอดรหัสครบ 173 ไฟล์ รวม WAV และ OGG ที่เป็นเสียงเดียวกัน เลือกต้นฉบับ WAV สำหรับไฟล์ที่ส่งมอบ
- ส่งมอบ WAV PCM 16 บิต 44.1 kHz สเตอริโอ รวมประมาณ 5.4 MB ย่อช่วงเงียบที่ไม่จำเป็น ลดเกนโดยเว้นเผื่อการมิกซ์ และทำเฟดที่ขอบคลิป ระดับ true peak หลังแปลงอยู่ที่ −14.0 ถึง −8.5 dBTP โดยไม่มีไฟล์ที่ชนเพดานดิจิทัล
- เสียงกดปุ่มและเหวี่ยงอาวุธมีความยาวไม่เกิน 0.22 วินาที ส่วนคาถาร่ายยาวและคำสาปเหมาะสำหรับทดลองกับท่าที่มีช่วงเตรียมตัวและหางเสียงให้เล่นจบ
- Chromium ใช้ Web Audio ถอดรหัสและเรนเดอร์แบบออฟไลน์ครบ 21 ไฟล์ที่ sample rate 48 kHz
- ควรฟังเทียบกับดนตรีและทดสอบบนอุปกรณ์จริงเมื่อผูกเสียงเข้ากับเหตุการณ์ในเกม
