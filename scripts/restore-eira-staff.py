#!/usr/bin/env python3
"""Recover Eira's original painted pixels and repack her static and battle cells.

Run from the project root with Pillow, NumPy and SciPy. The archive sources are
pinned so running this again reconstructs the same image and atlas revisions.
"""
import hashlib
import io
import json
from pathlib import Path
import runpy
import subprocess

import numpy as np
from PIL import Image
from scipy import ndimage

CELL = 512
UNIT_SHEET = Path('public/assets/art/units.webp')
UNIT_DIR = Path('public/assets/units')
MANIFEST = Path('src/game/visuals/unit-atlases.json')
SOURCE = 'a219e9e0^'
BASE = '39a0f440'
IDLE_FRAMES = {'0', '1', '8', '9', '16'}


def archived(revision, path):
    return subprocess.check_output(['git', 'show', f'{revision}:{path.as_posix()}'])


def decode(data):
    return Image.open(io.BytesIO(data)).convert('RGBA')


def recover_figure():
    pixels = np.array(decode(archived(SOURCE, UNIT_SHEET)))
    alpha = pixels[:, :, 3]
    labels, _ = ndimage.label(alpha > 8, structure=np.ones((3, 3)))
    # The largest connected figure in Eira's slot includes the original orb and
    # the tip below its bottom edge. Neighbouring bodies have separate labels.
    counts = np.bincount(labels[CELL:2 * CELL, :CELL].ravel())
    figure = labels == (counts[1:].argmax() + 1)
    fringe = ndimage.binary_dilation(figure, iterations=3) & (alpha <= 8)
    cutout = Image.fromarray(np.where((figure | fringe)[..., None], pixels, 0).astype(np.uint8))
    bounds = cutout.getbbox()
    assert bounds[2] > CELL and bounds[0] < CELL and bounds[1] >= CELL
    return cutout.crop(bounds), bounds


def static_cell(figure):
    # Leave room for the complete silhouette and keep the illustration near the
    # cell's original bottom so its UI stage and battle fallback share the art.
    scale = (CELL - 20) / figure.width
    size = (round(figure.width * scale), round(figure.height * scale))
    cell = Image.new('RGBA', (CELL, CELL))
    cell.paste(figure.resize(size, Image.Resampling.LANCZOS), (10, CELL - 6 - size[1]))
    return cell


def battle_idle(figure, bounds):
    # Keep A1's existing .42 scale, horizontal origin and y=496 sole line.
    scale = .42
    size = (round(figure.width * scale), round(figure.height * scale))
    opaque = figure.getchannel('A').point(lambda a: 255 if a > 80 else 0).getbbox()
    x = round(CELL / 2 - CELL / 2 * scale) + round(bounds[0] * scale)
    y = 496 - round(opaque[3] * scale)
    cell = Image.new('RGBA', (CELL, CELL))
    cell.paste(figure.resize(size, Image.Resampling.LANCZOS), (x, y))
    return cell


def main():
    figure, bounds = recover_figure()
    static = static_cell(figure)
    sheet = decode(archived(BASE, UNIT_SHEET))
    sheet.paste(static, (0, CELL))
    sheet.save(UNIT_SHEET, 'WEBP', lossless=True, quality=100, method=6, exact=True)

    repacker = runpy.run_path('scripts/repack-atlas-lossless.py')
    old_entry = json.loads(archived(BASE, MANIFEST))['eira']
    old_data = json.loads(archived(BASE, UNIT_DIR / old_entry['atlas']))
    old_image = decode(archived(BASE, UNIT_DIR / old_entry['image']))
    idle = battle_idle(figure, bounds)
    cells = Image.new('RGBA', (4 * CELL, 6 * CELL))
    frames = {}
    for index, (name, frame) in enumerate(sorted(old_data['frames'].items(), key=lambda entry: int(entry[0]))):
        x, y = index % 4 * CELL, index // 4 * CELL
        cells.paste(idle if name in IDLE_FRAMES else repacker['source_canvas'](old_image, frame), (x, y))
        frames[name] = {'frame': {'x': x, 'y': y, 'w': CELL, 'h': CELL}}
    source = io.BytesIO()
    cells.save(source, 'PNG')
    source.seek(0)
    atlas, webp, _ = repacker['repack'](source, {**old_data, 'frames': frames})
    image_name = f'eira_a1.{hashlib.sha256(webp).hexdigest()[:12]}.webp'
    atlas['meta']['image'] = image_name
    raw = json.dumps(atlas, sort_keys=True, separators=(',', ':')).encode()
    atlas_name = f'eira_a1.{hashlib.sha256(raw).hexdigest()[:12]}.json'
    (UNIT_DIR / image_name).write_bytes(webp)
    (UNIT_DIR / atlas_name).write_bytes(raw)
    for old_name in {old_entry['image'], old_entry['atlas']} - {image_name, atlas_name}:
        (UNIT_DIR / old_name).unlink(missing_ok=True)
    size = atlas['meta']['size']
    width, height = size['w'], size['h']
    manifest = json.loads(MANIFEST.read_text())
    manifest['eira'] = {'image': image_name, 'atlas': atlas_name, 'width': width, 'height': height,
                        'frames': len(frames), 'decodedBytes': width * height * 4, 'downloadBytes': len(webp) + len(raw)}
    MANIFEST.write_text(json.dumps(manifest, indent=2) + '\n')
    print('units revision', hashlib.sha256(UNIT_SHEET.read_bytes()).hexdigest()[:8])
    print('Eira atlas', manifest['eira'])


if __name__ == '__main__':
    main()
