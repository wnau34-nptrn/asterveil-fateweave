#!/usr/bin/env python3
"""Claude intake for LIFE-001 W1c (owner 2026-12-03 “ทำท่ายืนของสามตัวต่อเลย”): Lyra, Eira and Seren idle loops.

Same method as the approved Aegis W1b (a seed warp: no new pixels), but applied to each hero's SHIPPED frame 0: their
atlas frame 0 is a different resample of the seed (Eira sits a few pixels off a plain seed resize), so seed-space cels
would pop against it. The part masks and motion of w1c-trio-idle/tools/warp_idle_trio.py (seed space, reviewed there)
are mapped onto frame 0 with build_victory.py's measured seed -> frame-0 mapping; each cel is warped at 4× and box-filtered
back, and only pixels the field moves are replaced, so everything outside the masks is frame 0 byte for byte.

Cels 1..7 go into a small optional atlas `<sheet>_idle` (idle-atlases.json), fetched in the background like the victory
cheers: appending them to the main atlases would break those atlases' download budgets. Frame 0 of the loop is the main
atlas frame 0 itself.

  python3 -I incoming/ART-UNIT-ANIMATION-LIFE-001/build_idle_w1c.py <repo root> [--w1d|--w1e] [--write]
"""
import hashlib, importlib.util, io, json, math, pathlib, sys
import numpy as np
from PIL import Image

ROOT = pathlib.Path(sys.argv[1]).resolve(); WRITE = '--write' in sys.argv
PKG = ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-001'
# `--w1d`: the second batch (Lio, Kael, Wynne, Astrid; owner 2026-12-03 “ท่ายืนแบบดัดภาพของตัวอื่น”), LIFE-002 seeds.
W1D = '--w1d' in sys.argv; W1E = '--w1e' in sys.argv
# Seed name -> atlas sheet where they differ (Corin and Cerise kept their earlier sheet names).
SHEET = {'corin': 'metta', 'cerise': 'lalin'}
if W1E:
    # Third batch (owner 2026-12-03 “ทำท่ายืนอีก 7 ตัวที่เหลือต่อเลย”), LIFE-002 seeds.
    NAMES = ('mira', 'garran', 'brann', 'sefa', 'toma', 'corin', 'cerise'); SEEDS = ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-002'
    TRIO = SEEDS / 'w1e-idle'; TOOL = TRIO / 'tools/warp_idle_w1e.py'
elif W1D:
    NAMES = ('lio', 'kael', 'wynne', 'astrid'); SEEDS = ROOT / 'incoming/ART-UNIT-ANIMATION-LIFE-002'
    TRIO = SEEDS / 'w1d-idle'; TOOL = TRIO / 'tools/warp_idle_w1d.py'
else:
    NAMES = ('lyra', 'eira', 'seren'); SEEDS = PKG; TRIO = PKG / 'w1c-trio-idle'; TOOL = TRIO / 'tools/warp_idle_trio.py'
F = 4  # supersampling factor


def load(name, path):
    spec = importlib.util.spec_from_file_location(name, path); mod = importlib.util.module_from_spec(spec); spec.loader.exec_module(mod); return mod


sys.argv = sys.argv[:2]
bv = load('bv', PKG / 'build_victory.py')
trio = load('trio_batch', TOOL)


def sample(image, x, y):
    h, w = image.shape[:2]
    l = np.floor(x).astype(np.intp); t = np.floor(y).astype(np.intp)
    r = np.minimum(l + 1, w - 1); b = np.minimum(t + 1, h - 1)
    fx = (x - l)[:, None]; fy = (y - t)[:, None]
    return (image[t, l] * (1 - fx) + image[t, r] * fx) * (1 - fy) + (image[b, l] * (1 - fx) + image[b, r] * fx) * fy


def premul(a):
    a = a.astype(np.float64); a[..., :3] *= a[..., 3:] / 255; return a


def unpremul(p):
    out = p.copy(); al = out[..., 3:]
    np.divide(out[..., :3] * 255, al, out=out[..., :3], where=al > 0)
    r = np.rint(np.clip(out, 0, 255)).astype(np.uint8); r[r[..., 3] == 0, :3] = 0; return r


def resize_float(a, size):
    return np.asarray(Image.fromarray(a.astype(np.float32), 'F').resize(size, Image.Resampling.BILINEAR), dtype=np.float64)


def upscale(p):
    # Lanczos on each premultiplied channel keeps outlines crisp; clip its ringing.
    chans = [np.asarray(Image.fromarray(p[..., c].astype(np.float32), 'F').resize((512 * F, 512 * F), Image.Resampling.LANCZOS), dtype=np.float64) for c in range(4)]
    up = np.clip(np.stack(chans, -1), 0, 255); up[..., :3] = np.minimum(up[..., :3], up[..., 3:]); return up


