# ART-PET-HOME-005

ฉากหลังเต็นท์พักสำหรับให้เจ้าของเลือก ทั้งห้าภาพใช้กรอบ 780×1688 RGB เดียวกับห้องเดิม

## ภาพสำหรับตรวจ

| ธีม | ภาพห้อง 390×844 | ภาพวางพร็อพเดิม |
| --- | --- | --- |
| กระโจมค่าย | [tent](preview-390/tent-room.png) | [tent](preview-390/tent-props.png) |
| ถ้ำผลึก | [crystal](preview-390/crystal-room.png) | [crystal](preview-390/crystal-props.png) |
| บ้านต้นไม้ | [treehouse](preview-390/treehouse-room.png) | [treehouse](preview-390/treehouse-props.png) |
| ศาลาทะเลสาบจันทร์ | [moonlake](preview-390/moonlake-room.png) | [moonlake](preview-390/moonlake-props.png) |
| หอดูดาว | [starlight](preview-390/starlight-room.png) | [starlight](preview-390/starlight-props.png) |

[Contact sheet](preview-390/contact-sheet.png) มีห้องเดิม ตามด้วย tent, crystal, treehouse, moonlake และ starlight เรียงจากซ้ายไปขวาแล้วลงแถวถัดไป [Floor check](floor-check.png) ใช้ลำดับเดียวกันโดยเริ่มจาก tent

## การประกอบและการตรวจ

- สร้างฉากด้านหลังด้วย ImageGen ตาม prompt ด้านล่าง เก็บผลเต็มใน `raw/` แล้วประกอบกับพื้นสร้างด้วย Python, Pillow และ NumPy พื้นวัสดุแต่ละธีมเริ่มที่ y=844 และต่อถึงขอบล่าง โดยใช้โทนกลาง รอยต่อวัสดุสีใกล้กัน และลายเนื้อละเอียด
- ตัวอย่างวาง `rug_a`, `rug_b`, `nest_empty`, `table_fruit` และ `bench` จาก ART-PET-HOME-001 ตามขนาดและจุดยึดกึ่งกลางล่างใน NOTES ของชุดนั้น
- ตรวจความชัดของเงาร่างเพิ่มเติมบนภาพจัดฉาก 390×844 ด้วยสไปรต์ Aegis, Meadow Fox และ Gate Starveil Slime จากเกม วางชั่วคราวบนพื้นในแต่ละธีมเพื่อเทียบกับพร็อพ
- ภาพตรวจพื้นครอบ x=7–93%, y=50–79% โดยปัดเป็นขอบพิกเซลที่ใกล้ที่สุด (กล่องแบบ exclusive คือ 55, 844, 725, 1334) และซ้อนตาราง 12×6
- `validation.json` เก็บ SHA-256 ของทุกไฟล์ในชุดยกเว้นตัวมันเอง รวมถึงค่าความสว่างมัธยฐานและช่วงเปอร์เซ็นไทล์ 5–95 ของพื้นเดิน ค่าดังกล่าวช่วยตรวจโทนพื้น ส่วนรายละเอียดฉากและความกลมกลืนตรวจจากภาพ 390px การเลือกภาพเป็นของเจ้าของ

สร้างใหม่ด้วย Python 3.12, Pillow 12.3.0 และ NumPy 2.3.5 โดยอ้างอิงไฟล์ใน `../ART-PET-HOME-001/`

```sh
python3 -I build_assets.py
python3 -I build_assets.py --verify
```

หลัง push ให้ตรวจสำเนาที่อ่านจาก Git ref ด้วย `python3 -I build_assets.py --verify --package <path-to-fetched-package>` โปรแกรมตรวจรายการไฟล์ SHA-256 การ decode PNG ทั้งภาพ โหมดและขนาด รวมถึงพิกเซลพื้นและตำแหน่งเส้นต่อ

## Prompts ที่ใช้

อ้างอิง `incoming/ART-PET-HOME-001/room_bg.png` ทุกธีม สำหรับ tent แนบ `public/assets/lobby/lobby_bg.webp` ที่ย่อและแปลงเป็น PNG เพื่อสื่อสีผ้าและตราทองด้วย ระบบสร้างภาพไม่ส่งค่า seed กลับมา

ใช้ prompt กลางตามด้วย prompt ของแต่ละธีมในคำขอเดียวกัน

