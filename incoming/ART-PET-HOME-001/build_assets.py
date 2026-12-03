#!/usr/bin/env python3
"""Build or verify the pet-home PNG handoff with NumPy and Pillow."""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent
LANCZOS = Image.Resampling.LANCZOS
WIDTH, HALF_HEIGHT = 780, 844
PREVIEW_SIZE = (390, 844)
HUD_START = 1334

# Right and bottom are exclusive. Bottom follows the frontmost foot or binding.
PROP_CROPS = {
    'nest_empty.png': ('furniture-sheet.png', (59, 206, 569, 526), (486, 216)),
    'table_fruit.png': ('furniture-sheet.png', (639, 138, 1199, 555), (364, 185)),
    'bench.png': ('furniture-sheet.png', (37, 735, 562, 1173), (424, 217)),
    'rug_a.png': ('furniture-sheet.png', (620, 835, 1220, 1115), (742, 306)),
    'rug_b.png': ('small-rug.png', (140, 96, 2020, 633), (428, 148)),
}
PROP_SIZES = {
    'nest_empty.png': (512, 256),
    'nest_egg.png': (512, 256),
    'table_fruit.png': (384, 192),
    'bench.png': (448, 224),
    'rug_a.png': (768, 320),
    'rug_b.png': (448, 192),
}
PREVIEWS = {
    'preview-390/room-empty-nest.png': 'nest_empty.png',
    'preview-390/room-golden-egg.png': 'nest_egg.png',
}

# These are percentages of the room, with the bottom edge on the front of each collision box.
BLOCKING_BOXES = {
    'nest': (7, 50, 36, 56),
    'table': (46, 50, 66, 54),
    'bench': (72, 50, 93, 59),
}
RENDER_HEIGHTS = {'nest': 57, 'table': 43, 'bench': 60}
# Non-blocking decorations. Like the furniture, these use a centre/bottom anchor.
RUG_PLACEMENT = (
    ('rug_b.png', (23, 61), (98, 30)),
    ('rug_a.png', (53, 75), (172, 68)),
)


def save_png(image, path):
    image.save(path, format='PNG', optimize=True)


