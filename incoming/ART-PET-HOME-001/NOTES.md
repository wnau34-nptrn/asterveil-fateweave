# ART-PET-HOME-001

Owner review artwork for the H2 pet home. Use the two 390×844 compositions to compare the empty and occupied nest states.

- [Empty nest](preview-390/room-empty-nest.png)
- [Golden egg](preview-390/room-golden-egg.png)

## Placement

The 780×1688 RGB room plate divides at y=844. Rows 844–1333 contain only floor, including the playable area at x=7–93% and y=50–79% of the room. Rows 1334–1687 continue the horizontal planks behind the DOM HUD. The paw is embroidered on the cloth banner.

Place sprites with a centre/bottom anchor. Both nest PNGs share identical basket pixels outside the egg and its shadow. The rugs form a flat decorative layer before the furniture or actors are drawn.

| PNG | Source size | Collision x / y (%) | Anchor x / y (%) | Preview size (px) |
| --- | --- | --- | --- | --- |
| nest_empty / nest_egg | 512×256 | 7–36 / 50–56 | 21.5 / 56 | 113×57 |
| table_fruit | 384×192 | 46–66 / 50–54 | 56 / 54 | 78×43 |
| bench | 448×224 | 72–93 / 50–59 | 82.5 / 59 | 82×60 |
| rug_a | 768×320 | Decorative | 53 / 75 | 172×68 |
| rug_b | 448×192 | Decorative | 23 / 61 | 98×30 |

Furniture anchors follow `HOME_PROPS` at `claude/pet-home-h1` commit `94466fca`. The H1 brief, plan, and CSS screenshot were read there because the requested PR base `cd488c7c` did not contain those files. Rug anchors and render heights are composition choices. The previews contain artwork only.

## Rebuild and verify

Use Python 3 with Pillow and NumPy. The checked-in build was run with Pillow 12.3.0 and NumPy 2.3.5.

```sh
python3 -I build_assets.py
python3 -I build_assets.py --verify
```

The source PNGs archive the original generated wall, prop sheet, and small rug. The renderer assembles the wall with seeded wood planks, draws the golden shell and lattice using the game's intact egg as visual direction, normalizes the prop alpha, and composes the two room previews. The generator exposed no numeric seeds. The archived sources, prompts, and deterministic renderer support a rebuild offline.

Verification covers the SHA-256 of all package files other than the manifest itself. The manifest's SHA-256 is compared separately against the fetched commit. Pillow verifies and loads every PNG, checks the delivered PNGs against a rebuild, and confirms prop alpha range, transparent corners, horizontal centering, and last-row contact. Visual review at 390×844 covered text, UI, figures, shadows, and floor clearance.

Claude can convert the seven runtime PNGs to lossless WebP under `public/assets/pets/home/` after the owner chooses the art. The owner selects the artwork.