def one(name, manifest, idle_manifest):
    seed = Image.open(SEEDS / f'seeds/{name}-seed.png').convert('RGBA')
    v = json.loads((TRIO / name / 'validation.json').read_text())['files']
    for rel, meta in v.items(): assert hashlib.sha256((TRIO / name / rel).read_bytes()).hexdigest() == meta['sha256'], (name, rel)
    sheet = SHEET.get(name, name); entry = manifest[sheet]; base = ROOT / 'public/assets/units'
    data = json.loads((base / entry['atlas']).read_text()); img = Image.open(base / entry['image']).convert('RGBA')
    f0 = bv.frame_canvas(img, data, '0'); err, s, ox, oy = bv.mapping(seed, f0); assert err < 6, (name, err)
    shipped = np.asarray(f0); pre = premul(shipped); up = upscale(pre)
    masks = sorted((TRIO / name / 'masks').glob('*.png')); parts = trio.SPECS[name]['parts']; assert len(masks) == len(parts)
    w = round(512 * s * F)
    placed = []
    for path, (kind, amp, _, _) in zip(masks, parts):
        m = np.asarray(Image.open(path), dtype=np.float64) / 255
        canvas = np.zeros((512 * F, 512 * F)); small = resize_float(m, (w, w))
        x0, y0 = ox * F, oy * F; x1, y1 = min(512 * F, x0 + w), min(512 * F, y0 + w)
        canvas[y0:y1, x0:x1] = small[:y1 - y0, :x1 - x0]; placed.append((kind, amp, canvas))
    Y, X = np.indices((512 * F, 512 * F)).astype(np.float64)
    cells, rows = [], []
    for k in range(1, trio.FRAMES):
        phase = k / trio.FRAMES; dx = np.zeros((512 * F, 512 * F)); dy = np.zeros_like(dx)
        for kind, (ax, ay), m in placed:
            wgt = trio.phase_weight(phase, trio.LAGS[kind]) * (2 if kind in ('cape', 'cloth') else 1)
            if kind == 'hair': wgt /= (1 + math.sqrt(0.5)) / 2
            dx += m * ax * wgt * s * F; dy += m * ay * wgt * s * F
        moving_f = (np.abs(dx) + np.abs(dy)) > 1e-9
        warped = up.copy()
        sx = np.clip((X - dx)[moving_f], 0, 512 * F - 1); sy = np.clip((Y - dy)[moving_f], 0, 512 * F - 1)
        warped[moving_f] = sample(up, sx, sy)
        down = warped.reshape(512, F, 512, F, 4).mean(axis=(1, 3))
        moving = moving_f.reshape(512, F, 512, F).any(axis=(1, 3))
        frame = shipped.copy(); frame[moving] = unpremul(down)[moving]
        changed = np.any(frame != shipped, axis=2)
        rows.append({'frame': k, 'changedPixels': int(changed.sum()), 'maxShiftPx': round(float(np.hypot(dx, dy).max()) / F, 3)})
        cells.append(Image.fromarray(frame))
    vdata = {'frames': {}, 'meta': {'scale': '1'}}; tmp = Image.new('RGBA', (512 * len(cells), 512))
    for i, cell in enumerate(cells):
        tmp.paste(cell, (512 * i, 0))
        vdata['frames'][str(i + 1)] = {'frame': {'x': 512 * i, 'y': 0, 'w': 512, 'h': 512}, 'rotated': False, 'trimmed': False,
                                       'spriteSourceSize': {'x': 0, 'y': 0, 'w': 512, 'h': 512}, 'sourceSize': {'w': 512, 'h': 512}}
    tmp_path = PKG / f'.tmp-{name}-idle.png'; tmp.save(tmp_path)
    try: out, webp, _ = bv.repack_mod.repack(tmp_path, vdata)
    finally: tmp_path.unlink()
    decoded = Image.open(io.BytesIO(webp)).convert('RGBA')
    for i, cell in enumerate(cells): assert bv.repack_mod.same_render(bv.frame_canvas(decoded, out, str(i + 1)), cell), (name, i + 1)
    stem = f'{sheet}_idle'; image_name = f'{stem}.{hashlib.sha256(webp).hexdigest()[:12]}.webp'; out['meta']['image'] = image_name
    raw = (json.dumps(out, separators=(',', ':'), sort_keys=True) + '\n').encode(); json_name = f'{stem}.{hashlib.sha256(raw).hexdigest()[:12]}.json'
    after = {'image': image_name, 'atlas': json_name, 'width': out['meta']['size']['w'], 'height': out['meta']['size']['h'], 'frames': len(out['frames']),
             'decodedBytes': out['meta']['size']['w'] * out['meta']['size']['h'] * 4, 'downloadBytes': len(webp) + len(raw)}
    report = {'mapping': {'scale': round(s, 5), 'offset': [ox, oy], 'alphaError': round(err, 3)}, 'supersample': F, 'cels': rows, 'atlas': after}
    if WRITE:
        for old in base.glob(f'{stem}.*'): old.unlink()
        (base / image_name).write_bytes(webp); (base / json_name).write_bytes(raw); idle_manifest[sheet] = after
    return report, [f0] + cells


def main():
    manifest = json.loads((ROOT / 'src/game/visuals/unit-atlases.json').read_text())
    idle_path = ROOT / 'src/game/visuals/idle-atlases.json'
    idle_manifest = json.loads(idle_path.read_text()) if idle_path.exists() else {}
    report = {}
    for name in NAMES:
        report[name], frames = one(name, manifest, idle_manifest)
        frames[0].save(TRIO / f'ingame-{name}-400ms.webp', save_all=True, append_images=frames[1:], duration=trio.FRAME_MS, loop=0, lossless=True, quality=100, method=4)
        print(name, json.dumps({k: report[name][k] for k in ('mapping', 'atlas')}), [r['maxShiftPx'] for r in report[name]['cels']])
    if WRITE:
        idle_path.write_text(json.dumps(idle_manifest, indent=2) + '\n')
        (TRIO / 'integration.json' if W1D or W1E else PKG / 'integration-idle-w1c.json').write_text(json.dumps(report, indent=2) + '\n')


if __name__ == '__main__':
    main()