def wood_floor(seed):
    """Build the entire lower half from planks and light, with no scene objects."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:HALF_HEIGHT, 0:WIDTH].astype(float)
    pixels = np.empty((HALF_HEIGHT, WIDTH, 3), dtype=float)
    base = np.array([129, 72, 58])
    board_spans = []
    start = 0
    while start < HALF_HEIGHT:
        depth = int(13 + start * 0.049 + rng.integers(-2, 3))
        end = min(start + depth, HALF_HEIGHT)
        board_spans.append((start, end))
        rows = slice(start, end)
        across = x[rows]
        along = y[rows] - start
        grain = 1.9 * np.sin(along * 1.24 + np.sin(across * .018 + start) * .74)
        grain += 1.5 * np.sin(along * 2.7 + across * .014 + start)
        variation = rng.uniform(-6, 6) + 2 * np.sin(across * .026 + start)
        bevel = 4 * np.exp(-((along - 1.5) / 1.4) ** 2)
        bevel -= 12 * np.exp(-((along - depth + 1) / 1.16) ** 2)
        pixels[rows] = base + (grain + variation + bevel)[..., None]
        # Stagger the end grain of the longest planks.
        joint = int(rng.integers(74, WIDTH - 74))
        strength = 0.6 if start >= HUD_START - HALF_HEIGHT else 1
        pixels[start:end, :joint] += rng.uniform(-5, 5) * strength
        pixels[start:end, joint:joint + 1] -= 11 * strength
        pixels[start:end, joint + 1:joint + 2] += 3 * strength
        start = end

    # Warm window reflection and purple dusk shading roll off before the HUD band.
    window = np.exp(-((x - 390) / (182 + .26 * y)) ** 2)
    reflection = 20 * window * np.exp(-((y - 178) / 240) ** 2)
    shade = 14 * np.exp(-y / 20) + 15 * (abs(x - 390) / 390) ** 2 + 9 * y / HALF_HEIGHT
    pixels += reflection[..., None] * [1.65, 1.05, .52]
    pixels -= shade[..., None] * [1.06, 1.0, .43]
    pixels += rng.normal(0, .78, (HALF_HEIGHT, WIDTH, 1))
    floor = Image.fromarray(np.uint8(np.clip(pixels, 0, 255))).convert('RGBA')

    grain_layer = Image.new('RGBA', floor.size)
    draw = ImageDraw.Draw(grain_layer)
    for start, end in board_spans:
        for _ in range(23):
            left = int(rng.integers(-100, WIDTH))
            length = int(rng.integers(12, 168))
            row = int(rng.integers(start, end))
            bend = int(rng.integers(-2, 3))
            opacity = int(rng.integers(6, 18) if row < HUD_START - HALF_HEIGHT else rng.integers(4, 11))
            color = (246, 164, 116, opacity) if rng.random() > .5 else (59, 28, 38, opacity)
            draw.line([(left, row), (left + length // 3, row + bend), (left + length, row)], fill=color)
    return Image.alpha_composite(floor, grain_layer).convert('RGB')


def room(seed):
    canvas = Image.new('RGB', (WIDTH, 2 * HALF_HEIGHT))
    with Image.open(ROOT / 'source/wall.png') as wall:
        canvas.paste(wall.convert('RGB').resize((WIDTH, HALF_HEIGHT), LANCZOS))
    canvas.paste(wood_floor(seed), (0, HALF_HEIGHT))
    return canvas


def prop(name):
    source, crop, art_size = PROP_CROPS[name]
    with Image.open(ROOT / 'source' / source) as sheet:
        sprite = sheet.crop(crop).convert('RGBA')
    rgba = np.array(sprite)
    # Strip insignificant alpha speckles and soften the furniture's baked plum contact shadow.
    rgba[rgba[:, :, 3] < 24] = 0
    if name in ('nest_empty.png', 'table_fruit.png', 'bench.png'):
        shadow_start = {'nest_empty.png': 222, 'table_fruit.png': 302, 'bench.png': 339}[name]
        r, g, b, alpha = np.moveaxis(rgba[shadow_start:], -1, 0)
        shadow = (b.astype(int) > r.astype(int) + 8) & (b < 121) & (g < 86)
        alpha[shadow] = (alpha[shadow] * .39).astype(np.uint8)
    if name == 'rug_b.png':
        r, g, b, _ = np.moveaxis(rgba, -1, 0)
        violet = (b.astype(int) > r.astype(int) + 5) & (r.astype(int) > g.astype(int) + 16)
        r[violet] = (r[violet] * .66).astype(np.uint8)
        b[violet] = np.minimum(b[violet].astype(int) + 25, 255)
    clean = Image.fromarray(rgba).resize(art_size, LANCZOS)
    canvas = Image.new('RGBA', PROP_SIZES[name])
    canvas.alpha_composite(clean, ((canvas.width - clean.width) // 2, canvas.height - clean.height))
    return canvas


def egg():
    """Paint a golden shell with the diagonal gold lattice and gems of the in-game egg."""
    width, height = 124, 153
    scale = 3
    y, x = np.mgrid[0:height * scale, 0:width * scale].astype(float)
    v = y / scale / (height - 1) * 2 - 1
    u = (x / scale - width / 2) / (width / 2 - 3)
    shape = 1 + .23 * v - .07 * v * v
    distance = (u / shape) ** 2 + v * v
    normal = np.sqrt(np.maximum(0, 1 - distance))
    light = np.clip(.70 * normal - .37 * u - .47 * v, 0, 1)
    glow = .35 * np.exp(-((u + .30) / .32) ** 2 - ((v + .45) / .43) ** 2)
    light = np.clip(light + glow, 0, 1)
    tones = [(104, 48, 31), (175, 81, 33), (213, 125, 40),
             (239, 160, 46), (255, 199, 70), (255, 225, 129), (255, 243, 187)]
    steps = [0, .17, .35, .53, .76, .94, 1]
    rgb = np.stack([np.interp(light, steps, channel) for channel in zip(*tones)], axis=-1)
    line_a = np.abs(np.sin(6 * u + 7.6 * v + 2.1 * u * v))
    line_b = np.abs(np.sin(6 * u - 7.6 * v - 2.1 * u * v))
    gold = np.array([255, 224, 141])
    lattice = (np.minimum(line_a, line_b) < .082) & (distance < .94)
    rgb[lattice] = rgb[lattice] * .42 + gold * .58
    rgb[(distance > .932) & (distance < .968) & (u < .62)] = (241, 170, 57)
    rgb[distance >= .968] = (94, 46, 35)
    mask = np.uint8(np.clip((1 - distance) * 60, 0, 1) * 255)
    painted = Image.fromarray(np.dstack((rgb.astype(np.uint8), mask)))
    draw = ImageDraw.Draw(painted)
    for px, py, color in [(31, 81, '#ef95df'), (67, 69, '#7ed5ea'), (89, 101, '#bd83e7'),
                          (52, 111, '#82cba9'), (70, 131, '#73bce1'), (38, 133, '#e293ca')]:
        x0, y0 = px * scale, py * scale
        radius = 3 * scale
        draw.polygon([(x0, y0 - radius), (x0 + radius, y0), (x0, y0 + radius), (x0 - radius, y0)],
                     fill=color, outline='#dd9f4a', width=scale)
        draw.point((x0, y0 - scale), fill='#fff2b6')
    return painted.resize((width, height), LANCZOS)


def nest_with_egg(empty):
    result = empty.copy()
    shadow = Image.new('RGBA', empty.size)
    ImageDraw.Draw(shadow).ellipse((201, 167, 315, 188), fill=(23, 12, 52, 140))
    result.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(5)))
    result.alpha_composite(egg(), (194, 24))
    return result


def preview(background, sprites, nest):
    frame = background.convert('RGBA')

    def place(name, anchor, size):
        scale = 2
        x = round(anchor[0] * frame.width / 100 - size[0])
        y = round(anchor[1] * frame.height / 100 - size[1] * scale)
        frame.alpha_composite(sprites[name].resize(tuple(n * scale for n in size), LANCZOS), (x, y))

    for name, anchor, size in RUG_PLACEMENT:
        place(name, anchor, size)
    for prop_id, file in [('nest', nest), ('table', 'table_fruit.png'), ('bench', 'bench.png')]:
        left, _, right, bottom = BLOCKING_BOXES[prop_id]
        width = round((right - left) * PREVIEW_SIZE[0] / 100)
        place(file, ((left + right) / 2, bottom), (width, RENDER_HEIGHTS[prop_id]))
    return frame.convert('RGB').resize(PREVIEW_SIZE, LANCZOS)


def build():
    seeds = json.loads((ROOT / 'seeds.json').read_text())
    background = room(seeds['floor_seed'])
    sprites = {name: prop(name) for name in PROP_CROPS}
    sprites['nest_egg.png'] = nest_with_egg(sprites['nest_empty.png'])
    outputs = {'room_bg.png': background, **sprites}
    for path, nest in PREVIEWS.items():
        outputs[path] = preview(background, sprites, nest)
    return outputs


def require(test, message):
    if not test:
        raise ValueError(message)


def read_png(path):
    with Image.open(path) as image:
        require(image.format == 'PNG', f'{path}: expected PNG')
        image.verify()
    with Image.open(path) as image:
        image.load()
        return image.copy()


def file_record(path, expected):
    record = {'sha256': hashlib.sha256(path.read_bytes()).hexdigest()}
    if path.suffix != '.png':
        return record
    image = read_png(path)
    name = path.relative_to(ROOT).as_posix()
    record.update(mode=image.mode, size=list(image.size))
    if name in expected:
        target = expected[name]
        require(image.mode == target.mode and image.size == target.size and image.tobytes() == target.tobytes(),
                f'{name}: pixels differ from the reproducible build')
    if name in PROP_SIZES:
        alpha = image.getchannel('A')
        corners = [(0, 0), (image.width - 1, 0), (0, image.height - 1), (image.width - 1, image.height - 1)]
        require(alpha.getextrema() == (0, 255), f'{name}: missing full alpha range')
        require(all(alpha.getpixel(p) == 0 for p in corners), f'{name}: nontransparent corner')
        visible = alpha.point(lambda value: 255 if value >= 128 else 0).getbbox()
        require(visible[3] == image.height, f'{name}: visible base misses the bottom edge')
        require(abs((visible[0] + visible[2]) / 2 - image.width / 2) <= 4, f'{name}: off-centre art')
        record.update(alpha_corners=[0] * 4, visible_bbox=list(visible))
    return record


def audit(expected):
    files = sorted(path for path in ROOT.rglob('*') if path.is_file() and path.name != 'validation.json')
    require(set(expected) <= {path.relative_to(ROOT).as_posix() for path in files}, 'Missing required PNGs')
    return {
        'task': 'ART-PET-HOME-001',
        'sha256_scope': 'All package files except this manifest, which is compared separately after fetch.',
        'room_floor': {'first_row': 844, 'hud_first_row': HUD_START, 'material': 'continuous horizontal wood planks'},
        'preview_blocking_boxes_percent': BLOCKING_BOXES,
        'files': {path.relative_to(ROOT).as_posix(): file_record(path, expected) for path in files},
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', action='store_true', help='Check hashes and decoded PNGs without writing files.')
    args = parser.parse_args()
    expected = build()
    manifest = ROOT / 'validation.json'
    if not args.verify:
        for name, image in expected.items():
            path = ROOT / name
            path.parent.mkdir(exist_ok=True)
            save_png(image, path)
    # Round-trip tuples to JSON lists for the comparison.
    actual = json.dumps(audit(expected), indent=2, ensure_ascii=False) + '\n'
    if args.verify:
        require(manifest.read_text() == actual, 'Validation manifest mismatch')
    else:
        manifest.write_text(actual)
    info = json.loads(actual)['files']
    print(f"Verified {len(info)} SHA-256 hashes and decoded {sum('mode' in item for item in info.values())} PNGs.")


if __name__ == '__main__':
    main()
