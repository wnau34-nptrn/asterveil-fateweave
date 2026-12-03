#!/usr/bin/env python3
"""Lyra, Eira and Seren idle loops warped from their seeds (LIFE-001 W1c, Claude).

Same method as the approved Aegis W1b (w1b-aegis-idle/tools/warp_idle.py): 8 cels × 400 ms, cel 000 is the seed byte for
byte, no new pixels are drawn: each cel resamples the seed through a smooth displacement field that is zero outside soft
part masks and zero in the seed pose. Masks are generated here from blob polygons (saved under <char>/masks/), so the
whole package rebuilds from the seeds.

  python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/w1c-trio-idle/tools/warp_idle_trio.py [lyra eira seren]
"""
import hashlib, json, math, shutil, sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

PKG = Path(__file__).resolve().parents[2]
OUT = Path(__file__).resolve().parents[1]
SIZE = (512, 512)
FRAMES, FRAME_MS = 8, 400
LAGS = {'breath': 0.0, 'hair': 1 / 8, 'cape': 1 / 4, 'cloth': 1 / 4}

# Blob polygons in seed pixels. Faces, eyes, hands and weapons stay outside every mask.
# amp = (dx, dy) at full weight; pin = (y0, y1): travel grows from 0 at y0 to full at y1 (fabric hangs from a seam).
SPECS = {
    'lyra': {
        'parts': [
            ('hair', (4.8, -2.2), None, [[(128, 44), (200, 34), (290, 36), (330, 60), (318, 98), (250, 92), (190, 96), (140, 92)],
                                         [(96, 90), (140, 84), (150, 130), (140, 180), (104, 170)],
                                         [(304, 92), (334, 86), (342, 140), (316, 160)]]),
            ('breath', (0, -5.0), None, [[(170, 214), (300, 210), (300, 246), (170, 250)]]),
            ('cape', (-6.0, 0), (190, 420), [[(34, 196), (120, 176), (130, 250), (100, 330), (64, 410), (36, 396)]]),
            ('cape', (6.0, 0), (280, 440), [[(408, 300), (466, 300), (478, 400), (450, 436), (408, 420)]]),
        ],
    },
    'eira': {
        'parts': [
            ('hair', (-4.8, -1.0), None, [[(56, 206), (150, 196), (150, 272), (64, 278)]]),
            ('hair', (4.8, -1.0), None, [[(352, 214), (396, 206), (398, 272), (356, 276)]]),
            ('breath', (0, -4.0), None, [[(236, 234), (326, 234), (326, 270), (236, 270)]]),
            ('cloth', (5.0, 2.0), None, [[(100, 54), (168, 46), (176, 120), (110, 128)]]),
            ('cape', (-6.0, 0), (330, 470), [[(36, 340), (190, 340), (196, 430), (110, 470), (40, 462)]]),
            ('cape', (6.0, 0), (360, 470), [[(398, 372), (466, 372), (474, 456), (410, 462)]]),
        ],
    },
    'seren': {
        'parts': [
            ('hair', (4.8, -2.2), None, [[(150, 44), (230, 30), (320, 54), (318, 100), (240, 96), (160, 104)],
                                         [(290, 96), (322, 92), (324, 146), (298, 150)]]),
            ('breath', (0, -4.0), None, [[(196, 206), (320, 206), (320, 244), (196, 244)]]),
            ('cape', (-6.0, 0), (280, 410), [[(34, 284), (112, 284), (118, 400), (36, 400)]]),
            ('cape', (6.0, 0), (290, 410), [[(408, 292), (482, 292), (482, 404), (408, 404)]]),
            ('cloth', (5.0, 0), (380, 450), [[(60, 380), (160, 380), (160, 450), (60, 450)]]),
            ('cloth', (5.0, 0), (380, 450), [[(352, 380), (430, 380), (430, 450), (352, 450)]]),
        ],
    },
}
BLUR = 9


def phase_weight(phase, lag=0.0):
    """Periodic weight that is exactly zero in the seed pose (phase 0)."""
    return (math.cos(math.tau * lag) - math.cos(math.tau * (phase - lag))) / 2


def mask_of(polys):
    image = Image.new('L', SIZE, 0); pen = ImageDraw.Draw(image)
    for poly in polys: pen.polygon(poly, fill=255)
    return np.asarray(image.filter(ImageFilter.GaussianBlur(BLUR)), dtype=np.float64)


def sample_bilinear(image, x, y):
    l = np.floor(x).astype(np.intp); t = np.floor(y).astype(np.intp)
    r = np.minimum(l + 1, SIZE[0] - 1); b = np.minimum(t + 1, SIZE[1] - 1)
    h = (x - l)[:, None]; v = (y - t)[:, None]
    return (image[t, l] * (1 - h) + image[t, r] * h) * (1 - v) + (image[b, l] * (1 - h) + image[b, r] * h) * v


def save_loop(path, images, duration):
    images[0].save(path, save_all=True, append_images=images[1:], duration=duration, loop=0, lossless=True, quality=100, method=4)


