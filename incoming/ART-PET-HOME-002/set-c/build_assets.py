#!/usr/bin/env python3
"""Build and verify the four PET-HOME set C hero strips; based on the set A handoff.."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parent
CELL = 768
SEED_OFFSET = (128, 256)
CROP = (40, 224, 728, 768)
BG = '#8f5934'
BGS = ('#1b2233', '#f2efe6')
HEROES = ('brann', 'lio', 'metta', 'lalin')
NAMES = ('Brann', 'Lio', 'Corin', 'Cerise')
WALK = ('contact', 'down', 'passing', 'up', 'other-contact', 'other-passing')
SIT = ('settling', 'held')
RES = Image.Resampling
KEY = np.array([255, 0, 255], dtype=np.float32)


def write_json(path, value):
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def alpha_bounds(im, threshold=128):
    return im.getchannel('A').point(lambda a: 255 if a >= threshold else 0).getbbox()


def key_pixels(rgb):
    rgb = rgb.astype(np.int16)
    r, g, b = np.moveaxis(rgb, -1, 0)
    # Include dark and antialiased key spill trapped between ribbons and curls.
    low = np.minimum(r, b)
    return (r >= 77) & (b >= 67) & (b >= .68 * r) & (low - g >= 32) & (g <= .57 * low)


def key_body(panel):
    rgb = np.asarray(panel.convert('RGB'))
    base_key = key_pixels(rgb)
    close_key = cv2.dilate(base_key.astype('uint8'), np.ones((7, 7), np.uint8)) != 0
    r, g, b = np.moveaxis(rgb.astype(np.int16), -1, 0)
    spill = (r > 154) & (b > 166) & (np.minimum(r, b) - g > 79) & (abs(r - b) < 57)
    bg = base_key | (spill & close_key)
    count, labels, areas, _ = cv2.connectedComponentsWithStats((~bg).astype('uint8'))
    allowed = (areas[:, cv2.CC_STAT_AREA] >= 100)
    allowed[0] = False
    matte = allowed[labels]
    if count < 2 or not matte.any():
        raise ValueError('Empty keyed panel')
    core = cv2.erode(matte.astype('uint8'), np.ones((5, 5), np.uint8)) != 0
    edge = matte & ~core
    _, nearest = cv2.distanceTransformWithLabels((~core).astype('uint8'), cv2.DIST_L2, 5,
                                                labelType=cv2.DIST_LABEL_PIXEL)
    colors = np.zeros((nearest.max() + 1, 3), dtype=np.float32)
    colors[nearest[core]] = rgb[core]
    near = colors[nearest[edge]]
    delta = near - KEY
    projected = np.einsum('ij,ij->i', rgb[edge] - KEY, delta)
    divisor = np.einsum('ij,ij->i', delta, delta)
    coverage = np.clip(projected / np.maximum(divisor, 1), 0, 1)
    result = np.zeros((*matte.shape, 4), dtype='uint8')
    result[core, :3] = rgb[core]
    result[core, 3] = 255
    result[edge, :3] = near.astype('uint8')
    result[edge, 3] = np.uint8(np.rint(coverage * 255))
    result[result[:, :, 3] == 0] = 0
    return Image.fromarray(result)


def panels_for(path, cuts):
    with Image.open(path) as plate:
        return [key_body(plate.crop((left, 0, right, plate.height)))
                for left, right in zip(cuts, cuts[1:])]


def cut_prop(seed, polygons, keep_components=None):
    mask = Image.new('L', seed.size)
    draw = ImageDraw.Draw(mask)
    for polygon in polygons:
        draw.polygon([tuple(x) for x in polygon], fill=255)
    rgba = np.array(seed)
    rgba[(np.asarray(mask) == 0) | (rgba[:, :, 3] < 25)] = 0
    if keep_components is not None:
        count, labels, stats, _ = cv2.connectedComponentsWithStats((rgba[:, :, 3] > 0).astype('uint8'))
        id_by_area = 1 + np.argsort(stats[1:, cv2.CC_STAT_AREA])
        if count > 1:
            rgba[~np.isin(labels, id_by_area[-keep_components:])] = 0
    return Image.fromarray(rgba)


def affine(image, inverse, size=(CELL, CELL)):
    return image.transform(size, Image.Transform.AFFINE, inverse, RES.BICUBIC)


def place_rigid(prop, origin, target, degrees):
    theta = math.radians(degrees)
    c, s = math.cos(theta), math.sin(theta)
    a, b = origin
    x, y = target
    inverse = (c, s, a - c*x - s*y, -s, c, b + s*x - c*y)
    return affine(prop, inverse), inverse


def keep_fingers(layer, body, x, y, radius):
    if not radius:
        return layer
    # Paint order exposes the rendered fingers through a feathered opening in the hardware.
    yy, xx = np.ogrid[:CELL, :CELL]
    distance = np.hypot((xx - x) / radius[0], (yy - y) / radius[1])
    opacity = np.array(layer.getchannel('A'), dtype=np.float32)
    opacity *= 1 - np.clip((1.0 - distance) * 2.4, 0, 1) * np.asarray(body.getchannel('A')) / 255
    layer.putalpha(Image.fromarray(np.uint8(opacity)))
    return layer


def rgba_remap(image, xx, yy):
    rgba = np.array(image, dtype=np.float32) / 255
    rgba[:, :, :3] *= rgba[:, :, 3:4]
    resampled = cv2.remap(rgba, xx, yy, cv2.INTER_LINEAR, borderMode=cv2.BORDER_CONSTANT)
    resampled[:, :, :3] /= np.maximum(resampled[:, :, 3:4], 1.e-6)
    return Image.fromarray(np.uint8(np.rint(np.clip(resampled, 0, 1) * 255)))


def anchor_body(panel, geometry, scale, target, ground):
    """Keep the head at the planned location, then taper vertical registration below the waist."""
    center_x, eye_y = geometry['head']
    right_x, target_y = target
    dx, dy = right_x - center_x * scale, target_y - eye_y * scale
    placed = affine(panel, (1 / scale, 0, -dx / scale, 0, 1 / scale, -dy / scale))
    # The inverse map can sample beyond the delivery canvas so a sole is never cropped.
    source = affine(panel, (1 / scale, 0, -dx / scale, 0, 1 / scale, -dy / scale), (CELL, CELL + 256))
    projected_bottom = alpha_bounds(source)[3] - 1
    start = round(target_y + (geometry['waist'] - eye_y) * scale * .36)
    x, y = np.meshgrid(np.arange(CELL, dtype='float32'), np.arange(CELL, dtype='float32'))
    fade = np.clip((y - start) / max(ground - start, 1), 0, 1)
    yy = y + (projected_bottom - ground) * fade
    if projected_bottom != ground:
        placed = rgba_remap(source, x, yy)
    # Map the floor sample from the keyed silhouette itself, independently of interpolation rounding.
    if alpha_bounds(placed)[3] - 1 != ground:
        arr = np.array(placed)
        arr[ground] = np.array(source)[projected_bottom]
        placed = Image.fromarray(arr)
    return placed, (right_x, target_y), (dx, dy, start, projected_bottom)


def point_on_body(xy, scale, mapping, ground):
    dx, dy, start, projected_bottom = mapping
    x, y = xy
    y = y * scale + dy
    if y > start:
        y = start + (y - start) * (ground - start) / max(projected_bottom - start, 1)
    return (round(x * scale + dx, 2), round(y, 2))


def tween(a, b, time):
    """Move the passing cel toward the opposite contact by warping the lower body."""
    luminance = []
    for image in (a, b):
        rgba = np.asarray(image, dtype=np.float32) / 255
        luminance.append(cv2.cvtColor(np.uint8((rgba[:, :, :3]*rgba[:, :, 3:4]
                                               + .24*(1-rgba[:, :, 3:4]))*255), cv2.COLOR_RGB2GRAY))
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setVariationalRefinementIterations(8)
    movement = flow.calc(luminance[0], luminance[1], None)
    x, y = np.meshgrid(np.arange(CELL, dtype='float32'), np.arange(CELL, dtype='float32'))
    fade = np.clip((y - 557) / 95, 0, 1) * np.clip((770 - y) / 37, 0, 1)
    return rgba_remap(a, x - time * fade * movement[:, :, 0], y - time * fade * movement[:, :, 1])


def image_digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def png_write(image, path):
    image.save(path, optimize=True)


def cloth_lag(body, hero, phase):
    """Move the trailing soft edges one frame after the leg phase."""
    yy, xx = np.mgrid[:CELL, :CELL].astype('float32')
    side = np.clip((360 - xx) / 205, 0, 1)
    band = np.clip((yy - 430) / 79, 0, 1) * np.clip((745 - yy) / 81, 0, 1)
    if hero in ('lio', 'lalin'):
        band = np.maximum(band, .55 * np.clip((yy - 370) / 60, 0, 1)
                          * np.clip((570 - yy) / 75, 0, 1))
    signal = math.sin(2 * math.pi * (phase - 1) / len(WALK))
    return rgba_remap(body, xx - 7 * signal * side * band, yy + 5 * signal * side * band)


def recolor_key_edges(image):
    rgba = np.array(image)
    hit = key_pixels(rgba[:, :, :3]) & (rgba[:, :, 3] > 0)
    if hit.any():
        solid = (~hit & (rgba[:, :, 3] >= 128))
        _, nearest = cv2.distanceTransformWithLabels((~solid).astype('uint8'), cv2.DIST_L2, 5,
                                                    labelType=cv2.DIST_LABEL_PIXEL)
        colors = np.zeros((nearest.max()+1, 3), dtype='uint8')
        colors[nearest[solid]] = rgba[solid, :3]
        rgba[hit, :3] = colors[nearest[hit]]
    return Image.fromarray(rgba)


def layer_props(body, prop_layers, definitions, grips, phase):
    registered = {}
    for name, art in prop_layers.items():
        spec = definitions[name]
        target = grips[name]
        degree = spec['rotationDegreesClockwise'][phase]
        layer, inverse = place_rigid(art, spec['origin'], target, degree)
        bounds = layer.getchannel('A').getbbox()
        if not bounds or not inside_crop(bounds):
            raise ValueError(f'{name}: prop extends outside crop at cel {phase + 1}: {bounds}')
        layer = keep_fingers(layer, body, *target, spec['grip'])
        body.alpha_composite(layer)
        registered[name] = {
            'sourceAnchor': spec['origin'], 'targetAnchor': list(target),
            'rotationDegreesClockwise': degree, 'scale': 1, 'visibleBounds': list(bounds),
            'inverseAffine': [round(float(value), 7) for value in inverse],
        }
    return registered


def settle_hips(body, center, ground):
    """Place the rendered hip contour on the floor while preserving the head and arms."""
    yy, xx = np.mgrid[:CELL, :CELL].astype('float32')
    alpha = np.asarray(body.getchannel('A'))
    column_contact = np.where(alpha >= 128, yy, 0).max(axis=0)
    seat_weight = np.clip((57 - abs(xx - center)) / 34, 0, 1)
    anchor = ground - 79
    shift = np.clip(ground - column_contact, 0, 38) * seat_weight
    vertical_falloff = np.clip((yy - anchor) / (ground - anchor), 0, 1)
    return rgba_remap(body, xx, yy - shift * vertical_falloff)


def inside_crop(bounds):
    left, top, right, bottom = bounds
    return left >= CROP[0] and top >= CROP[1] and right <= CROP[2] and bottom <= CROP[3]


def stage_panel(panel, geom, scale, target, ground):
    body, _, mapping = anchor_body(panel, geom, scale, target, ground)
    grips = {name: point_on_body(pt, scale, mapping, ground) for name, pt in geom['grips'].items()}
    if 'nearHand' in geom:
        grips['nearHand'] = point_on_body(geom['nearHand'], scale, mapping, ground)
    return body, grips


def align_hammer_hands(body, near, far, prop, phase):
    """Fit the gauntlets to the two existing hand occlusions in the seed hammer."""
    dx, dy = np.subtract(prop['origin'], prop['nearGrip'])
    theta = math.radians(prop['rotationDegreesClockwise'][phase])
    vector = np.array([math.cos(theta)*dx - math.sin(theta)*dy,
                       math.sin(theta)*dx + math.cos(theta)*dy])
    center = (np.array(near) + far) / 2
    if phase == len(WALK) + 1:
        center[1] += 21
    near_target, far_target = center - vector / 2, center + vector / 2
    yy, xx = np.mgrid[:CELL, :CELL].astype('float32')
    sample_x, sample_y = xx.copy(), yy.copy()
    for (x, y), target in ((near, near_target), (far, far_target)):
        distance = np.hypot((xx - x) / 108, (yy - y) / 91)
        weight = np.clip((1 - distance) / .66, 0, 1)
        sample_x -= weight * (target[0] - x)
        sample_y -= weight * (target[1] - y)
    return rgba_remap(body, sample_x, sample_y), tuple(float(v) for v in far_target)


def adjust_tween_contact(body, reference, ground):
    """Use the grounded reference pixels on the lower sole during the mixed cel."""
    pixels = np.array(body)
    ref = np.array(reference)
    # The bottom taper keeps the passing foot planted while the other knee leads.
    for row in range(ground - 13, ground + 1):
        weight = (row - ground + 13) / 13
        left = pixels[row].astype('float32')
        right = ref[row].astype('float32')
        premultiplied = left[:, :3] * left[:, 3:4] * (1-weight) + right[:, :3] * right[:, 3:4] * weight
        alpha = left[:, 3:4] * (1-weight) + right[:, 3:4] * weight
        pixels[row, :, :3] = np.uint8(np.rint(premultiplied / np.maximum(alpha, 1.e-6)))
        pixels[row, :, 3] = np.uint8(np.rint(alpha[:, 0]))
    return Image.fromarray(pixels)


def frames_for(hero, rig, expected_seed):
    seed_path = ROOT / 'seeds' / (hero + '.png')
    if image_digest(seed_path) != expected_seed['sha256']:
        raise ValueError(f'{hero}: seed hash mismatch')
    with Image.open(seed_path) as original:
        original.load()
        seed = original.copy()
    ground = alpha_bounds(seed)[3] - 1 + SEED_OFFSET[1]
    key = panels_for(ROOT / 'raw' / f'{hero}-keys.png', rig['keyCuts'])
    between = panels_for(ROOT / 'raw' / f'{hero}-transitions.png', rig['transitionCuts'])
    key_retry = []
    if 'keyRetryGeometry' in rig:
        key_retry = panels_for(ROOT / 'raw' / f'{hero}-keys-retry.png', rig['keyCuts'])
    props = {name: cut_prop(seed, spec['polygons'], spec.get('keepComponents')) for name, spec in rig['props'].items()}
    x, y = (a+b for a, b in zip(SEED_OFFSET, rig['seedEyes']))
    planned_bob = (0, 4, 1, -3, 0, 1, *rig['sitEyeDrop'])
    planned_sway = (0, 1, 2, 1, 0, -1, *rig['sitEyeShift'])
    plan = list(zip(WALK + SIT, ('key', 'between', 'key', 'tween', 'between', 'between', 'between', 'key'),
                    (0, 0, 1, None, 1, 2, 3, 2)))
    frames = []
    audits = []
    for phase, (pose, set_name, panel_index) in enumerate(plan):
        target = (x + planned_sway[phase], y + planned_bob[phase])
        if set_name == 'tween':
            key_group = key_retry or key
            scale_left = rig.get('keyRetryScale', rig['keyScale'])
            scale_right = rig['keyScale'] * rig['transitionExposure']
            left_geom = rig.get('keyRetryGeometry', rig['keyGeometry'])[1]
            right_geom = rig['transitionGeometry'][1]
            a, grips_a = stage_panel(key_group[1], left_geom, scale_left, target, ground)
            b, _ = stage_panel(between[1], right_geom, scale_right, target, ground)
            body = adjust_tween_contact(tween(a, b, .37), a, ground)
            grips = grips_a
            face_width = left_geom['faceWidth'] * scale_left
        else:
            if set_name == 'key' and key_retry and pose != 'held':
                panel, geom = key_retry[panel_index], rig['keyRetryGeometry'][panel_index]
                scale = rig['keyRetryScale']
                set_name = 'key-retry'
            elif set_name == 'key':
                panel, geom = key[panel_index], rig['keyGeometry'][panel_index]
                scale = rig['keyScale']
            else:
                panel, geom = between[panel_index], rig['transitionGeometry'][panel_index]
                scale = rig['keyScale'] * rig['transitionExposure']
            body, grips = stage_panel(panel, geom, scale, target, ground)
            face_width = geom['faceWidth'] * scale
        if hero == 'brann':
            body, grips['hammer'] = align_hammer_hands(body, grips.pop('nearHand'), grips['hammer'],
                                                       rig['props']['hammer'], phase)
        if phase < len(WALK):
            body = cloth_lag(body, hero, phase)
        if pose == 'held':
            body = settle_hips(body, rig['heldSeatContactX'], ground)
        body.paste((0, 0, 0, 0), (0, ground + 1, CELL, CELL))
        body = recolor_key_edges(body)
        body_alpha = np.asarray(body.getchannel('A'))
        body_bounds = alpha_bounds(body)
        if 'propAnchorOffsets' in rig:
            for name, (dx, dy) in rig['propAnchorOffsets'][phase].items():
                grips[name] = (grips[name][0] + dx, grips[name][1] + dy)
        transforms = layer_props(body, props, rig['props'], grips, phase)
        body = recolor_key_edges(body)
        alpha = np.asarray(body.getchannel('A'))
        bounds = alpha_bounds(body)
        seed_width = rig['seedFace'][1] - rig['seedFace'][0]
        contact_x = np.flatnonzero(body_alpha[ground] >= 128)
        groups = np.split(contact_x, np.where(np.diff(contact_x) > 1)[0] + 1)
        contact_runs = [[int(group[0]), int(group[-1])] for group in groups if group.size]
        key_spill = int(np.count_nonzero(key_pixels(np.asarray(body)[:, :, :3]) & (alpha > 0)))
        metrics = {
            'pose': pose, 'source': set_name, 'panel': panel_index,
            'headWidthPx': round(face_width, 2),
            'headWidthDeltaPercent': round(100 * (face_width / seed_width - 1), 2),
            'eyeReferenceXY': list(target), 'bodyBottomRow': body_bounds[3] - 1,
            'compositeBottomRow': bounds[3] - 1,
            'opaqueFloorPixels': len(contact_x), 'groundContactXRuns': contact_runs,
            'alphaBbox': list(body.getchannel('A').getbbox()),
            'backgroundKeyPixels': key_spill, 'props': transforms,
        }
        if pose == 'held':
            seat_x = rig['heldSeatContactX']
            seat_rows = np.where(body_alpha[:, seat_x] >= 128)[0]
            metrics['seatContactXY'] = [seat_x, int(seat_rows[-1])]
        deviations = []
        if abs(metrics['headWidthDeltaPercent']) > 4:
            deviations.append('Head width differs from seed by more than 4%.')
        if 'seatContactXY' in metrics and metrics['seatContactXY'][1] != ground:
            deviations.append('Held hip contact misses the ground row.')
        metrics['deviations'] = deviations
        audits.append(metrics)
        frames.append(body)
    return seed, ground, frames, props, audits


def strip(frames):
    result = Image.new('RGBA', (CELL * len(frames), CELL))
    for i, frame in enumerate(frames):
        result.paste(frame, (i * CELL, 0))
    return result


def preview_frame(frame, seed, ground, color=BG, width=390, height=170, row=140):
    # Use the same downscale in both poses, so sitting gets smaller on screen.
    seed_h = alpha_bounds(seed)[3] - alpha_bounds(seed)[1]
    scale = 111 / seed_h
    size = round(CELL * scale)
    res = Image.new('RGBA', (width, height), color)
    res.alpha_composite(frame.resize((size, size), RES.LANCZOS),
                        (round(width / 2 - size / 2), row - round(ground * scale)))
    return res.convert('RGB')


def read_json(name):
    return json.loads((ROOT / name).read_text())


def build():
    cv2.setNumThreads(1)
    rigs = read_json('rig.json')
    seeds = read_json('seeds.json')['heroes']
    packages = {}
    for folder in ('strips', 'preview-390', 'props'):
        (ROOT / folder).mkdir(exist_ok=True)
    sit_review = Image.new('RGB', (390, 4*186), BG)
    sit_draw = ImageDraw.Draw(sit_review)
    walk_review = []
    for hero_i, hero in enumerate(HEROES):
        seed, ground, frames, cut_props, audits = frames_for(hero, rigs[hero], seeds[hero])
        print(hero, 'contact', [m['bodyBottomRow'] for m in audits], 'head',
              [m['headWidthDeltaPercent'] for m in audits], 'key',
              [m['backgroundKeyPixels'] for m in audits], flush=True)
        for name, prop in cut_props.items():
            png_write(prop, ROOT / 'props' / f'{hero}-{name}.png')
        for name, group in (('walk', frames[:6]), ('sit', frames[6:])):
            png_write(strip(group), ROOT / 'strips' / f'{hero}_{name}.png')
            loop = [preview_frame(frame, seed, ground) for frame in group]
            png_write(loop[-1] if name == 'sit' else loop[0], ROOT / 'preview-390' / f'{hero}-{name}.png')
            animated = ROOT / 'preview-390' / f'{hero}-{name}.webp'
            loop[0].save(animated, lossless=True, save_all=True, append_images=loop[1:],
                         duration=100 if name == 'walk' else [170, 930], loop=0 if name == 'walk' else 1)
        for bg_code, bg in zip(('dark', 'light'), BGS):
            edge = Image.new('RGB', (390, 4*149), bg)
            for i, frame in enumerate(frames):
                edge.paste(preview_frame(frame, seed, ground, bg, 195, 149, 129),
                           (i % 2 * 195, i // 2 * 149))
            png_write(edge, ROOT / 'preview-390' / f'{hero}-edges-{bg_code}.png')
        baseline = 145
        for i, frame in enumerate(frames[6:]):
            sit_review.paste(preview_frame(frame, seed, ground, width=195, height=170, row=baseline),
                             (i*195, hero_i*186 + 15))
        sit_draw.text((12, hero_i*186 + 8), NAMES[hero_i], fill='#fff4dd')
        walk_review.append([preview_frame(f, seed, ground, width=195, height=171, row=145) for f in frames[:6]])
        for move, start, stop, order in (('walk', 0, 6, WALK), ('sit', 6, 8, SIT)):
            packages[f'{hero}_{move}'] = {
                'file': f'strips/{hero}_{move}.png', 'status': 'candidate', 'frameOrder': list(order),
                'loop': move == 'walk', 'frameMs': 100 if move == 'walk' else [170, 'hold'],
                'groundRow': ground, 'seedHeadWidthPx': rigs[hero]['seedFace'][1] - rigs[hero]['seedFace'][0],
                'uniformKeyScale': rigs[hero]['keyScale'],
                'transitionSheetRescale': rigs[hero]['transitionExposure'],
                **({'retryKeyScale': rigs[hero]['keyRetryScale']} if 'keyRetryScale' in rigs[hero] else {}),
                'frames': audits[start:stop],
            }
    png_write(sit_review, ROOT / 'preview-390' / 'set-c-sit-review.png')
    all_walk = []
    for phase in range(6):
        canvas = Image.new('RGB', (390, 342), BG)
        for i in range(4):
            canvas.paste(walk_review[i][phase], (i % 2 * 195, i // 2 * 171))
        all_walk.append(canvas)
    all_walk[0].save(ROOT / 'preview-390' / 'set-c-walk-loop.webp', lossless=True, save_all=True,
                    append_images=all_walk[1:], duration=100, loop=0)
    write_json(ROOT / 'strips.json', {'cell': [CELL, CELL], 'seedOffset': list(SEED_OFFSET),
                                    'facing': 'right', 'alphaCrop': list(CROP),
                                    'alphaBboxConvention': 'left, top, right exclusive, bottom exclusive',
                                    'strips': packages})


def check_image(path):
    with Image.open(path) as im:
        im.verify()
    with Image.open(path) as im:
        for i in range(getattr(im, 'n_frames', 1)):
            im.seek(i)
            im.load()
        return {'size': list(im.size), 'mode': im.mode, 'frames': getattr(im, 'n_frames', 1)}


def audit():
    result = {}
    for path in sorted(ROOT.rglob('*')):
        if path.is_file() and path.name != 'validation.json':
            digest = {'sha256': image_digest(path), 'bytes': path.stat().st_size}
            if path.suffix in ('.png', '.webp'):
                digest.update(check_image(path))
            result[path.relative_to(ROOT).as_posix()] = digest
    for name, entry in read_json('strips.json')['strips'].items():
        case = result[entry['file']]
        if case['size'] != [len(entry['frameOrder']) * CELL, CELL] or case['mode'] != 'RGBA':
            raise ValueError(f'{name}: incorrect strip layout')
        with Image.open(ROOT / entry['file']) as strip_image:
            for index, metrics in enumerate(entry['frames']):
                frame = strip_image.crop((index * CELL, 0, (index+1)*CELL, CELL))
                alpha = np.asarray(frame.getchannel('A'))
                if any(alpha[row, col] for row in (0, CELL-1) for col in (0, CELL-1)):
                    raise ValueError(f'{name} frame {index}: a corner is nontransparent')
                if alpha_bounds(frame)[3] - 1 != entry['groundRow'] or metrics['bodyBottomRow'] != entry['groundRow']:
                    raise ValueError(f'{name} frame {index}: incorrect ground contact')
                bounds = frame.getchannel('A').getbbox()
                if not bounds or not inside_crop(bounds) or list(bounds) != metrics['alphaBbox']:
                    raise ValueError(f'{name} frame {index}: invalid alpha crop or bounds metadata')
                key_count = int(np.count_nonzero(key_pixels(np.asarray(frame)[:, :, :3]) & (alpha > 0)))
                if key_count or key_count != metrics['backgroundKeyPixels']:
                    raise ValueError(f'{name} frame {index}: key spill')
                if abs(metrics['headWidthDeltaPercent']) > 4:
                    raise ValueError(f'{name} frame {index}: head-scale gate failed')
                if 'seatContactXY' in metrics:
                    seat_x, seat_y = metrics['seatContactXY']
                    if seat_y != entry['groundRow'] or alpha[seat_y, seat_x] < 128:
                        raise ValueError(f'{name} frame {index}: invalid seat contact metadata')
        if entry['loop']:
            head_rows = [frame['eyeReferenceXY'][1] for frame in entry['frames']]
            if max(head_rows) - min(head_rows) > 8:
                raise ValueError(f'{name}: excessive head movement')
    return {'manifestCoverage': 'All files except validation.json, checked separately after fetch.',
            'files': result}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--verify', action='store_true', help='Verify every SHA-256 and fully decode each asset.')
    args = parser.parse_args()
    if not args.verify:
        build()
    report = audit()
    if args.verify:
        if read_json('validation.json') != report:
            raise SystemExit('SHA-256 or image metadata mismatch')
    else:
        write_json(ROOT / 'validation.json', report)
    files = report['files']
    print(f"Verified {len(files)} file hashes and decoded {sum('mode' in entry for entry in files.values())} image files.")


if __name__ == '__main__':
    main()
