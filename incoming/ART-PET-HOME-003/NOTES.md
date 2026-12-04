# ART-PET-HOME-003

Ten cosmetic floor props, the shop icon, and five HUD icons for owner review. The furniture sprites use a bottom-centre anchor and 128 source pixels per grid cell of width. The icons use 128×128 canvases with an inset safe area.

- 390×844 room showcases on [warm](preview-390/room-showcase.png), [crystal](preview-390/room-crystal.png), and [moonlake](preview-390/room-moonlake.png)
- [Dark edge check](preview-390/edges-dark.png) and [light edge check](preview-390/edges-light.png)
- [Icons at 24, 28, and 44 px](preview-390/icons-at-size.png)

All three showcases use the same layout on the owner-approved WebP room plates from PR #439. The table and bench use their starter grid slots, and the occupied nest uses its CSS anchor. The ten new pieces use the H3 12×6 grid inside x 7–93%, y 50–79%. Their widths, front-edge anchors, and depth ordering follow `cellRect` and `drawFurniture`. The layout keeps both door cells clear and all free tiles reachable. `manifest.json` records the preview coordinates and SHA-256 of the input plates and props.

The edge sheets show the furniture in brief order, left to right across two columns, followed by the six icons in three columns. The size sheet shows shop, egg, bowl, status, play, and chair from left to right. Within each background the rows are 24, 28, and 44 px.

## Art and rebuild

ImageGen used a temporary style board made from the shipped 001 table, bench, nest variants, and rugs. The final sprites are cut from the original transparent sheets in `source/`. The narrower climbing post replaced the first version, whose platforms forced the post to occupy only about half the height of its 128×320 canvas. The retry uses a 1.88× horizontal correction to keep the thin stem and small platforms readable at game scale. Low-alpha speckle cleanup and a soft plum contact shadow finish the furniture. Footprint and alpha measurements, file hashes, and source panel coordinates are recorded in `manifest.json` and `sources.json`.

Build from the package directory with Python 3, Pillow 12.3.0, NumPy 2.3.5, and OpenCV headless 4.12.0.88. The default build reads the WebP room plates and starter props from `50b8366562c9938c0c23414b845d2a015acb44e9`. Fetch PR #439 if that commit is missing locally. `--references-dir` can supply the ART-PET-HOME-001 warm room and starter prop PNGs. The crystal and moonlake plates come from the pinned commit in either case.

```sh
python3 -B build_assets.py
python3 -B build_assets.py --verify
```

Verification fully decodes all PNGs and checks the canvas dimensions, alpha corners, horizontal base offset, bottom row, icon safe area, and SHA-256. The furniture was reviewed at the 390 px room scale on all nine approved backdrops and at 60 px source-canvas width. Edges were checked on both supplied edge backgrounds, and icon silhouettes were reviewed at 28 px on navy and brown. Owner art selection is pending.

## Generation prompts

### Casegoods

```text
Original isolated assets for a polished 2D semi-chibi fantasy RPG pet lodge. Match the attached asset sheet closely in treatment: hand-inked fine deep plum outline, saturated cel shadows, cherrywood grain, cobalt velvet, gold accents, warm upper-left key light and slight purple shadow. Use chunky rounded readable silhouettes, three-quarter FRONT view very slightly from above so tops are visible. Same world as the existing art. The attachment is a STYLE reference. Create only the new objects specified. Use real transparent background with spacious completely empty outer padding and gutters. Each object is fully separate and has clear feet and an extremely soft short contact shadow under the base. No text, numbers, logos, characters, living animals, rarity frames, floor planes, tiles or guides. No photorealism, vector flatness, white sticker outline or game UI around the object.

SQUARE 2-by-2 layout, four equal-sized quadrants, one isolated sprite each, objects generously spaced. Upper LEFT: squat warm cherrywood bookshelf with two open shelves loaded with mixed indigo, moss, wine and golden book spines with simple embossed horizontal bands but no markings that look like letters, and ONE tiny pottery sprout on top. Upper RIGHT: closed curved reddish wood chest secured with two dark iron bands and a brass clasp, one short plum ribbon draped over the lid. Lower LEFT: open warm wooden toy crate with a cobalt rubber ball, one pale braided rope shaped like a simple dog bone, and a stuffed mouse-shaped toy made of gray fabric, visible stitched seam and button dot, resting inside the crate. The stuffed toy is clearly an inanimate object, not a live character. Lower RIGHT: grounded miniature stone fireplace with a short warm wooden mantel, broad gray-violet masonry, golden-orange gentle flame contained in a deep dark opening, no fire sparks outside. The drawer-free shelf and fireplace should have large easily identifiable silhouettes.
```

### Tall furniture

