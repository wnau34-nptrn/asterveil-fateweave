# ART-PET-HOME-002 set A

Owner review candidates for Aegis, Lyra, Eira, and Seren. Each hero has a six-cel walk and a two-cel sit strip. The walk loops at 100 ms per cel. The sit plays the settling cel for a proposed 170 ms, then holds the seated cel. Facing is right.

- [Four-hero walk loop at 390 px](preview-390/set-a-walk-loop.webp)
- [Settling and held sits at 390 px](preview-390/set-a-sit-review.png)
- `preview-390/` has individual animated previews, stills, and eight-cel contact sheets on `#1b2233` and `#f2efe6`. The review floor is `#8f5934` and uses a shared display scale that puts the corresponding standing seed at 111 px.

## Measured checks

| Hero | Seed head span (px) | Head-span change across eight cels | Walk eye-line range | Held seat contact |
| --- | ---: | ---: | ---: | --- |
| Aegis | 114 | −0.42% to +3.35% | 7 px | (361, 767) |
| Lyra | 120 | +0.10% to +3.13% | 7 px | (342, 767) |
| Eira | 99 | −0.20% to +1.65% | 7 px | (483, 767) |
| Seren | 123 | −2.92% to −0.20% | 7 px | (490, 767) |

Head spans are manual face landmarks with the exposed ear and far cheek or hairline at ear height as a proxy where the other ear is occluded. The values are multiplied by the shared drawing scale. One exposure adjustment per transition plate brings it to the key plate scale. The script records these measurements and every prop's seed pivot, translation, rotation and bounds in `strips.json`. It keys the archived magenta backgrounds, registers contact, and adds a trailing-cloth displacement delayed one cel in the walk. Held prop art comes from the cut seed layers, placed at unit scale by rigid transforms with the drawn fingers exposed at the grips.

- Every cel has exact row-767 opaque contact. The lower four rows have 69–570 nonzero-alpha pixels across the set. The prescribed seed offset forces that exception because all four seeds have opaque contact on row 511. The other three four-pixel gutters and all corners are transparent.
- Eira's staff head reaches the right boundary of the reference seed. The cut layer retains the given outline and original violet crystal, whose highlights contribute 141–147 pixels per cel in the automatic chroma-key color range. Key-range pixels outside the retained source prop measured zero. Lyra's seed holds one greatsword, and Eira's holds one staff.
- Opposite contact and passing cels were inspected at 390 px. Contact x-ranges are in the metadata for checking support against runtime movement. In-engine foot sliding and the held state have yet to be reviewed.

## Rebuild and handoff

The four `seeds/` copies match the hash prefixes published in `CODEX-HERO-LIFE-TH.md`. The full digests and repository paths are in `seeds.json`. The H1 brief and home renderer were read from `claude/pet-home-h1` at `94466fca`. The art branch is based on the requested game branch at `cd488c7c`.

The raw plates archive the key and transition generations. Each request was given the corresponding seed as its only reference image. `prompts.json` records those requests and output identifiers. `rig.json` contains the artwork landmarks and prop masks. Run the following from this directory with Python 3, Pillow 12.3.0, NumPy 2.3.5, and OpenCV headless 4.12.0.88.

```sh
python3 -B build_assets.py
python3 -B build_assets.py --verify
```

The SHA-256 manifest covers every package file except itself, whose digest is compared independently after fetch. Verification loads every frame of every image with Pillow. The art remains a candidate for owner selection and in-game motion review. Claude owns lossless atlas packing and runtime integration.
