# ART-PET-HOME-002 set D

Kael, Wynne, and Astrid face right in six walking cels and two sitting cels per hero. The walk timing is 100 ms per cel. The sit starts with a proposed 170 ms settling cel and holds the second cel.

- [390 px walk loop](preview-390/set-d-walk-loop.webp)
- [390 px settling and held sits](preview-390/set-d-sit-review.png)

The previews use the same scale for both actions, with the standing seed at 111 px on the room color `#8f5934`. Individual stills, WebP animations, and contact sheets on `#1b2233` and `#f2efe6` are in `preview-390/`.

## Pose and asset checks

The three seed digests match the LIFE-002 table and are recorded in full in `seeds.json`. All 24 cels have opaque contact on row 752 and fit the inclusive crop box x 40–727, y 224–767. The walk eye-line range is 7 px for each hero. Magenta key-range pixels measured zero and each hero was checked on both review backgrounds. Each cel's alpha bounds, face-span measurement, contact, prop transform, and result of the repository's feature-based anatomy check are listed in `strips.json`.

Kael walks with relaxed empty hands and sits cross-legged with his hands on his knees. Wynne carries the seed doll at her chest. Her hood and skirt talismans use seed pixels and swing one cel behind the walk. Astrid's seed astrolabe stays at its original angle throughout the walk and rests in her lap in the held cel. All prop transforms use unit scale and rotation plus translation. The fingers at grips are composited with the keyed pose.

| Hero | Union of inclusive alpha bounds | Authored face-width delta | Held seat contact |
| --- | --- | --- | --- |
| Kael | x 197–555, y 268–754 | −0.79% to −0.04% | (366, 752) |
| Wynne | x 190–571, y 276–755 | +0.11% to +0.87% | (427, 752) |
| Astrid | x 151–606, y 281–754 | 0.00% to +0.87% | (396, 752) |

The repository anatomy check measured all 24 delivered cels and reported zero scale flags. Kael's first held drawing measured 1.173× in the feature match. The delivered alternate measured 1.038× and retains the crossed legs and hands on knees. Both source drawings are archived.

## Rebuild

This set follows Set A's key and transition plate approach, torso and floor registration, fabric follow-through, rigid prop placement, and preview assembly. The raw plates include the three dedicated settling poses. Each generation used only that hero's seed. `prompts.json` archives the exact requests. `rig.json` contains landmarks and masks. Face widths use visible ear and far cheek landmarks where the far ear is hidden.

Use Python 3, Pillow 12.3.0, NumPy 2.3.5, and OpenCV headless 4.12.0.88 from this directory.

```sh
python3 -B build_assets.py
python3 -B build_assets.py --verify
```

The manifest hashes every package file except itself. Its digest is independently compared after fetching. The owner selects the artwork and reviews movement in game. In-game foot sliding remains unverified. Claude owns lossless packing and integration.
