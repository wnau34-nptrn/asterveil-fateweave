#!/usr/bin/env python3
"""Build the pet-home shop sprites and owner previews, or verify a delivery."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent
TASK = 'ART-PET-HOME-003'
REFERENCE = '50b8366562c9938c0c23414b845d2a015acb44e9'
ORIGINAL = 'incoming/ART-PET-HOME-001'
SHIPPED = 'public/assets/pets/home'
LANCZOS = Image.Resampling.LANCZOS
VIEW = (390, 844)
PREVIEW_SCALE = 2
FLOOR = (7, 50, 93, 79)
GRID = (12, 6)
DOOR = {(5, 5), (6, 5)}

# Coordinates are top-left cells. The table and bench use the shipped starter positions.
# The nest has a separate absolute CSS anchor, with a fixed collision footprint.
FURNITURE = {
    'bookshelf_low': ((3, 1), (384, 256), False, (4, 2)),
    'lamp_floor': ((1, 1), (128, 320), False, (4, 0)),
    'plant_pot': ((1, 1), (128, 192), False, (8, 2)),
    'tree_big': ((2, 1), (256, 384), False, (10, 3)),
    'chest': ((2, 1), (256, 160), False, (0, 4)),
    'toy_box': ((2, 1), (256, 160), False, (0, 3)),
    'climbing_post': ((1, 1), (128, 320), False, (8, 0)),
    'fireplace': ((3, 1), (384, 320), False, (0, 2)),
    'rug_moon': ((4, 2), (512, 320), True, (4, 3)),
    'cushion_round': ((2, 1), (256, 128), True, (9, 4)),
}
ICONS = ('icon_shop', 'hud_egg', 'hud_bowl', 'hud_status', 'hud_play', 'hud_chair')
STARTER = {'table_fruit': ((3, 1), (5, 0)), 'bench': ((3, 2), (9, 0))}
NEST = ((4, 1), (0, 0))
REFERENCE_PROPS = ('table_fruit', 'bench', 'nest_egg')
ROOM_PREVIEWS = {
    'room_bg': 'room-showcase.png',
    'room_crystal': 'room-crystal.png',
    'room_moonlake': 'room-moonlake.png',
}


def json_text(data):
    return json.dumps(data, indent=2, ensure_ascii=False) + '\n'


def read_json(path):
    return json.loads(path.read_text())


def write_png(image, path):
    path.parent.mkdir(exist_ok=True)
    image.save(path, format='PNG', optimize=True)


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sha(data):
    return hashlib.sha256(data).hexdigest()


def crop_art(sheet, crop):
    rgba = np.array(sheet.crop(tuple(crop)))
    alpha = rgba[:, :, 3]
    _, labels, stats, _ = cv2.connectedComponentsWithStats((alpha >= 26).astype('uint8'))
    areas = stats[1:, cv2.CC_STAT_AREA]
    require(areas.size > 0, f'Empty panel {crop}')
    keep = np.r_[False, areas >= max(18, areas.max() * .0028)]
    mask = cv2.dilate(keep[labels].astype('uint8'), np.ones((5, 5), dtype='uint8')) != 0
    rgba[(~mask) | (alpha < 8)] = 0
    content = Image.fromarray(rgba)
    return content.crop(content.getchannel('A').getbbox())


def base_span(image, band=.29):
    alpha = np.asarray(image.getchannel('A'))
    ys, xs = np.where(alpha >= 165)
    require(xs.size > 0, 'An asset has no solid silhouette')
    threshold = ys.max() - max(3, (ys.max() - ys.min()) * band)
    base = xs[ys >= threshold]
    left, right = np.percentile(base, [2, 98])
    return float(left), float(right), int(ys.max())


def normalize_furniture(art, size, spec, name):
    # Keep the artist's material edges while matching the shipped soft plum floor shadows.
    pixels = np.array(art)
    r, g, b, a = np.moveaxis(pixels.astype(np.int16), -1, 0)
    rows = np.arange(art.height)[:, None] >= art.height * .88
    shade = rows & (b >= .87*r) & (r >= .78*b) & (g >= .55*r) & (g < .91*r) & (a > 0)
    if name in ('fireplace', 'cushion_round'):
        shade &= a < 220
    pixels[shade, :3] = (48, 26, 52)
    pixels[shade, 3] = (pixels[shade, 3] * .36).astype(np.uint8)
    art = Image.fromarray(pixels)
    if 'stretch_x' in spec:
        art = art.resize((round(art.width * spec['stretch_x']), art.height), LANCZOS)
    w, h = size
    base_left, base_right, _ = base_span(art, spec.get('base_band', .29))
    anchor = (base_left + base_right) / 2
    if 'anchor_fraction' in spec:
        anchor = (art.width - 1) * spec['anchor_fraction']
    reserve = 4
    margin = spec.get('margin', 5)
    scale = min((w / 2 - margin) / max(anchor, art.width - anchor),
                (h - reserve - 5) / art.height)
    sprite = art.resize((round(art.width * scale), round(art.height * scale)), LANCZOS)
    x = round(w / 2 - anchor * scale)
    y = h - reserve - sprite.height
    canvas = Image.new('RGBA', size)
    shadow = Image.new('RGBA', size)
    span = (base_right - base_left) * scale
    half = min(w / 2 - 9, max(w * .20, span * .59))
    depth = max(5, round(w * .027))
    ImageDraw.Draw(shadow).ellipse((w/2-half, h-depth-4, w/2+half, h-2), fill=(48, 26, 52, 86))
    canvas.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(2.8)))
    canvas.alpha_composite(sprite, (x, y))
    return canvas


def normalize_icon(art):
    art.thumbnail((110, 110), LANCZOS)
    canvas = Image.new('RGBA', (128, 128))
    canvas.alpha_composite(art, ((128-art.width)//2, (128-art.height)//2))
    return canvas


def cell_rect(cell, footprint):
    x0, y0, x1, y1 = FLOOR
    cw, ch = (x1-x0)/GRID[0], (y1-y0)/GRID[1]
    col, row = cell
    w, h = footprint
    return x0+col*cw, y0+row*ch, x0+(col+w)*cw, y0+(row+h)*ch


def grid_placement(cells, footprint, walkable):
    x0, _, x1, y1 = cell_rect(cells, footprint)
    z = 1 if walkable else int(y1*10 + .5) - 5
    # The runtime emits these three CSS percentages to three decimal places.
    return z, round((x0+x1)/2, 3), round(y1, 3), round(x1-x0, 3)


def validate_layout():
    occupied = set()
    rugs = set()

    def reserve(piece, footprint, cells, walkable=False):
        w, h = footprint
        col, row = cells
        points = {(x, y) for x in range(col, col+w) for y in range(row, row+h)}
        require(max(x for x, _ in points) < GRID[0] and max(y for _, y in points) < GRID[1],
                f'{piece}: preview footprint leaves the grid')
        layer = rugs if walkable else occupied
        require(not (points & layer), f'{piece}: overlaps a same-layer preview footprint')
        layer.update(points)

    reserve('nest', *NEST)
    for name, (footprint, cells) in STARTER.items():
        reserve(name, footprint, cells)
    for name, (footprint, _, walkable, cells) in FURNITURE.items():
        reserve(name, footprint, cells, walkable)
    require(not (DOOR & occupied), 'Preview blocks the door cells')
    reachable = set(DOOR)
    pending = list(DOOR)
    while pending:
        x, y = pending.pop()
        for nx, ny in ((x-1,y), (x+1,y), (x,y-1), (x,y+1)):
            tile = nx, ny
            if (0 <= nx < GRID[0] and 0 <= ny < GRID[1]
                    and tile not in occupied and tile not in reachable):
                pending.append(tile)
                reachable.add(tile)
    require(len(reachable | occupied) == GRID[0]*GRID[1], 'Preview traps free floor cells')


def plate_bytes(name, references_dir):
    if references_dir and name in ('room_bg', *REFERENCE_PROPS):
        # ART-PET-HOME-001 contains the warm room and the three starter props.
        return (references_dir / f'{name}.png').read_bytes()
    return subprocess.check_output(
        ['git', 'show', f'{REFERENCE}:{SHIPPED}/{name}.webp'], cwd=ROOT,
    )


def preview_rooms(art, references_dir, backdrops):
    validate_layout()
    reference = {}
    input_hashes = {}
    for name in (*backdrops, *REFERENCE_PROPS):
        data = plate_bytes(name, references_dir)
        input_hashes[name] = sha(data)
        with Image.open(BytesIO(data)) as image:
            reference[name] = image.convert('RGBA')
    placements = []
    for name, (footprint, _, walkable, cells) in FURNITURE.items():
        placements.append((grid_placement(cells, footprint, walkable), art[name]))
    for name, (footprint, cells) in STARTER.items():
        placements.append((grid_placement(cells, footprint, False), reference[name]))
    # Match .home-nest and its inherited sprite size.
    placements.append(((555, 21.5, 56, 29), reference['nest_egg']))
    rooms = {name: render_room(reference[name], placements) for name in backdrops}
    return rooms, input_hashes


def render_room(backdrop, placements):
    frame = backdrop.resize(tuple(v*PREVIEW_SCALE for v in VIEW), LANCZOS)
    for (_, left, bottom, width), sprite in sorted(placements, key=lambda item: item[0][0]):
        w = frame.width * width / 100
        h = w * sprite.height / sprite.width
        resized = sprite.resize((round(w), round(h)), LANCZOS)
        xy = (round(frame.width * left / 100 - w/2), round(frame.height * bottom / 100 - h))
        frame.alpha_composite(resized, xy)
    return frame.convert('RGB').resize(VIEW, LANCZOS)


def centred(canvas, art, target, box):
    sprite = art.resize(target, LANCZOS)
    cx, cy = box
    canvas.alpha_composite(sprite, (cx-target[0]//2, cy-target[1]//2))


def edges_sheet(art, bg):
    canvas = Image.new('RGBA', (390, 816), bg)
    for i, name in enumerate(FURNITURE):
        im = art[name]
        scale = min(95/im.width, 110/im.height)
        size = (round(im.width*scale), round(im.height*scale))
        centred(canvas, im, size, (97+i%2*195, 62+i//2*125))
    for i, name in enumerate(ICONS):
        centred(canvas, art[name], (61, 61), (65+i%3*130, 676+i//3*97))
    return canvas.convert('RGB')


def icon_sizes_sheet(art):
    canvas = Image.new('RGBA', (390, 300), '#1b2233')
    ImageDraw.Draw(canvas).rectangle((0, 150, 389, 299), fill='#8f5934')
    for i, name in enumerate(ICONS):
        for diameter, y in ((24, 24), (28, 70), (44, 122), (24, 174), (28, 220), (44, 272)):
            centred(canvas, art[name], (diameter, diameter), (32+65*i, y))
    return canvas.convert('RGB')


def inspect_png(path):
    with Image.open(path) as im:
        require(im.format == 'PNG', f'{path.name}: invalid format')
        im.verify()
    with Image.open(path) as im:
        im.load()
        return im.copy()


def inspect_asset(path, size, furniture):
    im = inspect_png(path)
    require(im.mode == 'RGBA' and im.size == size, f'{path.name}: expected RGBA {size}')
    alpha = im.getchannel('A')
    require(alpha.getextrema() == (0, 255), f'{path.name}: alpha range')
    w, h = size
    require(all(alpha.getpixel(p) == 0 for p in ((0,0), (w-1,0), (0,h-1), (w-1,h-1))),
            f'{path.name}: alpha corners')
    box = alpha.getbbox()
    values = {'canvas_size': list(size), 'lowest_alpha_row': box[3]-1,
              'alpha_bbox_exclusive': list(box), 'sha256': sha(path.read_bytes())}
    if furniture:
        require(box[3] == h, f'{path.name}: last row misses floor')
        require(box[0] > 0 and box[2] < w and box[1] > 0, f'{path.name}: opaque canvas edge')
        left, right, _ = base_span(im)
        centre_error = abs((left+right)/2 - (w-1)/2)
        require(centre_error <= 2, f'{path.name}: base is off center by {centre_error:.2f}px')
        values['solid_base_centre_offset_px'] = round(centre_error, 2)
    else:
        require(box[0] >= 8 and box[1] >= 8 and box[2] <= 120 and box[3] <= 120,
                f'{path.name}: outside 112px safe zone')
    return values


def manifest(reference_hashes):
    items = []
    for name, (footprint, size, walkable, cells) in FURNITURE.items():
        z, left, bottom, width = grid_placement(cells, footprint, walkable)
        path = f'furniture/{name}.png'
        items.append({'id': name, 'file': path, 'cells': list(footprint), 'walkable': walkable,
                      **inspect_asset(ROOT / path, size, True),
                      'preview_grid': {'col': cells[0], 'row': cells[1], 'left_pct': left,
                                       'bottom_pct': bottom, 'width_pct': width, 'z_index': z}})
    icons = []
    for name in ICONS:
        path = f'icons/{name}.png'
        icons.append({'id': name, 'file': path, **inspect_asset(ROOT / path, (128,128), False)})
    return {'task': TASK, 'reference_commit': REFERENCE, 'preview_reference_sha256': reference_hashes,
            'preview_floor_pct': list(FLOOR), 'preview_grid_shape': list(GRID),
            'furniture': items, 'icons': icons}


def audit():
    info = read_json(ROOT / 'manifest.json')
    require(manifest(info['preview_reference_sha256']) == info, 'Asset metadata differs from PNGs')
    files = {}
    for path in sorted(ROOT.rglob('*')):
        if not path.is_file() or path == ROOT / 'validation.json':
            continue
        record = {'sha256': sha(path.read_bytes()), 'bytes': path.stat().st_size}
        if path.suffix == '.png':
            image = inspect_png(path)
            record.update(size=list(image.size), mode=image.mode)
        files[path.relative_to(ROOT).as_posix()] = record
    expected_previews = {
        **dict.fromkeys(ROOM_PREVIEWS.values(), VIEW), 'edges-dark.png': (390, 816),
        'edges-light.png': (390, 816), 'icons-at-size.png': (390, 300),
    }
    for name, size in expected_previews.items():
        record = files[f'preview-390/{name}']
        require(record['size'] == list(size) and record['mode'] == 'RGB', f'{name}: incorrect preview format')
    return {'task': TASK, 'sha256_scope': 'Every package file except this manifest.', 'files': files}


def build(references_dir):
    cv2.setNumThreads(1)
    spec = read_json(ROOT / 'sources.json')
    sheets = {}
    art = {}
    for name, definition in spec['panels'].items():
        raw = definition['source']
        if raw not in sheets:
            sheets[raw] = inspect_png(ROOT / 'source' / raw)
            require(sheets[raw].mode == 'RGBA', f'{raw}: expected real RGBA source')
        asset = crop_art(sheets[raw], definition['crop'])
        is_furniture = name in FURNITURE
        if is_furniture:
            image = normalize_furniture(asset, FURNITURE[name][1], definition, name)
        else:
            image = normalize_icon(asset)
        art[name] = image
        write_png(image, ROOT / ('furniture' if is_furniture else 'icons') / f'{name}.png')
    rooms, refs = preview_rooms(art, references_dir, ROOM_PREVIEWS)
    for name, room in rooms.items():
        write_png(room, ROOT / 'preview-390' / ROOM_PREVIEWS[name])
    for name, shade in [('dark', '#1b2233'), ('light', '#f2efe6')]:
        write_png(edges_sheet(art, shade), ROOT / 'preview-390' / f'edges-{name}.png')
    write_png(icon_sizes_sheet(art), ROOT / 'preview-390' / 'icons-at-size.png')
    (ROOT / 'manifest.json').write_text(json_text(manifest(refs)))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', action='store_true')
    parser.add_argument('--references-dir', type=Path, help='Directory holding the original 001 review PNGs.')
    args = parser.parse_args()
    if not args.verify:
        build(args.references_dir)
    report = audit()
    path = ROOT / 'validation.json'
    if args.verify:
        require(read_json(path) == report, 'Package SHA-256 manifest mismatch')
    else:
        path.write_text(json_text(report))
    print(f"Verified {len(report['files'])} hashes and fully decoded "
          f"{sum('mode' in v for v in report['files'].values())} PNGs.")


if __name__ == '__main__':
    main()
