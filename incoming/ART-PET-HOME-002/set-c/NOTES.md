# ART-PET-HOME-002 set C

Owner-review candidates for Brann, Lio, Corin (`metta`), and Cerise (`lalin`). Each hero faces right and has a six-cel walk at 100 ms per cel and a two-cel sit. The sit preview shows the settling cel for 170 ms, then the held cel. The review background is `#8f5934` and uses the same scale for both poses, based on a 111 px standing seed at 390 px viewport width.

- [Four-hero walk loop at 390 px](preview-390/set-c-walk-loop.webp)
- [Settling and held sits at 390 px](preview-390/set-c-sit-review.png)
- `preview-390/` includes individual WebP animations, stills, and eight-cel edge checks on `#1b2233` and `#f2efe6`.

## Measured checks

| Hero | Seed head width | Head-width change | Walk eye-line range | Ground row | Held hip contact |
| --- | ---: | ---: | ---: | ---: | --- |
| Brann | 155 px | −2.66% to +2.66% | 7 px | 752 | (246, 752) |
| Lio | 131 px | −0.64% to +3.85% | 7 px | 752 | (378, 752) |
| Corin | 129 px | 0.00% to +0.64% | 7 px | 751 | (344, 751) |
| Cerise | 107 px | −2.72% to +2.72% | 7 px | 750 | (337, 750) |

Head widths use manually marked ear-to-face spans at ear height, using the far cheek where the opposite ear is hidden. One head scale is shared after calibrating the drawing sizes of the source plates to the same exposure, as in set A. All 32 cels have opaque body contact on their seed-derived ground row, stay inside the requested alpha crop, and measure zero key-hue pixels after decontamination. The union of visible pixels is x 132–676 and y 273–752. `strips.json` records each cel's exclusive alpha bounding box, measured head width, support runs at the ground row, and the source pivots, unit-scale rigid transforms and pre-grip bounds of every prop.

## Owner review

- Cerise's two fan leaves are both fully open in the seed. The walk rotates the exact, open cutouts inward and down, keeping both in the crop throughout. The sit places the same open leaves across the lap. The walk therefore differs from the requested closed or half-open silhouette.
- Lio's seed has bright streaks superimposed on the lute's soundboard. The cut removes detached notes and arcs around the instrument. Streaks baked into the soundboard pixels remain on the rigid layer.
- Brann's seed shaft has occlusions at both gauntlets and at his beard. The build aligns the two drawn gauntlets to the actual shaft gaps and exposes fingers at the grip. Some seam contrast remains in the sit and the release of the raised shoulder in the settling cel reads briskly.
- Ground contact is measured in the source cels. The 390 px previews run in place. Review planted-foot drift and transitions against room movement in the in-game clips.

## Rebuild and handoff

The full seed hashes and repository paths are in `seeds.json`. The raw plates archive the key and transition generations, including the key-pose retries for Corin and Cerise. Every generation used only the matching seed. `prompts.json` records the requests and output IDs. `rig.json` records plate landmarks and prop masks. The Brann, Corin and Cerise prop outlines start from the same-seed LIFE-002 R7 mask coordinates, and Lio's mask was traced on his seed. The build keys and decontaminates each plate, registers the ground, delays the trailing cloth by one walk cel, and composites the seed prop layers with translation and rotation at unit scale.

Run this from the package directory with Python 3, Pillow 12.3.0, NumPy 2.3.5, and opencv-python-headless 4.12.0.88.

```sh
python3 -B build_assets.py
python3 -B build_assets.py --verify
```

The manifest covers each package file except `validation.json` itself, whose digest is compared independently after fetch. Verification fully decodes each PNG and each animated WebP cel with Pillow. Claude owns the lossless atlas pack, runtime integration and 390 px in-game clips for the owner's motion decision.
