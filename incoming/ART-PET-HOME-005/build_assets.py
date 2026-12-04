#!/usr/bin/env python3
"""Build and verify the five rest tent backdrops and their review images."""

import argparse
import hashlib
import io
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent
REFERENCE = ROOT.parent / "ART-PET-HOME-001"
WIDTH, HEIGHT = 780, 1688
FLOOR_Y = HEIGHT // 2
PREVIEW = (WIDTH // 2, HEIGHT // 2)
FLOOR_BOUNDS = (
    round(WIDTH * 0.07), FLOOR_Y, round(WIDTH * 0.93), round(HEIGHT * 0.79)
)
GRID = (12, 6)
RESAMPLE = Image.Resampling.LANCZOS

THEMES = (
    # id, Thai name, material, RGB palette, floor seed
    ("tent", "กระโจมค่าย", "tent", (145, 105, 78), 503),
    ("crystal", "ถ้ำผลึก", "stone", (109, 101, 135), 509),
    ("treehouse", "บ้านต้นไม้", "wood", (159, 114, 73), 521),
    ("moonlake", "ศาลาทะเลสาบจันทร์", "wood", (137, 150, 169), 523),
    ("starlight", "หอดูดาว", "wood", (105, 91, 117), 541),
)

# Center/bottom percentage anchors and artwork sizes from ART-PET-HOME-001.
PROPS = (
    ("rug_a", 53, 75, 172, 68),
    ("rug_b", 23, 61, 98, 30),
    ("nest_empty", 21.5, 56, 113, 57),
    ("table_fruit", 56, 54, 78, 43),
    ("bench", 82.5, 59, 82, 60),
)


def floor_plate(material, palette, seed):
    """Paint quiet material grain and staggered joints with slight depth cueing."""
    rng = np.random.default_rng(seed)
    height = HEIGHT - FLOOR_Y
    y, x = np.ogrid[:height, :WIDTH]
    depth = y / (height - 1)
    light = 3.6 * (1 - 2 * depth) + 3.4 * np.sin(np.pi * x / (WIDTH - 1))
    grain = rng.normal(0, 0.52, (height, WIDTH))
    if material == "stone":
        grain += 1.25 * np.sin(x / 39 + np.sin(y / 42) * 1.6)
        grain += 1.1 * np.sin(y / 23 + np.sin(x / 51))
    else:
        grain += 0.95 * rng.normal(0, 1, (height, 1))
        grain += 1.55 * np.sin(y * 0.55 + x * 0.014 + np.sin(x / 119))
        grain += 0.90 * np.sin(y * 1.11 - x * 0.033)

    start = 0
    while start < height:
        depth = start / height
        course_height = round((66 + 37 * depth) if material == "stone" else (25 + 30 * depth))
        end = min(height, start + course_height + int(rng.integers(-4, 5)))
        piece_width = (160 + 80 * depth) if material == "stone" else (235 + 115 * depth)
        joint = -int(rng.integers(0, round(piece_width)))
        while joint < WIDTH:
            next_joint = joint + round(piece_width * rng.uniform(0.74, 1.25))
            left, right = max(joint, 0), min(next_joint, WIDTH)
            if right > left:
                grain[start:end, left:right] += rng.uniform(-2.2, 2.2)
            if 0 <= joint < WIDTH:
                grain[start:end, joint:joint + 1] -= 4.0
                grain[start:end, joint + 1:joint + 2] += 1.2
            joint = next_joint
        if start:
            grain[start:start + 1] -= 6.7
            grain[start + 1:start + 2] += 1.7
        start = end

    colors = np.asarray(palette) + (light + grain)[..., None]
    if material == "tent":
        # Leave a sliver of packed earth past the board ends at the screen edges.
        edge = np.minimum(x, WIDTH - 1 - x)
        board_end = 12 + 20 * y / (height - 1)
        earth = np.asarray((126, 93, 72)) + (light + grain * 0.7)[..., None]
        colors = np.where((edge < board_end)[..., None], earth, colors)
    return Image.fromarray(np.clip(np.rint(colors), 0, 255).astype(np.uint8))


def build_room(theme):
    theme_id, _, material, palette, seed = theme
    with Image.open(ROOT / "raw" / f"{theme_id}.png") as source:
        wall = source.convert("RGB").resize((WIDTH, FLOOR_Y), RESAMPLE)
    room = Image.new("RGB", (WIDTH, HEIGHT))
    room.paste(wall, (0, 0))
    room.paste(floor_plate(material, palette, seed), (0, FLOOR_Y))
    return room


def render_props(reference):
    sprites = []
    for name, anchor_x, anchor_y, width, height in PROPS:
        with Image.open(reference / f"{name}.png") as source:
            sprite = source.convert("RGBA").resize((width, height), RESAMPLE)
        left = round(PREVIEW[0] * anchor_x / 100 - width / 2)
        top = round(PREVIEW[1] * anchor_y / 100 - height)
        sprites.append((sprite, (left, top)))
    return sprites


def floor_grid(room):
    crop = room.crop(FLOOR_BOUNDS)
    overlay = Image.new("RGBA", crop.size)
    pen = ImageDraw.Draw(overlay)
    for line in range(GRID[0] + 1):
        x = round(line * (crop.width - 1) / GRID[0])
        pen.line((x, 0, x, crop.height - 1), fill=(222, 243, 253, 135), width=2)
    for line in range(GRID[1] + 1):
        y = round(line * (crop.height - 1) / GRID[1])
        pen.line((0, y, crop.width - 1, y), fill=(222, 243, 253, 135), width=2)
    crop.paste(overlay, (0, 0), overlay)
    return crop


def sheet(images, columns, gutter=8):
    width, height = images[0].size
    rows = (len(images) + columns - 1) // columns
    output = Image.new(
        "RGB", (columns * (width + gutter) + gutter, rows * (height + gutter) + gutter),
        (31, 29, 44),
    )
    for index, image in enumerate(images):
        col, row = index % columns, index // columns
        output.paste(image, (gutter + col * (width + gutter), gutter + row * (height + gutter)))
    return output


def sha256(data):
    return hashlib.sha256(data).hexdigest()


def write_json(path, payload):
    path.write_text(json.dumps(payload, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def measurements(room):
    pixels = np.asarray(room.crop(FLOOR_BOUNDS), dtype=np.float32)
    luminance = pixels @ np.asarray([0.2126, 0.7152, 0.0722])
    low, median, high = np.percentile(luminance, (5, 50, 95))
    return {
        "median_luminance_0_to_255": round(float(median), 2),
        "p95_minus_p5_luminance_0_to_255": round(float(high - low), 2),
    }


def build(reference):
    destination = ROOT / "preview-390"
    destination.mkdir(exist_ok=True)
    with Image.open(reference / "room_bg.png") as room_bg:
        comparison = [room_bg.convert("RGB").resize(PREVIEW, RESAMPLE)]
    sprites = render_props(reference)
    manifest, floors, floor_stats = [], [], {}
    for theme in THEMES:
        theme_id, name, *_ = theme
        filename = f"room_{theme_id}.png"
        path = ROOT / filename
        room = build_room(theme)
        room.save(path, optimize=True)
        manifest.append({
            "id": theme_id, "name": name, "file": filename,
            "size": [WIDTH, HEIGHT], "sha256": sha256(path.read_bytes()),
        })
        floor_stats[theme_id] = measurements(room)
        floors.append(floor_grid(room))
        preview = room.resize(PREVIEW, RESAMPLE)
        preview.save(destination / f"{theme_id}-room.png", optimize=True)
        comparison.append(preview)
        furnished = preview.copy()
        for sprite, position in sprites:
            furnished.paste(sprite, position, sprite)
        furnished.save(destination / f"{theme_id}-props.png", optimize=True)
    sheet(comparison, 3).save(destination / "contact-sheet.png", optimize=True)
    sheet(floors, 2).save(ROOT / "floor-check.png", optimize=True)
    write_json(ROOT / "manifest.json", {"backdrops": manifest})
    files = package_files(ROOT)
    write_json(ROOT / "validation.json", {
        "algorithm": "SHA-256",
        "plate_size": [WIDTH, HEIGHT],
        "plate_mode": "RGB",
        "floor_start_y": FLOOR_Y,
        "playable_crop_exclusive": list(FLOOR_BOUNDS),
        "grid_columns_rows": list(GRID),
        "playable_floor": floor_stats,
        "files": {name: sha256((ROOT / name).read_bytes()) for name in sorted(files)},
    })


def package_files(root):
    return {
        path.relative_to(root).as_posix() for path in root.rglob("*")
        if path.is_file() and path != root / "validation.json"
    }


def require(condition, message):
    if not condition:
        raise ValueError(message)


def verify(root):
    validation = json.loads((root / "validation.json").read_text(encoding="utf-8"))
    expected = validation["files"]
    actual = package_files(root)
    require(set(expected) == actual, f"Unexpected or missing paths: {actual ^ set(expected)}")
    manifest = json.loads((root / "manifest.json").read_text(encoding="utf-8"))["backdrops"]
    require([entry["id"] for entry in manifest] == [theme[0] for theme in THEMES], "Manifest IDs")
    plates = {}
    for entry, theme in zip(manifest, THEMES):
        theme_id, name, *_ = theme
        filename = f"room_{theme_id}.png"
        require(entry["name"] == name and entry["file"] == filename, f"Manifest names: {theme_id}")
        require(entry["size"] == [WIDTH, HEIGHT], f"Manifest dimensions: {filename}")
        require(entry["sha256"] == expected[filename], f"Manifest digest: {filename}")
        plates[filename] = theme

    checks = {"floor-check.png": (1364, 1502), "preview-390/contact-sheet.png": (1202, 1712)}
    for theme_id, *_ in THEMES:
        for suffix in ("room", "props"):
            checks[f"preview-390/{theme_id}-{suffix}.png"] = PREVIEW

    pngs = 0
    for filename, digest in sorted(expected.items()):
        data = (root / filename).read_bytes()
        require(sha256(data) == digest, f"SHA-256 mismatch: {filename}")
        if not filename.endswith(".png"):
            continue
        with Image.open(io.BytesIO(data), formats=("PNG",)) as probe:
            probe.verify()
        with Image.open(io.BytesIO(data), formats=("PNG",)) as decoded:
            decoded.load()
            if filename in checks:
                require(decoded.size == checks[filename] and decoded.mode == "RGB", filename)
            if filename in plates:
                theme_id, _, material, palette, seed = plates[filename]
                require(decoded.size == (WIDTH, HEIGHT) and decoded.mode == "RGB", filename)
                floor = decoded.crop((0, FLOOR_Y, WIDTH, HEIGHT))
                require(floor.tobytes() == floor_plate(material, palette, seed).tobytes(),
                        f"Floor pixels or join differ: {filename}")
                stats = measurements(decoded)
                require(stats == validation["playable_floor"][theme_id], f"Floor stats: {filename}")
                require(75 <= stats["median_luminance_0_to_255"] <= 170, f"Floor tone: {filename}")
                require(stats["p95_minus_p5_luminance_0_to_255"] <= 16, f"Floor contrast: {filename}")
        pngs += 1
    require(set(checks) | set(plates) <= actual, "Missing visual deliverables")
    print(f"Verified {len(expected)} SHA-256 hashes and fully decoded {pngs} PNGs in {root}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true", help="Verify an existing package")
    parser.add_argument("--package", type=Path, default=ROOT, help="Package to verify")
    parser.add_argument("--reference", type=Path, default=REFERENCE, help="Source art for rebuilding")
    args = parser.parse_args()
    if not args.verify:
        build(args.reference)
    verify(args.package)
