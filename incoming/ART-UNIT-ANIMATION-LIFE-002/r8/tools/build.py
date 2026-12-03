#!/usr/bin/env python3
"""Build the LIFE-002 R8 cells from approved seeds, source plates and measured anchors."""
from __future__ import annotations

import argparse
import hashlib
import json
import math
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
CANVAS = 768
SEED_XY = (128, 256)
BACKGROUNDS = ('#1b2233', '#f2efe6')
RESAMPLE = Image.Resampling
CHARACTERS = ('mira', 'toma', 'corin', 'cerise')


def write_json(path, value):
    path.parent.mkdir(exist_ok=True, parents=True)
    path.write_text(json.dumps(value, indent=2, ensure_ascii=False) + '\n')


def load_json(path):
    return json.loads(path.read_text())


def cut_prop(seed, definition):
    mask = Image.new('L', seed.size)
    draw = ImageDraw.Draw(mask)
    for polygon in definition['polygons']:
        draw.polygon([tuple(point) for point in polygon], fill=255)
    rgba = np.asarray(seed).copy()
    rgba[np.asarray(mask) == 0] = 0
    return Image.fromarray(rgba)


def magenta_mask(rgb):
    red, green, blue = np.moveaxis(rgb.astype(np.int16), -1, 0)
    return (red > 130) & (blue > 130) & (np.minimum(red, blue) - green > 65) & (np.abs(red - blue) < 60)


def key_background(image):
    rgb = np.asarray(image.convert('RGB'))
    hsv = cv2.cvtColor(rgb, cv2.COLOR_RGB2HSV)
    magenta = magenta_mask(rgb)
    fringe = (hsv[:, :, 0] >= 138) & (hsv[:, :, 0] <= 164) & (hsv[:, :, 1] >= 60)
    close_edge = cv2.dilate(magenta.astype(np.uint8), np.ones((5, 5), np.uint8)) != 0
    fringe &= close_edge
    _, labels, stats, _ = cv2.connectedComponentsWithStats((~magenta & ~fringe).astype(np.uint8))
    keep = (stats[:, cv2.CC_STAT_AREA] >= 60)
    keep[0] = False
    matte = keep[labels]
    alpha = matte.astype(np.float32)
    core = cv2.erode(matte.astype(np.uint8), np.ones((3, 3), np.uint8)) != 0
    edge = matte & ~core & close_edge
    _, nearest = cv2.distanceTransformWithLabels(
        (~core).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    foregrounds = np.zeros((int(nearest.max()) + 1, 3), np.float32)
    foregrounds[nearest[core]] = rgb[core]
    near = foregrounds[nearest[edge]]
    key = np.array([255, 0, 255], np.float32)
    delta = near - key
    strength = np.einsum('ij,ij->i', rgb[edge] - key, delta)
    norm = np.einsum('ij,ij->i', delta, delta)
    alpha[edge] = np.clip(strength / np.maximum(norm, 1), 0.08, 1)
    out = np.zeros((*matte.shape, 4), np.uint8)
    out[matte, :3] = rgb[matte]
    remove_spill = edge & (alpha < 0.97)
    opacity = alpha[remove_spill, None]
    unmixed = (rgb[remove_spill] - (1 - opacity) * key) / opacity
    out[remove_spill, :3] = np.clip(unmixed, 0, 255).astype(np.uint8)
    out[:, :, 3] = np.rint(255 * alpha).astype(np.uint8)
    residual = magenta_mask(out[:, :, :3]) & (out[:, :, 3] > 0)
    out[residual, :3] = foregrounds[nearest[residual]].astype(np.uint8)
    return Image.fromarray(out)


def opaque_bounds(image):
    mask = np.asarray(image.getchannel('A')) >= 128
    ys, xs = np.nonzero(mask)
    return int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max())


def anchor_body(image, scale, attach_x, target_x, ground):
    bbox = image.getbbox()
    body = image.crop(bbox)
    new_size = (round(body.width * scale), round(body.height * scale))
    body = body.resize(new_size, RESAMPLE.LANCZOS)
    offset = (round(target_x - (attach_x - bbox[0]) * scale), ground - opaque_bounds(body)[3])
    canvas = Image.new('RGBA', (CANVAS, CANVAS))
    canvas.paste(body, offset)
    return canvas, (offset[0] - bbox[0] * scale, offset[1] - bbox[1] * scale)