```text
Create one original finished fantasy RPG background painting for Asterveil Fateweave, using the attached wooden room only as the visual style and framing reference. Paint ONLY the upper / back scene as one nearly square portrait (aspect 780:844, ratio 0.924). The entire canvas is the upper scene. Eye-level/front-facing centered framing, like the upper half of the reference. The camera looks AT the back plane, with essentially no visible ground plane. At the very bottom edge, have a clean horizontal base/threshold line spanning the frame, the point where a separate floor plate will be added. Fill the frame to the edges, with no border or margins. Do not include any floor, rugs, floor furniture, figures, creatures, captions, typography, symbols resembling writing, numbers, UI, or signature. Use the reference's dimensional semi-chibi game-world environment illustration, clean dark ink contours around major forms, highly readable chunky designs, saturated cel/painterly shading, sparkling material accents, detailed but distinct visual zones, selective atmospheric depth and a strong focal landmark. This should have the finish and line/detail density of the reference, not a photograph or matte painting. Important: no floor in the image and no objects sticking down toward the player.
```

### tent

```text
Inside a large camp tent at dusk. Cream canvas fabric walls and sloped cream ceiling converging at a central overlaid cedar support pole or mast that follows the center seam. Teal trim with thin gold edging and one prominent teal cloth banner with an embroidered gold stylized three-point spearhead/diamond emblem like the second reference, clear open tied-back flap showing coral and lavender sunset sky over distant trees, two suspended warm amber metal lanterns with hand-inked silhouettes, a swooping string of small colored pennants under the ceiling. The open flap ends at the bottom threshold with only distant skyline beyond. Saturated warm ochre fabric seams, weathered cedar and indigo shadows. Exactly two lanterns. No furnishings. The lower canvas ends flat with a narrow dark canvas hem/wood sill.
```

### crystal

```text
A cozy violet-rock room in an old crystal mine. Rough faceted amethyst cave walls filling the image edge to edge, heavy chunky old wooden mine frame with two uprights and crossbeam, one amber lantern hanging on a wrought-iron hook beneath the crossbeam, large crisp sapphire blue, cyan and lilac crystal clusters emerging from recesses of the back and side walls. Deliberate linework groups large crystals with smaller facets, scattered warm crystal reflections across walls, visibly cozy warm illumination and blue-violet glows. Strong depth behind the beams, but close the back face at the bottom in a smooth horizontal run of dark stone suitable for joining to a floor. Keep every crystal attached to rock above the join. No tracks or objects on ground.
```

### treehouse

```text
Inside an unmistakably round hollow giant tree, featuring warm amber curved living-wood bark walls with flowing well-defined grain and rounded inward-growing ribs. One large round porthole with a carved living wood frame shows layers of vivid sunlit green woodland canopy with softly cel-painted sunbeams. Hanging leafy green vines droop from the tree's ceiling. Pair of little glowing orange mushroom lanterns grow from bark ledges on the wall. Sunbeams stay in the porthole or across high wall. Warm wood, vivid spring green, rich contour detail. End the back wall at a flat running edge of carved root across the bottom. No furniture.
```

### moonlake

```text
Open lakeside pavilion at night. The slender ink-outlined white stone pillars at the left and right and curved indigo roof eave with pale stone underside frame a huge luminous silver moon hanging over a calm sapphire lake. Distant willow banks and alpine silhouettes, a small handful of luminous pink lotus lights floating on the lake, and restrained silver reflections in the water. Healthy saturation in navy, cyan and touches of lavender, bright but soft moonlight, cream stone distinctly separate from water. Show the open-air landscape until just before the bottom of the canvas. A narrow, low, level terrace rim along the bottom terminates the water and supports the very bases of the columns. Clear shoreline separation and no visible boards or terrace surface.
```

### starlight

```text
A compact observatory with ink-edged midnight-blue paneled walls with a large circular brass-rimmed dome aperture, a clearly visible swirling galaxy of mauve, cyan and violet starlight in the aperture. A chunky brass telescope points skyward on a visibly wall-fastened pivot silhouetted to one side of the aperture. Purpose-built wall shelves on the opposite side hold rolled star charts with no lettering or marks that resemble text, small celestial globes and a parchment star diagram containing only stars and drawn dotted paths. Rich warm brass against ultramarine with purple night light. Finish with a clean level navy baseboard at the bottom edge. All furnishings visibly fastened to the back wall, telescope has no tripod or feet and nothing is on a ground surface.
```

## รอบสร้างภาพและการปรับ

ใช้ผลรอบแรกทั้งห้าธีม ภาพต้นฉบับแต่ละไฟล์มีขนาด 1205×1305 ปรับขนาดเต็มเฟรมเป็น 780×844 ก่อนประกอบพื้น
