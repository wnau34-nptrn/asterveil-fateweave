# ART-WORLD-TOWER-001 — Tower of Fate

Base of `feature/fateweave-initial-prototype`: `87441881d934a5ebb15631fbfb2056af5398eb61`. This package is for owner artwork selection and Claude's integration.

## Camp landmark

- **Recommended R1.** The slender spire leaves more sky around the camp and reads as a different silhouette from the nearby keeps. Its entrance and teal thread remain distinct at phone scale. `tower_gate.png` is 540×1080 RGBA, or 180×360 painting px.
- **R2.** The broad keep makes the doorway and loom crown more prominent. `R2/tower_gate.png` is 702×984 RGBA, or 234×328 painting px.
- Both have a **bottom-centre anchor at painting (1608, 405)** on the distant shelf behind the gap between tents. The sprite and sign sit above the NPC row, and to the right of the centre fire, team and pet door. The two camp previews stack the centred pan above the gate pan, each at 390×844. They use the shipped camp painting and pet door with the `place()` cover calculation, 0.844× scale and 72% vertical anchor. Scroll positions are 390 and 734 CSS px. At the gate pan the sprite boxes are 152×304 CSS px (R1) and 197×277 CSS px (R2).
- `tower_sign.png` is a blank 540×180 RGBA plank. In the previews its 150×50 CSS px box starts 6 CSS px below the gate, centred over the same anchor. The cream Thai copy is applied in Noto Sans Thai Bold at 13 px and 12 px in the composite only. NPCs, the deployed team and the HUD are omitted from these static camp plates.

## Battle and floor list

- `bg_tower.webp` is the thread-pillared hall for ordinary and elite floors. `bg_tower_top.webp` opens onto dusk sky with a teal crystal loom and dark perimeter for boss floors. Both are opaque RGB WebP, 1536×1024. The rear stage edge is approximately 45% down the painting. The lower band is continuous stone, with the rooftop seams softened for actor and ring contrast.
- Battle previews use the `riftBackdropFrame` projection and the 378×454 phone field box at (6, 152) from the previous backdrop package. The ten placeholder positions and panel boxes are evaluated from the current `fieldSlots` function for a 3+2 formation on each side and frozen in `strips.json`. The boss sample enlarges the front-middle foe. The portrait framing crops the upper portion of both looms. Rings, HP bars and intent marks are preview overlays.
- The 128×128 transparent icons use a shared bevel and distinct silhouettes. Normal is a gate, elite a diamond, boss a crown, rest a tent, cleared a mint seal and locked a padlock. `preview-390/floor_list.png` shows their 40 CSS px appearance on navy glass. The rest art is for the checkpoint after floors 5 and 10.

## ฝากถึง Claude

Use the camp painting anchor with the same placement formula as the pet entrance. Keep the title and current-floor line in DOM text over the blank plank. Use the hall for tower ordinary and elite encounters and the crown for tower boss encounters. Load them on tower encounters only and use the existing backdrop frame function.

## Rebuild and verify

Run `python incoming/ART-WORLD-TOWER-001/build_assets.py` from the repository root with Pillow and Noto Sans Thai Bold. This redraws the sign and icons, rebuilds composites from the delivered artwork and refreshes the manifest. Use `--font` if Noto is installed elsewhere. With the four selected ImageGen PNGs named R1, R2, bg_tower and bg_tower_top in a directory, `--raw-dir` also reruns the normalization and WebP export. The original generation filenames are in `seeds.json`.

Run the same script with `--verify` to compare byte sizes and SHA-256, decode every image, and check size, mode, alpha range and transparent margins. The manifest excludes its own digest. All reusable art is free of text and numerals. Sample copy is composited in the camp and floor-list previews only.