def image_float(image):
    rgba = np.asarray(image, dtype=np.float32) / 255
    rgba[:, :, :3] *= rgba[:, :, 3:]
    return rgba


def tween(a, b, progress):
    """Motion-compensated interpolation in premultiplied RGBA."""
    aa, bb = image_float(a), image_float(b)
    gray = [cv2.cvtColor(np.uint8((x[:, :, :3] + 0.25 * (1 - x[:, :, 3:])) * 255), cv2.COLOR_RGB2GRAY) for x in (aa, bb)]
    flow = cv2.DISOpticalFlow_create(cv2.DISOPTICAL_FLOW_PRESET_MEDIUM)
    flow.setVariationalRefinementIterations(8)
    flow_ab = flow.calc(gray[0], gray[1], None)
    flow_ba = flow.calc(gray[1], gray[0], None)
    grid_x, grid_y = np.meshgrid(np.arange(CANVAS, dtype=np.float32), np.arange(CANVAS, dtype=np.float32))
    left, right = [cv2.remap(rgba, grid_x - .5 * f[:, :, 0], grid_y - .5 * f[:, :, 1], cv2.INTER_LINEAR) for rgba, f in ((aa, flow_ab * (2 * progress)), (bb, flow_ba * (2 * (1 - progress))))]
    # Prefer covering samples at disocclusions to avoid see-through hands and outlines.
    left_weight = left[:, :, 3:4] * (1 - progress)
    right_weight = right[:, :, 3:4] * progress
    weight = left_weight / np.maximum(left_weight + right_weight, 1.e-6)
    blend = left * weight + right * (1.0 - weight)
    blend[:, :, :3] /= np.maximum(blend[:, :, 3:], 1.e-6)
    return Image.fromarray(np.uint8(np.rint(np.clip(blend, 0, 1) * 255)))


def clean_spill(image):
    rgba = np.array(image)
    residual = magenta_mask(rgba[:, :, :3]) & (rgba[:, :, 3] > 0)
    acceptable = (~magenta_mask(rgba[:, :, :3])) & (rgba[:, :, 3] >= 128)
    _, nearest = cv2.distanceTransformWithLabels(
        (~acceptable).astype(np.uint8), cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL
    )
    colors = np.zeros((int(nearest.max()) + 1, 3), np.uint8)
    colors[nearest[acceptable]] = rgba[acceptable, :3]
    rgba[residual, :3] = colors[nearest[residual]]
    return Image.fromarray(rgba)


def place_prop(body, prop, source_anchor, target_anchor, degrees, grip_radius):
    radians = math.radians(degrees)
    c, s = math.cos(radians), math.sin(radians)
    a, b = source_anchor
    x, y = target_anchor
    # Inverse map from 768 canvas to source. Unit scale keeps original prop length.
    matrix = (c, s, a - c*x - s*y, -s, c, b + s*x - c*y)
    layer = prop.transform(body.size, Image.Transform.AFFINE, matrix, RESAMPLE.BICUBIC)
    if grip_radius:
        alpha = np.array(layer.getchannel('A'))
        ys, xs = np.ogrid[:CANVAS, :CANVAS]
        distance = np.hypot((xs - x) / grip_radius, (ys - y) / grip_radius)
        # Keep the key plate's painted fingers over the hardware at the contact point.
        fingers = np.clip((1 - distance) * 2, 0, 1) * np.asarray(body.getchannel('A')) / 255
        layer.putalpha(Image.fromarray(np.uint8(alpha * (1 - fingers))))
    body.alpha_composite(layer)
    return opaque_bounds(layer)


def strip_layout(path, count=3, cuts=None):
    image = Image.open(path).convert('RGB')
    keyed = key_background(image)
    columns = cuts or [round(i * image.width / count) for i in range(count + 1)]
    panels = []
    for left, right in zip(columns, columns[1:]):
        panel = np.array(keyed.crop((left, 0, right, image.height)))
        _, labels, stats, _ = cv2.connectedComponentsWithStats(
            (panel[:, :, 3] > 0).astype(np.uint8)
        )
        for label, (x, _, width, _, area) in enumerate(stats[1:], 1):
            if area < 150 or ((x == 0 or x + width == right - left) and area < 3800):
                panel[labels == label] = 0
        panels.append(Image.fromarray(panel))
    return panels