```text
Original isolated assets for a polished 2D semi-chibi fantasy RPG pet lodge. Match the attached asset sheet closely in treatment: hand-inked fine deep plum outline, saturated cel shadows, cherrywood grain, cobalt velvet, gold accents, warm upper-left key light and slight purple shadow. Use chunky rounded readable silhouettes, three-quarter FRONT view very slightly from above so tops are visible. Same world as the existing art. The attachment is a STYLE reference. Create only the new objects specified. Use real transparent background with spacious completely empty outer padding and gutters. Each object is fully separate and has clear feet and an extremely soft short contact shadow under the base. No text, numbers, logos, characters, living animals, rarity frames, floor planes, tiles or guides. No photorealism, vector flatness, white sticker outline or game UI around the object.

Wide one-row sprite sheet, THREE separated equal-width columns. In the LEFT slot, a slender antique brass floor lamp on a small circular weighted base, with a narrow segmented stem, large warm amber opal shade and subtle glow restricted to the light near the shade. Lamp height about 2.5 times the diameter of its broad shade or base. In the MIDDLE slot, a small indoor tree in a stout cedar barrel tub with two short gold/iron bands, a visible warm branch trunk and a large round flourishing emerald crown, 1.55 times taller than wide. In the RIGHT slot, a narrow pet climbing post, sisal rope wrapped around a wood pillar, a bottom base and exactly two cobalt blue upholstered platforms at staggered heights recognizable in silhouette. Its silhouette is clearly different from the lamp. The individual props stand vertically, keep feet connected and wide air around the tops and bases.
```

### Low plant, rug, cushion

```text
Original isolated assets for a polished 2D semi-chibi fantasy RPG pet lodge. Match the attached asset sheet closely in treatment: hand-inked fine deep plum outline, saturated cel shadows, cherrywood grain, cobalt velvet, gold accents, warm upper-left key light and slight purple shadow. Use chunky rounded readable silhouettes, three-quarter FRONT view very slightly from above so tops are visible. Same world as the existing art. The attachment is a STYLE reference. Create only the new objects specified. Use real transparent background with spacious completely empty outer padding and gutters. Each object is fully separate and has clear feet and an extremely soft short contact shadow under the base. No text, numbers, logos, characters, living animals, rarity frames, floor planes, tiles or guides. No photorealism, vector flatness, white sticker outline or game UI around the object.

One horizontal row of THREE isolated sprites in equal-width slots on transparent, each centred in the slot. LEFT: rounded blue glazed ceramic pot with a wide scalloped rim, antique gold accent and a low leafy verdant bush with broad rounded leaves, 1.4 times taller than wide. MIDDLE: an oval low flat navy-blue rug in shallow elevated top-down front view, about 2.55 times as wide as it is deep visually, with ONE prominent golden CRESCENT MOON in the centre, gold piping and a simple border of tiny four-point stars, never a large central star. RIGHT: a plump ROUND lavender-blue velvet floor cushion in shallow elevated front view, about 2 times wider than tall, warm golden seam and three small tasseled flourishes. Distinct cushion thickness and fabric tufting but no rigid frame. The rug and cushion sit flat close to the floor.
```

### Shop and HUD icons

```text
Original isolated assets for a polished 2D semi-chibi fantasy RPG pet lodge. Match the attached asset sheet closely in treatment: hand-inked fine deep plum outline, saturated cel shadows, cherrywood grain, cobalt velvet, gold accents, warm upper-left key light and slight purple shadow. Use chunky rounded readable silhouettes, three-quarter FRONT view very slightly from above so tops are visible. Same world as the existing art. The attachment is a STYLE reference. Create only the new objects specified. Use real transparent background with spacious completely empty outer padding and gutters. Each object is fully separate and has clear feet and an extremely soft short contact shadow under the base. No text, numbers, logos, characters, living animals, rarity frames, floor planes, tiles or guides. No photorealism, vector flatness, white sticker outline or game UI around the object.

SQUARE 3-column by 2-row grid, six separate compact bold pictograms fully isolated on true transparent. Each cell centered; around every item ample blank padding and gutters. Use an illustrated semi-chibi fantasy style with fewer details, bright highlights, very dark plum edging on light materials, very legible at 28px, recognizable silhouettes with high-value gold, cream, cobalt and warm wood. Exactly these glyphs, order left to right. TOP ROW: (1) tinier cozy COBALT ARMCHAIR with ONE bright gold coin alongside it at lower right, simple blank face with a ring and no digits; (2) luminous speckled GOLDEN EGG nestled in a short little wicker nest, dominant egg; (3) cobalt PET FOOD BOWL with one red berry or red fruit at left and one large pale bone-shaped biscuit clearly visible at right. BOTTOM ROW: (4) pale GOLD PAWPRINT with a small separate CORAL HEART offset near upper right; (5) one BRIGHT BLUE striped toy BALL with two small gold motion swooshes to its left; (6) a slender readable honey-colored wooden CHAIR facing right in SIDE VIEW, tall slatted back two legs and an empty seat, no cushion. NO button plate, border, circle backing, UI panel, glyph labels, scenery, circles behind the items, letters, typography, people, pets or shadows spread around the icons.
```

### Climbing post retry

```text
Original isolated narrow pet climbing post sprite, use attached Asterveil · Fateweave pet-home sprites as the visual finish reference. On genuine transparent RGBA. ONE tall thin vertical sisal rope-wrapped pole rises from a little centered cherrywood foot, with a warm red brown base and exactly two small oval cobalt padded landings visibly attached to a single stem, staggered in height, with dark plum outlines and thin gold piping. Overall silhouette must be at least two and a half times TALLER than its entire width. The landings are TINY and almost centered on the same pole, only a little offset to left and right, do not make them stick out as broad shelves. Upright architecture, a hero prop for a one-cell footprint. Slight elevated front three-quarter view, similarly chunky semi-chibi forms, upper-left warm highlights, saturated cel shading like the reference, hand-drawn grain, light soft transparent dark contact shading just at feet. Fully inside view with generous transparent margin around the top and base, no floor, letters, markup, signage, UI, people or animals. A vertical canvas is appropriate.
```
