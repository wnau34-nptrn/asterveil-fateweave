#!/usr/bin/env python3
"""PET-HOME H2: pack ART-PET-HOME-002 walk/sit strips into one lossless atlas per hero, and map the approved in-game
victory cheer (LIFE-001/002 `<art>_victory` atlases, drawn at battle scale) onto the same seed space.

Usage: python3 -I scripts/pack-pet-home-heroes.py incoming/ART-PET-HOME-002/set-a [more set dirs...]

Each set has strips/<art>_walk.png (6 cels) and <art>_sit.png (2 cels) on 768×768 canvases with the 512 seed pasted at
(128, 256) (NOTES.md). The atlas keeps the crop box CROP of every cel at half size in a 4×2 grid (walk 0–5, sit 6–7).
Writes public/assets/pets/home/hero_<art>.<hash>.webp and src/ui/pet-home-heroes.json. Deterministic; lossless.
"""
import hashlib, io, json, os, re, sys
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'public/assets/pets/home')
MANIFEST = os.path.join(ROOT, 'src/ui/pet-home-heroes.json')
UNITS = os.path.join(ROOT, 'public/assets/units')
VICTORY = os.path.join(ROOT, 'src/game/visuals/victory-atlases.json')
# Art id → hero id (src/game/visuals/unit-frames.ts `unitRegistry` sheets).
HERO = {'aegis': 'guardian', 'lyra': 'tracer', 'eira': 'weaver', 'seren': 'healer',
        **{a: a for a in ('garran', 'mira', 'toma', 'sefa', 'brann', 'lio', 'metta', 'lalin', 'kael', 'wynne', 'astrid')}}
CROP = (40, 224, 728, 768)  # x0, y0, x1, y1 on the 768 canvas; the B–D briefs ask Codex to stay inside it
SCALE = 2
SEED_AT = (128, 256)
ASSETS = os.path.join(ROOT, 'src/game/visuals/assets.ts')
ART = os.path.join(ROOT, 'public/assets/art')