def lock_soles(image, ground, split_x, both):
    """Align opaque boot contact with the seed. Limit in-between corrections to placement."""
    rgba = np.array(image)
    current = opaque_bounds(image)[3]
    if current != ground:
        image = Image.new('RGBA', image.size)
        image.paste(Image.fromarray(rgba), (0, ground - current))
        rgba = np.array(image)
    if not both:
        return image
    for left, right in ((0, split_x), (split_x, CANVAS)):
        rows = np.flatnonzero(np.any(rgba[:, left:right, 3] >= 128, axis=1))
        delta = ground - int(rows[-1])
        if not 0 < delta <= 14:
            continue
        start = ground - 34
        xs, ys = np.meshgrid(np.arange(left, right, dtype=np.float32),
                             np.arange(start, CANVAS, dtype=np.float32))
        rgba[start:, left:right] = cv2.remap(
            rgba, xs, ys - delta * np.clip((ys - start) / (ground - start), 0, 1),
            cv2.INTER_NEAREST
        )
    return Image.fromarray(rgba)


def annotate(name, plate):
    panels = strip_layout(plate)
    for i, image in enumerate(panels):
        path = Path('/tmp/fate-r8') / f'{name}-{i}.png'
        reference = Image.new('RGB', image.size, BACKGROUNDS[0])
        reference.paste(image, mask=image.getchannel('A'))
        draw = ImageDraw.Draw(reference)
        for x in range(0, image.width, 50):
            draw.line((x, 0, x, image.height), fill='#6d5870', width=1)
            for y in range(0, image.height, 100):
                draw.text((x + 2, y + 2), f'{x},{y}', fill='#6dedba', stroke_width=1, stroke_fill='#18252e')
        for y in range(0, image.height, 50):
            draw.line((0, y, image.width, y), fill='#6d5870', width=1)
        reference.save(path)


def measure(image):
    _, top, _, ground = opaque_bounds(image)
    alpha = np.asarray(image.getchannel('A'))
    rgba = np.asarray(image)
    return {
        'compositeHeight': ground - top + 1,
        'ground': ground,
        'edgePixels': int(np.count_nonzero(alpha[:4]) + np.count_nonzero(alpha[-4:]) +
                          np.count_nonzero(alpha[4:-4, :4]) + np.count_nonzero(alpha[4:-4, -4:])),
        'magentaPixels': int(np.count_nonzero(magenta_mask(rgba[:, :, :3]) & (alpha > 0))),
        'opaqueGroundPixelsL_R': [int(np.count_nonzero(s >= 128)) for s in np.split(alpha[ground], 2)]
    }


def comparison(seed, held, destination):
    canvas = Image.new('RGB', (1536, 1536))
    for row, color in enumerate(BACKGROUNDS):
        for column, frame in enumerate((seed, held)):
            panel = Image.new('RGB', (768, 768), color)
            panel.paste(frame, mask=frame.getchannel('A'))
            canvas.paste(panel, (column * 768, row * 768))
    canvas.save(destination)


