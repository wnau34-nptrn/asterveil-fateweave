# ART-PET-HOME-004

Three alternate backdrops for Asterveil · Fateweave at base `a0ee1e356ada917e50372a9e1e226d90bcd91650`. The review artwork is for the owner's selection.

| ID | Name | Window and wall treatment |
| --- | --- | --- |
| `dusk` | ยามพลบค่ำ | Crescent, first stars and floating castle over indigo hills and water. Amber lamps and blue blossoms on a plum-walnut wall. |
| `mint` | สวนมิ้นต์ | Sunny lawn and hedge arch, cream-lit glass lanterns, pine trim and leafy white-flower vines. |
| `rose` | ชมพูกลีบกุหลาบ | Cherry grove with drifting petals behind rosewood glazing, rose-glass lamps and a blossom canopy. |

## Placement and review

- The redraw uses the shipped upper wall as an ImageGen layout reference. The build fits it to 780×844 and joins the floor at row 844. The floor is relit from the shipped plate's luminance so the joints, grain and plank spacing retain their coordinates down to row 1687. It keeps mid-tone walnut, pine or rosewood with subdued plank contrast.
- `preview-390/` pairs six 390×844 bare and furnished views. The contact sheet places the shipped room next to the three alternatives at the same scale. The sprites use the shipped center/bottom anchors, render sizes and layer order from ART-PET-HOME-001. Both rugs appear in each furnished preview.
- `floor-check.png` shows each 670×490 playable crop with the 12×6 grid from `rules.home`. The half-open bounds are `(55, 844, 725, 1334)` at 780×1688, with percent edges rounded to pixels.

## ImageGen settings and prompts

Each generation used the 780×844 upper crop of `ART-PET-HOME-001/room_bg.png` as a local reference, an opaque background (`transparent_background: false`) and the wall wording from ART-PET-HOME-001. No numeric seed was exposed. Each room received the shared prompt followed by its mood paragraph. The original generated walls and Rose edit are archived in `source/`.

### Shared prompt

> Original game environment concept art, one clean image, almost square 780:844. This is the UPPER WALL HALF of a portrait cozy fantasy pet lodge background. CAMERA perfectly frontal, low sense of perspective. CRITICAL: image should be entirely WALL, back-wall baseboard exactly at the bottom edge, no foreground floor, no foreshortened floor, no furniture on the ground. Room art ends in edge-to-edge continuous wooden bottom trim. No UI, no framing border, no signs, no letters or lettering, no characters, no animals, no baskets/table/bench/rugs. Readable RPG semi-chibi environment, clean dark ink outlines and saturated cel shading with restrained painted highlights, fine material detail, good contrast at mobile resolution, stylish high-end Japanese fantasy game background. No photorealism. Redraw the supplied wall as an exact alternate treatment. Treat it as a locked tracing template: fill the whole output, no zoom or crop. Preserve beam, panel and vine silhouette positions. Preserve the tall arched window with the same glazing bars, center, width and sill; the lamps at the same size and centers; the paw cloth banner at exactly the same position, scale, and silhouette; and the bookshelf with same boundaries and trim. Retain the same visual detail density/line weight. At output scale the window aperture spans x 26–74%, y 19–80%; lamp centers x 11%,89%, y 42%; banner x 2–19%, y 53–76%; bookcase x 80–99%, y 50–80%; base paneling y 86–98%. Preserve exact edge-to-edge framing. Change surfaces and motifs and redraw the scenery inside the existing glazing.

### dusk

> Deep indigo twilight. Glazing shows a violet-to-teal evening sky, a few first stars and a thin crescent moon above distant hills and one small, separately floating castle silhouette. The primary light is the two warm amber antique wall lamps, with warm glow close around each lamp. Cool midnight indigo, plum and dark walnut timber, with warm walnut highlights and clear wood grain. Same hanging vine sweeps, with small luminous blue blossoms among deep blue-green leaves. Indigo cloth banner with embroidered warm-gold paw, jewel-toned spines. No sun.

### mint

> Bright sunny mint garden lodge. Paint the broad wall surfaces soft mint and sage, with lightly honeyed pale pine trim, contrasting deep sage linework and aged brass accents. Beyond the original wood glazing bars, show a cheerful sunny mint-green garden with a rolling lawn and one distinctly readable trimmed hedge arch in the center distance, no castle. Both lamps are warm glowing clear glass lanterns with brass frames occupying the original lamp silhouettes. Top vines heavy with layered green leaves and tiny white flowers. Deep teal paw cloth with cream-gold embroidery. Maintain fully rendered detail and readable shadows.

### rose

> Soft rose room. Blush pink wall boards with pale rosewood trims and fine slightly darker rose linework. In the window only, a sunlit cherry-blossom grove in pinks and creams, layered branches and drifting petals; leave the old window pattern intact, no castle. Two warm rose-glass shaded lamps occupy the old lamp silhouettes, with brass frames. Pink and white blossoms on the existing top vine crescades with a little muted green foliage. Dusty plum cloth banner with warm cream-gold paw embroidery. Keep the painting saturated and dimensional, with deep rosewood shadows and the same carved trim.

### Rose bookshelf retry

The first Rose wall generated small lettering-like marks on a few book spines. A targeted ImageGen edit was requested using the 171×267 book-spine crop with an opaque background. The resulting decorative books replace the inside of the bookcase while retaining its outer frame.

> undefined

## Build and verification

Run with Python 3, Pillow 12.3.0 and NumPy 2.3.5. The build uses the archived wall and shelf PNGs in `source/`. The shipped room and props resolve from the sibling ART-PET-HOME-001 folder. `--verify` only needs the delivered folder.

```sh
python3 -I build_assets.py
python3 -I build_assets.py --verify
```

The 50/50 overlays against the original showed the arches, glazing, lamps, banner, bookshelf and wall trim at their corresponding positions. Fine contours and ornaments vary with the redraw. The floor joins at the exact original row, and its planks use the same pixel coordinates. The three furnished previews were inspected at 390 px. A temporary offline composite also checked the shipped Guardian and all six shipped pet idle sprites across the three floors. Review plates contain scenery alone.

The verifier checks SHA-256 and byte size of every package file except `validation.json`. It runs Pillow's PNG verification and full pixel decode on all PNGs, checks mode and dimensions, and cross-checks the room entries in `manifest.json`.
