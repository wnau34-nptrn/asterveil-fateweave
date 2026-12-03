#!/usr/bin/env python3
"""Build and verify the four PET-HOME set D hero strips."""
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
MARGIN = 4
BG = '#8f5934'
BGS = ('#1b2233', '#f2efe6')
HEROES = ('kael', 'wynne', 'astrid')
CROP = (40, 224, 727, 767)  # inclusive pixel coordinates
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
    # Preserve the seed's violet eyes and cool cloth. Pure hot pink is the key color.
    return (r > 170) & (b > 170) & (g < 85) & (abs(r - b) < 55)


def key_body(panel):
    rgb = np.asarray(panel.convert('RGB'))
    base_key = key_pixels(rgb)
    close_key = cv2.dilate(base_key.astype('uint8'), np.ones((11, 11), np.uint8)) != 0
    r, g, b = np.moveaxis(rgb.astype(np.int16), -1, 0)
    spill = (r > 154) & (b > 166) & (np.minimum(r, b) - g > 79) & (abs(r - b) < 57)
    # Some raw sits include a thin magenta antialias shadow near the contact.
    # Apply a wider key only near the matte and only where the color is pink-purple.
    mixed = ((r.astype(float) > .74 * b) & (r - g > 27) & (b - g > 25)
             & (r - b < 45) & (b - r < 66))
    bg = base_key | ((spill | mixed) & close_key)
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


def cut_prop(seed, definition):
    mask = Image.new('L', seed.size)
    draw = ImageDraw.Draw(mask)
    for points in definition['polygons']:
        draw.polygon([tuple(x) for x in points], fill=255)
    rgba = np.array(seed)
    include = np.array(mask) > 0
    if 'redCordRegion' in definition:
        cord = Image.new('L', seed.size)
        ImageDraw.Draw(cord).polygon([tuple(p) for p in definition['redCordRegion']], fill=255)
        r, g, b = np.moveaxis(rgba[:, :, :3].astype(np.int16), -1, 0)
        include |= (np.asarray(cord) > 0) & (r > 92) & (r > g + 52) & (r > b + 40) & (g < .53*r)
    rgba[(~include) | (rgba[:, :, 3] < 25)] = 0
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


def debug_panels(path, cuts, name):
    for i, image in enumerate(panels_for(path, cuts)):
        bg = Image.new('RGBA', image.size, BGS[0])
        bg.alpha_composite(image)
        draw = ImageDraw.Draw(bg)
        for x in range(0, image.width, 25):
            draw.line((x, 0, x, image.height), fill='#726c82')
            for y in range(0, image.height, 100):
                draw.text((x+1,y+1), f'{x},{y}', fill='#fff6a8', stroke_width=1, stroke_fill='black')
        for y in range(0, image.height, 25):
            draw.line((0, y, image.width, y), fill='#726c82')
        bg.convert('RGB').save(Path('/tmp') / f'pet2-{name}-{i}.png')


def cloth_lag(body, hero, phase):
    """Move the trailing soft edges one frame after the leg phase."""
    yy, xx = np.mgrid[:CELL, :CELL].astype('float32')
    side = np.clip((360 - xx) / 205, 0, 1)
    band = np.clip((yy - 430) / 79, 0, 1) * np.clip((745 - yy) / 81, 0, 1)
    if hero in ('wynne', 'astrid'):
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
        config = definitions[name]
        target = tuple(config.get('overrides', {}).get(str(phase), grips[name]))
        degree = config['rotation'][phase]
        layer, inverse = place_rigid(art, config['origin'], target, degree)
        bounds = alpha_bounds(layer, 1)
        layer = keep_fingers(layer, body, *target, config['grip'])
        body.alpha_composite(layer)
        registered[name] = {
            'sourceAnchor': config['origin'], 'targetAnchor': list(target),
            'rotationDegreesClockwise': degree, 'scale': 1, 'alphaBbox': inclusive_bounds(bounds),
            'inverseAffine': [round(float(x), 7) for x in inverse],
        }
    return registered


def inclusive_bounds(bounds):
    left, top, right, bottom = bounds
    return [left, top, right-1, bottom-1]


def within_crop(box):
    x0, y0, x1, y1 = box
    return CROP[0] <= x0 <= x1 <= CROP[2] and CROP[1] <= y0 <= y1 <= CROP[3]