def mini(frame, baseline, scale, color, width=130, height=160):
    tile = Image.new('RGB', (width, height), color)
    cropped = frame.crop((0, 0, CANVAS, baseline + 1))
    sprite = cropped.resize((round(CANVAS * scale), round(cropped.height * scale)), RESAMPLE.LANCZOS)
    tile.paste(sprite, ((tile.width - sprite.width) // 2, height - 17 - sprite.height), sprite.getchannel('A'))
    return tile


def preview(frames, baseline, scale, name, path):
    sheet = Image.new('RGB', (390, 660), BACKGROUNDS[0])
    draw = ImageDraw.Draw(sheet)
    draw.text((8, 6), f'{name.title()} · R8 · 111 px seed height', fill='white')
    for b, background in enumerate(BACKGROUNDS):
        for i, frame in enumerate(frames):
            tile = mini(frame, baseline, scale, background)
            tile_draw = ImageDraw.Draw(tile)
            tile_draw.text((6, 145), ('Seed', 'Anticipation', 'Rise', 'Peak', 'Settle', 'Held')[i],
                           fill='white' if b == 0 else '#202a38')
            sheet.paste(tile, ((i % 3) * 130, 20 + (b * 2 + i // 3) * 160))
    sheet.save(path)


def point(xy, scale, origin):
    return tuple(round(value * scale + offset, 2) for value, offset in zip(xy, origin))


def mix(left, right, progress):
    return np.asarray(left) * (1 - progress) + np.asarray(right) * progress


def mix_points(left, right, progress):
    return {name: tuple(mix(left[name], right[name], progress)) for name in left}


def eye_angle(eyes):
    left, right = eyes
    return math.degrees(math.atan2(right[1] - left[1], right[0] - left[0]))


def pose_motion(hands, eyes, initial_hands, initial_eyes, initial_props, position):
    delta = {name: round(math.dist(xy, initial_hands[name]), 2) for name, xy in hands.items()}
    prop_delta = {name: round(math.dist(xy, initial_props[name]), 2) for name, (xy, _) in position.items()}
    return {
        'hands': {name: [round(float(c), 2) for c in xy] for name, xy in hands.items()},
        'handDistancePx': delta,
        'propGripDistancePx': prop_delta,
        'eyeLine': [[round(c, 2) for c in xy] for xy in eyes],
        'headTiltDegrees': round(eye_angle(eyes) - eye_angle(initial_eyes), 2),
    }


def held_comparison(name, seed, held, ground, display_scale):
    color = BACKGROUNDS[0]
    row = Image.new('RGB', (390, 167), color)
    for column, (label, frame) in enumerate((('seed', seed), ('held', held))):
        tile = mini(frame, ground, display_scale, color, width=195, height=row.height)
        ImageDraw.Draw(tile).text((8, 151), f'{name.title()} · {label}', fill='white')
        row.paste(tile, (column * 195, 0))
    return row


def rerender(root, name, props, config, seed_paths, key_output):
    entry = config[name]
    source = root / 'raw' / entry['plate']
    seed_file = seed_paths[name]
    seed_hash = hashlib.sha256(seed_file.read_bytes()).hexdigest()
    assert seed_hash.startswith(entry['hashPrefix']), name
    seed = Image.open(seed_file).convert('RGBA')
    panels = strip_layout(source, cuts=entry.get('cuts'))
    seed_frame = Image.new('RGBA', (CANVAS, CANVAS))
    seed_frame.paste(seed, SEED_XY)
    ground = opaque_bounds(seed_frame)[3]
    scale = entry['seedHeadWidth'] / entry['poses'][2]['headWidth']
    body = []
    transforms = []
    hands = []
    eyes = []
    for index, (panel, pose) in enumerate(zip(panels, entry['poses'])):
        canvas, origin = anchor_body(panel, scale, *pose['rootX'], ground)
        body.append(lock_soles(canvas, ground, pose['rootX'][1], index == 2))
        hands.append({key: point(xy, scale, origin) for key, xy in pose['hands'].items()})
        eyes.append([point(xy, scale, origin) for xy in pose['eyes']])
        transforms.append({
            prop: ([round(x * scale + origin[0], 2), round(y * scale + origin[1], 2)], rotation)
            for prop, (x, y, rotation) in pose['props'].items()
        })

    tween_times = entry.get('tweenTimes', [.5, .5])
    poses = dict(zip((0, 2, 4), body))
    drawn_metrics = {}
    if key_output is None:
        if 'tweenPlate' in entry:
            tween_panels = strip_layout(root / 'raw' / entry['tweenPlate'])
            # Register the supplemental raster to key-plate pixel density once,
            # using the repeated held pose. All five drawings then share the R8 scale.
            registration = entry['poses'][2]['headWidth'] / entry['tweenCalibrationWidth']
            registered_scale = scale * registration
            for i, panel, model in zip((1, 3), tween_panels, entry['tweenPoses']):
                if model is None:
                    poses[i] = tween(body[i // 2], body[i // 2 + 1], tween_times[i // 2])
                    continue
                canvas, origin = anchor_body(panel, registered_scale, *model['rootX'], ground)
                poses[i] = canvas
                drawn_metrics[i] = {
                    'hands': {key: point(xy, registered_scale, origin) for key, xy in model['hands'].items()},
                    'eyes': [point(xy, registered_scale, origin) for xy in model['eyes']],
                    'head': registered_scale * model['headWidth'],
                    'props': {key: (point(xy, registered_scale, origin), rotation)
                              for key, (*xy, rotation) in model['props'].items()},
                }
        else:
            poses[1] = tween(body[0], body[1], tween_times[0])
            poses[3] = tween(body[1], body[2], tween_times[1])
    layers = {prop: cut_prop(seed, definition) for prop, definition in props[name].items()}
    seed_body = np.array(seed)
    for layer in layers.values():
        seed_body[np.asarray(layer.getchannel('A')) >= 128] = 0
    seed_body_height = measure(Image.fromarray(seed_body))['compositeHeight']
    for prop, layer in layers.items():
        layer.save(root / 'props' / f'{name}-{prop}.png', optimize=True)
    path = (key_output if key_output is not None else root / 'cells') / f'{name}-victory'
    path.mkdir(parents=True, exist_ok=True)

    seed_hands = {key: point(xy, 1, SEED_XY) for key, xy in entry['seedHands'].items()}
    seed_eyes = [point(xy, 1, SEED_XY) for xy in entry['seedEyes']]
    seed_props = {prop: point(definition['anchor'], 1, SEED_XY) for prop, definition in props[name].items()}
    frames = [seed_frame]
    details = [{
        'path': f'cells/{name}-victory/000.png',
        'headWidth': entry['seedHeadWidth'],
        'figureHeight': seed_body_height,
        'headDeltaPercent': 0,
        'motion': pose_motion(seed_hands, seed_eyes, seed_hands, seed_eyes, seed_props,
                              {name: (xy, 0) for name, xy in seed_props.items()}),
        'props': {prop: {'anchor': [p + o for p, o in zip(definition['anchor'], SEED_XY)],
                         'angleDegrees': 0, 'spanPx': round(math.dist(*definition['span']), 2), 'scale': 1, 'deltaPercent': 0}
                  for prop, definition in props[name].items()},
        **measure(seed_frame)
    }]
    indices = [0]
    for i, sprite in sorted(poses.items()):
        indices.append(i + 1)
        start = i // 2
        end = (i + 1) // 2
        progress = tween_times[start] if i % 2 else 0
        position = {prop: (mix(transforms[start][prop][0], transforms[end][prop][0], progress),
                           float(mix(transforms[start][prop][1], transforms[end][prop][1], progress)))
                    for prop in layers}
        if i in drawn_metrics:
            position = drawn_metrics[i]['props']
        # The bow is unchanged across Mira's frames, including its seed angle and canvas position.
        if name == 'mira':
            position['bow'] = (seed_props['bow'], 0)
        sprite = lock_soles(sprite, ground, entry['poses'][start]['rootX'][1], i == 4)
        frame_hands = mix_points(hands[start], hands[end], progress)
        frame_eyes = [mix(left, right, progress) for left, right in zip(eyes[start], eyes[end])]
        head = scale * float(mix(entry['poses'][start]['headWidth'], entry['poses'][end]['headWidth'], progress))
        basis = 'key landmarks' if i % 2 == 0 else 'interpolated neighboring landmarks'
        if i in drawn_metrics:
            frame_hands = drawn_metrics[i]['hands']
            frame_eyes = drawn_metrics[i]['eyes']
            head = drawn_metrics[i]['head']
            basis = 'drawn in-between landmarks'
        prop_bounds = {}
        figure_height = measure(sprite)['compositeHeight']
        for prop, layer in layers.items():
            radius = {'bow': 9, 'flask': 11, 'beads': 4, 'fan-left': 5, 'fan-right': 5}
            prop_bounds[prop] = place_prop(sprite, layer, props[name][prop]['anchor'],
                                           *position[prop], radius[prop])
        sprite = clean_spill(sprite)
        frames.append(sprite)
        details.append({
            'path': f'cells/{name}-victory/{i+1:03d}.png',
            'headWidth': round(head, 2),
            'figureHeight': figure_height,
            'motion': pose_motion(frame_hands, frame_eyes, seed_hands, seed_eyes, seed_props, position),
            'headWidthBasis': basis,
            'headDeltaPercent': round(100 * (head / entry['seedHeadWidth'] - 1), 2),
            'props': {prop: {'anchor': [round(float(c), 2) for c in xy], 'angleDegrees': angle,
                             'spanPx': round(math.dist(*props[name][prop]['span']), 2), 'scale': 1, 'deltaPercent': 0,
                             'opaqueBounds': list(prop_bounds[prop])}
                      for prop, (xy, angle) in position.items()},
            **measure(sprite)
        })
    for i, frame in zip(indices, frames):
        frame.save(path / f'{i:03d}.png', optimize=True)
    display_scale = 111 / details[0]['figureHeight']
    if key_output is None:
        preview(frames, ground, display_scale, name, root / f'{name}-victory-preview-390.png')
    comparison(seed_frame, frames[-1], root / f'{name}-victory-seed-vs-held.png')
    peak, held = details[2:4] if key_output is not None else (details[3], details[5])
    onset = details[1]['motion']['handDistancePx']
    ratios = {key: round(onset[key] / peak['motion']['handDistancePx'][key], 4)
              if peak['motion']['handDistancePx'][key] > 0 else None for key in onset}
    tracked_props = entry['movingProps']
    held_hands = held['motion']['handDistancePx']
    held_props = {key: held['motion']['propGripDistancePx'][key] for key in tracked_props}
    result = {
        'status': entry['status'], 'review': entry['review'], 'canvas': [768, 768],
        'seedOffset': list(SEED_XY), 'seed': entry['seed'], 'seedSha256': seed_hash,
        'groundRow': ground, 'scale': scale, 'runtime': 'Play once and hold frame 6',
        'selectedRaw': entry['plate'],
        'selectedTweenRaw': entry.get('tweenPlate'),
        'visibleChange': {
            'thresholdPx': round(seed_body_height * .15, 2),
            'heldHandDistancePx': held_hands,
            'heldPropGripDistancePx': held_props,
            'headTiltDegrees': held['motion']['headTiltDegrees'],
        },
        'noPopRatio': max((r for r in ratios.values() if r is not None), default=None),
        'noPopRatioByHand': ratios,
        'frames': details,
    }
    return result, held_comparison(name, seed_frame, frames[-1], ground, display_scale)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', default=ROOT, type=Path)
    parser.add_argument('--repo', default=Path.cwd(), type=Path)
    parser.add_argument('--annotate', nargs=2, metavar=('CHARACTER', 'RAW'))
    parser.add_argument('--keys-only', action='store_true')
    parser.add_argument('--key-output', type=Path, help='Directory for the intermediate key review.')
    parser.add_argument('--character', choices=CHARACTERS, action='append')
    args = parser.parse_args()
    props = load_json(ROOT / 'tools' / 'props.json')
    if args.annotate:
        annotate(args.annotate[0], Path(args.annotate[1]))
        return
    key_output = (args.key_output or args.root / 'key-checks') if args.keys_only else None
    config = load_json(ROOT / 'tools' / 'poses.json')
    seeds = {name: args.repo / item['seed'] for name, item in config.items()}
    (args.root / 'props').mkdir(parents=True, exist_ok=True)
    result, held = {}, Image.new('RGB', (390, 4 * 167 + 20), BACKGROUNDS[0])
    ImageDraw.Draw(held).text((8, 4), 'R8 · seed/held at 111 px seed height', fill='white')
    for i, name in enumerate(args.character or CHARACTERS):
        result[name], tile = rerender(args.root, name, props, config, seeds, key_output)
        held.paste(tile, (0, 20 + i * 167))
    if not args.character:
        if not args.keys_only:
            held.save(args.root / 'held-4-vs-seed-390.png')
        write_json(key_output / 'metrics.json' if key_output is not None else args.root / 'strips.json', result)


if __name__ == '__main__':
    main()
