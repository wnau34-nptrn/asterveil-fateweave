#!/usr/bin/env python3
"""Write and verify the R7 file manifest, including full PNG decoding."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]


def manifest(root):
    files = {}
    for file in sorted(root.rglob('*')):
        rel = file.relative_to(root)
        if not file.is_file() or rel.as_posix() == 'validation.json' or '__pycache__' in rel.parts:
            continue
        data = file.read_bytes()
        files[rel.as_posix()] = {'bytes': len(data), 'sha256': hashlib.sha256(data).hexdigest()}
    return {'algorithm': 'SHA-256', 'selfExcluded': 'validation.json', 'files': files}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--root', type=Path, default=ROOT)
    parser.add_argument('--write', action='store_true')
    args = parser.parse_args()
    actual = manifest(args.root)
    path = args.root / 'validation.json'
    if args.write:
        path.write_text(json.dumps(actual, indent=2) + '\n')
    expected = json.loads(path.read_text())
    if expected != actual:
        diff = {name for name in expected['files'].keys() | actual['files'].keys()
                if expected['files'].get(name) != actual['files'].get(name)}
        raise SystemExit(f'Manifest differs: {sorted(diff)}')
    pngs = 0
    for name in actual['files']:
        if name.endswith('.png'):
            with Image.open(args.root / name) as png:
                png.load()
            pngs += 1
    print(f"Verified {len(actual['files'])} SHA-256 and sizes, fully decoded {pngs} PNGs.")


if __name__ == '__main__':
    main()