def build(name):
    spec = SPECS[name]; seed_path = PKG / 'seeds' / f'{name}-seed.png'
    digest = hashlib.sha256(seed_path.read_bytes()).hexdigest()
    expected = json.loads((PKG / 'seeds.json').read_text())[name]['sha256']
    assert digest == expected, (name, digest)
    seed_image = Image.open(seed_path).convert('RGBA'); seed = np.asarray(seed_image)
    out = OUT / name
    for d in ('frames', 'masks', 'diff'): (out / d).mkdir(parents=True, exist_ok=True)
    y, x = np.indices((SIZE[1], SIZE[0])).astype(np.float64)
    parts = []
    for i, (kind, amp, pin, polys) in enumerate(spec['parts']):
        m = mask_of(polys)
        if pin: t = np.clip((y - pin[0]) / (pin[1] - pin[0]), 0, 1); m = m * t * t * (3 - 2 * t)
        m = np.rint(m).astype(np.uint8)  # the saved 8-bit mask is the mask used
        Image.fromarray(m).save(out / 'masks' / f'{i:02d}-{kind}.png'); m = m / 255
        parts.append((kind, amp, m))
    covered = np.logical_or.reduce([m > 0 for _, _, m in parts])
    edge = np.zeros_like(covered); edge[[0, -1], :] = True; edge[:, [0, -1]] = True
    assert not (covered & edge).any(), 'masks must leave the canvas edges fixed'
    pre = seed.astype(np.float64); pre[..., :3] *= pre[..., 3:] / 255
    images, rows, peak, worst_jacobian = [], [], {}, 1.0
    for k in range(FRAMES):
        phase = k / FRAMES; dx = np.zeros(covered.shape); dy = np.zeros(covered.shape)
        for kind, (ax, ay), m in parts:
            w = phase_weight(phase, LAGS[kind]) * (2 if kind in ('cape', 'cloth') else 1)
            if kind == 'hair': w /= (1 + math.sqrt(0.5)) / 2
            px, py = m * ax * w, m * ay * w; dx += px; dy += py
            peak[kind] = max(peak.get(kind, 0.0), float(np.hypot(px, py).max()))
        gx = np.gradient(dx, axis=1); gy = np.gradient(dy, axis=0)
        jac = (1 - gx) * (1 - gy) - np.gradient(dx, axis=0) * np.gradient(dy, axis=1)
        worst_jacobian = min(worst_jacobian, float(jac.min()))
        frame = seed.copy(); moving = (np.abs(dx) + np.abs(dy)) > 1e-9
        if moving.any():
            sx = (x - dx)[moving]; sy = (y - dy)[moving]
            assert sx.min() >= 0 and sx.max() <= SIZE[0] - 1 and sy.min() >= 0 and sy.max() <= SIZE[1] - 1
            s = sample_bilinear(pre, sx, sy); a = s[:, 3:]
            np.divide(s[:, :3] * 255, a, out=s[:, :3], where=a > 0)
            r = np.rint(np.clip(s, 0, 255)).astype(np.uint8); r[r[:, 3] == 0, :3] = 0; frame[moving] = r
        changed = np.any(frame != seed, axis=2); outside = int((changed & ~covered).sum())
        assert outside == 0 and not (k == 0 and changed.any()), (name, k, outside)
        if k == 0: shutil.copyfile(seed_path, out / 'frames/000.png')
        else: Image.fromarray(frame).save(out / 'frames' / f'{k:03d}.png')
        diff = Image.alpha_composite(Image.new('RGBA', SIZE, '#29374a'), seed_image)
        strength = np.abs(frame.astype(np.int16) - seed.astype(np.int16)).max(axis=2)
        diff.paste('#ff5c23', (0, 0, *SIZE), Image.fromarray(np.where(strength > 0, np.minimum(245, 105 + 4 * strength), 0).astype(np.uint8)))
        diff.convert('RGB').save(out / 'diff' / f'{k:03d}.png')
        images.append(Image.fromarray(frame)); rows.append({'file': f'frames/{k:03d}.png', 'phase': phase, 'changed_pixels': int(changed.sum())})
    assert worst_jacobian > 0.2, (name, worst_jacobian)  # no folding
    save_loop(out / f'idle-{name}-400ms.webp', images, FRAME_MS)
    box = images[0].getchannel('A').getbbox(); scale = 111 / (box[3] - box[1])
    small = [im.resize((round(512 * scale), round(512 * scale)), Image.Resampling.LANCZOS) for im in images]
    save_loop(out / f'idle-{name}-111px.webp', small, FRAME_MS)
    meta = {'character': name, 'move': 'idle', 'seed_sha256': digest, 'frame_size': list(SIZE), 'frameMs': FRAME_MS, 'loop': True,
            'method': 'seed warp (same as Aegis W1b), no generated pixels', 'phase_lags': LAGS, 'frames': rows,
            'measured_max_displacement_px': {k: round(v, 3) for k, v in peak.items()}, 'min_jacobian': round(worst_jacobian, 3)}
    (out / 'strips.json').write_text(json.dumps(meta, indent=2) + '\n')
    files = sorted(p for p in out.rglob('*') if p.is_file() and p.name != 'validation.json')
    (out / 'validation.json').write_text(json.dumps({'files': {str(p.relative_to(out)): {'sha256': hashlib.sha256(p.read_bytes()).hexdigest(), 'bytes': p.stat().st_size} for p in files}}, indent=2) + '\n')
    print(name, meta['measured_max_displacement_px'], 'minJ', meta['min_jacobian'])


if __name__ == '__main__':
    for n in sys.argv[1:] or list(SPECS): build(n)
