#!/usr/bin/env python3
"""Check R8 frame, prop and motion gates against the shipped seeds and audit reports."""
import argparse
import hashlib
import statistics
from pathlib import Path

import numpy as np
from PIL import Image

from build import ROOT, load_json, magenta_mask, measure


def check(name, strip, root, repo):
    seed_path = repo / strip['seed']
    assert hashlib.sha256(seed_path.read_bytes()).hexdigest() == strip['seedSha256'], name
    with Image.open(seed_path) as seed:
        seed_frame = Image.new('RGBA', tuple(strip['canvas']))
        seed_frame.paste(seed, tuple(strip['seedOffset']))
    frames = strip['frames']
    assert len(frames) == 6
    deviations = []
    for i, row in enumerate(frames):
        with Image.open(root / row['path']) as frame:
            assert frame.mode == 'RGBA' and frame.size == (768, 768), (name, i)
            if i == 0:
                assert frame.tobytes() == seed_frame.tobytes(), name
            elif np.any(magenta_mask(np.asarray(frame)[:, :, :3]) & (np.asarray(frame)[:, :, 3] > 0)):
                deviations.append(f'frame {i + 1} has magenta pixels')
            sampled = measure(frame)
            for key, value in sampled.items():
                assert row[key] == value, (name, i, key)
            if sampled['ground'] != strip['groundRow'] or sampled['edgePixels']:
                deviations.append(f'frame {i + 1} violates canvas edge or ground')
            if i == 5 and not all(sampled['opaqueGroundPixelsL_R']):
                deviations.append('held frame lacks contact in one half of the canvas')
        if abs(row['headDeltaPercent']) > 4:
            deviations.append(f'frame {i + 1} head-width delta is {row["headDeltaPercent"]:+.2f}%')
        for prop, values in row['props'].items():
            if values['scale'] != 1 or abs(values['deltaPercent']) > 1:
                deviations.append(f'frame {i + 1} {prop} does not retain its seed span')
    expected_ground = {'mira': 752, 'toma': 752, 'corin': 751, 'cerise': 750}
    assert expected_ground[name] == strip['groundRow'], name
    motion = strip['visibleChange']
    if not 5 <= abs(motion['headTiltDegrees']) <= 15:
        deviations.append(f'held head angle is {motion["headTiltDegrees"]:+.2f}°')
    if strip['noPopRatio'] is None or strip['noPopRatio'] > 1 / 3:
        deviations.append(f'largest no-pop ratio is {strip["noPopRatio"]}')
    for distances in (motion['heldHandDistancePx'], motion['heldPropGripDistancePx']):
        for label, value in distances.items():
            if value < motion['thresholdPx']:
                deviations.append(f'held {label} displacement {value} px is below {motion["thresholdPx"]} px')
    audit = load_json(root / 'audits' / f'{name}-anatomy.json')['report'][f'{name}-victory']
    scales = [row['scale'] for row in audit[1:] if row['status'] in ('ok', 'drift')]
    if len(scales) != 5 or statistics.median(scales) > 1.15 or max(scales) > 1.20:
        deviations.append('anatomy audit is outside the gate or has an unmeasured frame')
    return deviations


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--repo', default=Path.cwd(), type=Path)
    parser.add_argument('--root', default=ROOT, type=Path)
    args = parser.parse_args()
    violations = []
    for name, strip in load_json(args.root / 'strips.json').items():
        deviations = check(name, strip, args.root, args.repo)
        if deviations and strip['status'] != 'candidate':
            violations.append(name)
        print(f'{name}: {strip["status"]}, numeric checks: {", ".join(deviations) or "pass"}')
    if violations:
        raise SystemExit(f'Unreported deviations: {", ".join(violations)}')


if __name__ == '__main__':
    main()
