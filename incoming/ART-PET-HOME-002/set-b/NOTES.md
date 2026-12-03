# ART-PET-HOME-002 set B

Garran, Mira, Toma, and Sefa face right in six walk cels and two sit cels per hero. The walk is 100 ms per cel. The sit plays the settling cel for a proposed 170 ms, then holds the second cel.

- [390 px walk loop](preview-390/set-b-walk-loop.webp)
- [390 px sit comparison](preview-390/set-b-sit-review.png)

The individual WebPs, stills, and light/dark contact sheets are in `preview-390/`. Review scale is 111 px for the standing seed, with that same scale applied to the sit. The room color is `#8f5934`.

## Review

| Hero | Union of inclusive alpha bounds | Authored face-width delta | Head movement in walk | Held seat contact |
| --- | --- | --- | ---: | --- |
| Garran | x 144–690, y 301–757 | −1.20% to +0.02% | 7 px | (365, 752) |
| Mira | x 168–644, y 290–754 | −0.92% to −0.27% | 7 px | (411, 752) |
| Toma | x 178–635, y 265–755 | −0.72% to +0.24% | 7 px | (422, 752) |
| Sefa | x 99–699, y 270–754 | −0.41% to +0.46% | 7 px | (388, 752) |

All 32 cels fit x 40–727 and y 224–767 when measured over every alpha-positive pixel. Their opaque contact is on row 752. The key-range count is zero across the package. Edges were reviewed on `#1b2233` and `#f2efe6`. Each cel's inclusive alpha box, hip or sole contact, width measurement, and prop rotations and positions are recorded in `strips.json`.

The face-span measurements use the visible ear and far cheek or hairline at ear height where the far ear is occluded. The separate repository `unit-anatomy-audit.py` feature match covered all frames and flagged Toma's walk 3 and 4 and held sit at 1.143, 1.152, and 1.155×. It flagged Sefa's walk 1, 3, and 4 and held sit at 1.188, 1.167, 1.170, and 1.211×. The feature check includes image features across the upper silhouette. Both heroes' two strips are marked **candidate**. Garran and Mira had zero feature-scale flags. Owner selection and in-game foot sliding review are pending for the set.

Garran's spear stays near the seed's upright angle and leans against his shoulder in the held sit. Mira retains the seed bow. Toma keeps his forehead goggles and holds his flask over his lap. Both of Sefa's daggers remain visible in reverse grip in his held pose. The inherited LIFE-002 R7 polygon masks extract the prop pixels from the verified seeds. The renderer places those layers at scale 1 with rotation and translation, retaining the visible fingers at each grip.

## Rebuild

`raw/` archives the key and transition plates, and `prompts.json` records each seed-only input. The script follows Set A's matte, body registration, one-cel fabric delay, inverse prop transforms, and preview assembly. The transition plate exposure factors bring the plates to the shared seed-relative scale. `rig.json` records the masks, authored landmarks, and separate anatomy-audit observations.

Run from this directory with Python 3, Pillow 12.3.0, NumPy 2.3.5, and OpenCV headless 4.12.0.88.

```sh
python3 -B build_assets.py
python3 -B build_assets.py --verify
```

The validation manifest hashes every other file. Its hash is compared independently when checking the downloaded branch. The four seed copies and full hashes refer to the base commit in `seeds.json`. Claude owns lossless packing and runtime integration.