def game_bbox(hero):
    """The standing figure the room shows (`heroArt`: the 512 cell of units/units_<sheet>.webp), alpha bbox in cell space."""
    m = re.search(r'\b' + re.escape(hero) + r": \{ sheet: '(\w+)', frame: (\d+) \}", open(ASSETS).read())
    sheet, frame = m.group(1), int(m.group(2))
    img = Image.open(os.path.join(ART, 'units.webp' if sheet == 'units' else f'units_{sheet}.webp')).convert('RGBA')
    x, y = (frame % 2) * 512, (frame // 2) * 512
    return bbox(img.crop((x, y, x + 512, y + 512)))


def half(cel: Image.Image) -> Image.Image:
    c = cel.crop(CROP).convert('RGBa')  # premultiplied so edges do not pick up hidden colour
    w, h = c.size
    return c.resize((w // SCALE, h // SCALE), Image.LANCZOS).convert('RGBA')


def bbox(img: Image.Image):
    return img.getchannel('A').getbbox()


def main(sets):
    manifest = json.load(open(MANIFEST)) if os.path.exists(MANIFEST) else {}
    victory = json.load(open(VICTORY))
    for d in sets:
        for art, hero in HERO.items():
            walk = os.path.join(d, 'strips', f'{art}_walk.png')
            if not os.path.exists(walk):
                continue
            cels = []
            for name, n in (('walk', 6), ('sit', 2)):
                strip = Image.open(os.path.join(d, 'strips', f'{art}_{name}.png')).convert('RGBA')
                assert strip.size == (768 * n, 768), (art, name, strip.size)
                cels += [strip.crop((i * 768, 0, (i + 1) * 768, 768)) for i in range(n)]
            for c in cels:
                b = bbox(c)
                assert b and b[0] >= CROP[0] and b[1] >= CROP[1] and b[2] <= CROP[2] and b[3] <= CROP[3], (art, b)
            frames = [half(c) for c in cels]
            fw, fh = frames[0].size
            sheet = Image.new('RGBA', (fw * 4, fh * 2), (0, 0, 0, 0))
            for i, f in enumerate(frames):
                sheet.paste(f, ((i % 4) * fw, (i // 4) * fh))
            buf = io.BytesIO(); sheet.save(buf, 'WEBP', lossless=True, exact=True, quality=100, method=6)
            data = buf.getvalue(); digest = hashlib.sha256(data).hexdigest()[:12]
            back = Image.open(io.BytesIO(data)).convert('RGBA')
            assert back.tobytes() == sheet.tobytes(), art
            for old in os.listdir(OUT):
                if old.startswith(f'hero_{art}.') and old.endswith('.webp'):
                    os.remove(os.path.join(OUT, old))
            name = f'hero_{art}.{digest}.webp'
            open(os.path.join(OUT, name), 'wb').write(data)
            # Seed space → the in-game standing cell (the avatar box): same height and the same sole/centre, so walk and
            # sit stay the size of the standing figure even when the Codex seed was a different render (Eira's seed fills
            # the 512 cell, her game cell figure is 457 px tall).
            seed = Image.open(os.path.join(d, 'seeds', f'{art}.png')).convert('RGBA')
            sb, gb = bbox(seed), game_bbox(hero)
            k = (gb[3] - gb[1]) / (sb[3] - sb[1])
            to_x = lambda x: (gb[0] + gb[2]) / 2 + (x - (sb[0] + sb[2]) / 2) * k
            to_y = lambda y: gb[3] + (y - sb[3]) * k
            x0, y0 = to_x(CROP[0] - SEED_AT[0]), to_y(CROP[1] - SEED_AT[1])
            # Guard: in the avatar box the walk figure stays within 10 % of the standing figure's height.
            for c in cels[:6]:
                b = bbox(c); r = (b[3] - b[1]) * k / (gb[3] - gb[1])
                assert 0.9 <= r <= 1.1, (art, 'walk height vs standing', round(r, 3))
            entry = {'art': art, 'image': name, 'cols': 4, 'rows': 2, 'walk': [0, 1, 2, 3, 4, 5], 'sit': [6, 7], 'walkMs': 100, 'sitMs': 170,
                     # The crop box in the standing cell's space (the 512 cell is the avatar box).
                     'box': {'x': round(x0, 2), 'y': round(y0, 2), 'w': round((CROP[2] - CROP[0]) * k, 2), 'h': round((CROP[3] - CROP[1]) * k, 2)},
                     'bytes': len(data)}
            # Victory cheer: frame '1' is the seed at battle scale; map it onto the seed's own box (bottom centre).
            v = victory.get(art)
            if v:
                atlas = json.load(open(os.path.join(UNITS, v['atlas'])))
                sb = gb; one = atlas['frames']['1']['spriteSourceSize']  # onto the standing figure the room shows
                k = (sb[3] - sb[1]) / one['h']
                vx, vy = one['x'] + one['w'] / 2, one['y'] + one['h']
                sx, sy = (sb[0] + sb[2]) / 2, sb[3]
                order = sorted(atlas['frames'], key=int)
                entry['cheer'] = {
                    'image': v['image'], 'width': v['width'], 'height': v['height'], 'frameMs': 140,
                    'frames': [{
                        'x': round(sx + (atlas['frames'][f]['spriteSourceSize']['x'] - vx) * k, 2),
                        'y': round(sy + (atlas['frames'][f]['spriteSourceSize']['y'] - vy) * k, 2),
                        'w': round(atlas['frames'][f]['spriteSourceSize']['w'] * k, 2),
                        'h': round(atlas['frames'][f]['spriteSourceSize']['h'] * k, 2),
                        'fx': atlas['frames'][f]['frame']['x'], 'fy': atlas['frames'][f]['frame']['y'],
                        'fw': atlas['frames'][f]['frame']['w'], 'fh': atlas['frames'][f]['frame']['h'],
                    } for f in order if f != '0'],
                }
            manifest[hero] = entry
            print(art, hero, name, len(data), 'cheer' if v else 'no cheer')
    json.dump(dict(sorted(manifest.items())), open(MANIFEST, 'w'), indent=1)
    open(MANIFEST, 'a').write('\n')


if __name__ == '__main__':
    main(sys.argv[1:])