def settle_hips(body, center, ground):
    """Plant the bottom of the seated hip silhouette without moving the arms or head."""
    yy, xx = np.mgrid[:CELL, :CELL].astype('float32')
    alpha = np.asarray(body.getchannel('A'))
    column_contact = np.where(alpha >= 128, yy, 0).max(axis=0)
    seat_weight = np.clip((83 - abs(xx - center)) / 62, 0, 1)
    anchor = ground - 91
    shift = np.clip(ground - column_contact, 0, 32) * seat_weight
    vertical_falloff = np.clip((yy - anchor) / (ground - anchor), 0, 1)
    settled = np.array(rgba_remap(body, xx, yy - shift * vertical_falloff))
    settled[ground + 4:] = 0
    return Image.fromarray(settled)


def stage_panel(panel, geom, scale, target, ground):
    body, _, mapping = anchor_body(panel, geom, scale, target, ground)
    grips = {name: point_on_body(pt, scale, mapping, ground) for name, pt in geom['grips'].items()}
    return body, grips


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
    pixels[ground + 1:] = ref[ground + 1:]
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
    props = {name: cut_prop(seed, spec) for name, spec in rig['props'].items()}
    x, y = (a+b for a, b in zip(SEED_OFFSET, rig['seedEyes']))
    planned_bob = (0, 4, 0, -3, 1, 1, *rig.get('sitEyeOffsets', [27, 55]))
    planned_sway = (0, 1, 2, 1, 0, -1, 1, 4)
    plan = list(zip(WALK + SIT, ('key', 'between', 'key', 'tween', 'between', 'between', 'between', 'key'),
                    (0, 0, 1, None, 1, 2, 3, 2)))
    frames = []
    audits = []
    for phase, (pose, set_name, panel_index) in enumerate(plan):
        target = (x + planned_sway[phase], y + planned_bob[phase])
        if pose in rig:
            alternate = rig[pose]
            panel = panels_for(ROOT / alternate['file'], alternate['cuts'])[0]
            geom, scale = alternate['geometry'], alternate['scale']
            body, grips = stage_panel(panel, geom, scale, target, ground)
            face_width = geom['faceWidth'] * scale
            set_name, panel_index = f'{pose}-retry', 0
        elif set_name == 'tween':
            scale_left = rig['keyScale']
            scale_right = rig['keyScale'] * rig['transitionExposure']
            left_geom = rig['keyGeometry'][1]
            right_geom = rig['transitionGeometry'][1]
            a, grips_a = stage_panel(key[1], left_geom, scale_left, target, ground)
            b, _ = stage_panel(between[1], right_geom, scale_right, target, ground)
            body = adjust_tween_contact(tween(a, b, .37), a, ground)
            grips = grips_a
            face_width = left_geom['faceWidth'] * scale_left
        else:
            is_key = set_name == 'key'
            geom = rig['keyGeometry' if is_key else 'transitionGeometry'][panel_index]
            scale = rig['keyScale'] * (1 if is_key else rig['transitionExposure'])
            body, grips = stage_panel((key if is_key else between)[panel_index], geom, scale, target, ground)
            face_width = geom['faceWidth'] * scale
        if phase < len(WALK):
            body = cloth_lag(body, hero, phase)
        if pose == 'held':
            body = settle_hips(body, rig['heldSeatContactX'], ground)
        body = recolor_key_edges(body)
        body_alpha = np.asarray(body.getchannel('A'))
        body_bounds = alpha_bounds(body)
        for name, config in rig['props'].items():
            if name not in grips:
                offset = config.get('relativeHeld', config['relative']) if pose == 'held' else config['relative']
                grips[name] = tuple(v + delta for v, delta in zip(target, offset))
        transforms = layer_props(body, props, rig['props'], grips, phase)
        body = recolor_key_edges(body)
        alpha = np.asarray(body.getchannel('A'))
        bounds = alpha_bounds(body)
        seed_width = rig['seedFace'][1] - rig['seedFace'][0]
        contact_x = np.flatnonzero(alpha[ground] >= 128)
        floor_px = len(contact_x)
        groups = np.split(contact_x, np.where(np.diff(contact_x) > 1)[0] + 1)
        contact_runs = [[int(group[0]), int(group[-1])] for group in groups if group.size]

        side_gutters = int(np.count_nonzero(alpha[:MARGIN]) + np.count_nonzero(alpha[:, :MARGIN])
                           + np.count_nonzero(alpha[:, -MARGIN:]))
        strict_magenta = key_pixels(np.asarray(body)[:, :, :3]) & (alpha > 0)
        key_spill = int(np.count_nonzero(strict_magenta))
        alpha_bbox = inclusive_bounds(alpha_bounds(body, 1))
        audits.append({
            'pose': pose, 'source': set_name, 'panel': panel_index, 'headWidthPx': round(face_width, 2),
            'headWidthDeltaPercent': round(100 * (face_width / seed_width - 1), 2),
            'eyeReferenceXY': list(target), 'bodyBottomRow': body_bounds[3] - 1,
            'compositeBottomRow': bounds[3] - 1, 'opaqueFloorPixels': floor_px,
            'groundContactXRuns': contact_runs,
            'bottomGutterNonzeroPixels': int(np.count_nonzero(alpha[-MARGIN:])),
            'topOrSideGutterNonzeroPixels': side_gutters, 'backgroundKeyPixels': key_spill,
            'alphaBbox': alpha_bbox, 'insideCrop': within_crop(alpha_bbox),
            'anatomyAudit': rig.get('anatomyAudit', [{}] * 8)[phase],
            'props': transforms,
        })
        if pose == 'held':
            seat_x = rig['heldSeatContactX']
            seat_rows = np.where(body_alpha[:, seat_x] >= 128)[0]
            audits[-1]['seatContactXY'] = [seat_x, int(seat_rows[-1])]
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
    sit_review = Image.new('RGB', (390, len(HEROES)*186), BG)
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
        sit_draw.text((12, hero_i*186 + 8), hero.title(), fill='#fff4dd')
        walk_review.append([preview_frame(f, seed, ground, width=195, height=171, row=145) for f in frames[:6]])
        for move, start, stop, order in (('walk', 0, 6, WALK), ('sit', 6, 8, SIT)):
            packages[f'{hero}_{move}'] = {
                'file': f'strips/{hero}_{move}.png', 'frameOrder': list(order),
                'status': ('pass' if all(m['insideCrop'] and m['anatomyAudit'].get('status', 'pending') in ('ok', 'pending')
                                         for m in audits[start:stop]) else 'candidate'),
                'loop': move == 'walk', 'frameMs': 100 if move == 'walk' else [170, 'hold'],
                'groundRow': ground, 'seedHeadWidthPx': rigs[hero]['seedFace'][1] - rigs[hero]['seedFace'][0],
                'uniformKeyScale': rigs[hero]['keyScale'], 'transitionSheetRescale': rigs[hero]['transitionExposure'],
                'frames': audits[start:stop],
            }
    png_write(sit_review, ROOT / 'preview-390' / 'set-d-sit-review.png')
    all_walk = []
    for phase in range(6):
        canvas = Image.new('RGB', (390, 342), BG)
        for i in range(len(HEROES)):
            canvas.paste(walk_review[i][phase], (98 if i == 2 else i * 195, i // 2 * 171))
        all_walk.append(canvas)
    all_walk[0].save(ROOT / 'preview-390' / 'set-d-walk-loop.webp', lossless=True, save_all=True,
                    append_images=all_walk[1:], duration=100, loop=0)
    write_json(ROOT / 'strips.json', {'cell': [CELL, CELL], 'seedOffset': list(SEED_OFFSET),
                                    'facing': 'right', 'cropBoxInclusive': list(CROP), 'strips': packages})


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
                if alpha[:MARGIN].any() or alpha[:, :MARGIN].any() or alpha[:, -MARGIN:].any():
                    raise ValueError(f'{name} frame {index}: visible top or side gutter')
                if abs(metrics['headWidthDeltaPercent']) > 4 or metrics['backgroundKeyPixels'] != 0:
                    raise ValueError(f'{name} frame {index}: head scale or key-spill check failed')
                alpha_bbox = inclusive_bounds(alpha_bounds(frame, 1))
                if alpha_bbox != metrics['alphaBbox'] or within_crop(alpha_bbox) != metrics['insideCrop']:
                    raise ValueError(f'{name} frame {index}: alpha bbox or crop metadata mismatch')
                if 'seatContactXY' in metrics:
                    seat_x, seat_y = metrics['seatContactXY']
                    if seat_y != entry['groundRow'] or alpha[seat_y, seat_x] < 128:
                        raise ValueError(f'{name} frame {index}: seat contact misses the floor')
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
