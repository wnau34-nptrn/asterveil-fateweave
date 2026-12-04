#!/usr/bin/env python3
"""Assemble generated walls, compose review PNGs, or verify a fetched package."""

import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent
REFERENCE = ROOT.parent / "ART-PET-HOME-001"
WIDTH, HEIGHT = 780, 1688
WALL_HEIGHT = 844
PLAYABLE = (
    round(WIDTH * .07),
    WALL_HEIGHT,
    round(WIDTH * .93),
    round(HEIGHT * .79),
)
PREVIEW = (390, 844)
LANCZOS = Image.Resampling.LANCZOS
ROOMS = {
    "dusk": ("ยามพลบค่ำ", (119, 85, 83), .70),
    "mint": ("สวนมิ้นต์", (166, 141, 110), .71),
    "rose": ("ชมพูกลีบกุหลาบ", (160, 121, 116), .70),
}
# Back-to-front. Anchor percentages and render size at 390 px from ART-PET-HOME-001.
PROPS = (
    ("rug_a.png", 53, 75, 172, 68),
    ("rug_b.png", 23, 61, 98, 30),
    ("nest_empty.png", 21.5, 56, 113, 57),
    ("table_fruit.png", 56, 54, 78, 43),
    ("bench.png", 82.5, 59, 82, 60),
)


def png(path):
    with Image.open(path) as image:
        if image.format != "PNG":
            raise ValueError(f"{path}: expected PNG")
        image.verify()
    with Image.open(path) as image:
        image.load()
        return image.copy()


def digest(path):
    with path.open("rb") as file:
        return hashlib.file_digest(file, "sha256").hexdigest()


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def relight_floor(reference, color, contrast):
    """Retain the location of every grain line, plank edge and staggered joint."""
    luma = np.asarray(reference.crop((0, WALL_HEIGHT, WIDTH, HEIGHT)).convert("L"), dtype=float)
    playable_luma = luma[: PLAYABLE[3] - WALL_HEIGHT, PLAYABLE[0] : PLAYABLE[2]]
    texture = (luma - np.median(playable_luma)) * contrast
    rgb = np.asarray(color) + texture[..., None]
    return Image.fromarray(np.rint(rgb).clip(0, 255).astype(np.uint8))


def patch_rose_spines(wall, edit):
    # The edit fills the bookcase opening; keep the wall's original frame.
    left, top, right, bottom = 989, 739, 1160, 1006
    size = (right - left, bottom - top)
    inserts = edit.convert("RGB").resize(size, LANCZOS)
    mask = Image.new("L", size, 255)
    ImageDraw.Draw(mask).rectangle((0, 0, size[0] - 1, size[1] - 1), outline=128)
    wall.paste(inserts, (left, top), mask)
    return wall


def assemble(wall, reference, color, contrast):
    plate = Image.new("RGB", (WIDTH, HEIGHT))
    plate.paste(wall.convert("RGB").resize((WIDTH, WALL_HEIGHT), LANCZOS))
    plate.paste(relight_floor(reference, color, contrast), (0, WALL_HEIGHT))
    return plate


def compose(plate, sprites):
    frame = plate.convert("RGBA")
    for name, x, y, width, height in PROPS:
        sprite = sprites[name].resize((2 * width, 2 * height), LANCZOS)
        left = round(x * WIDTH / 100 - width)
        top = round(y * HEIGHT / 100 - sprite.height)
        frame.alpha_composite(sprite, (left, top))
    return frame.convert("RGB").resize(PREVIEW, LANCZOS)


def strip(cards, gutter=12, header=38):
    width, height = cards[0][1].size
    sheet = Image.new(
        "RGB",
        (len(cards) * (width + gutter) + gutter, height + header + gutter),
        "#201e2a",
    )
    draw = ImageDraw.Draw(sheet)
    font = ImageFont.load_default(size=16)
    for column, (label, card) in enumerate(cards):
        x = gutter + column * (width + gutter)
        draw.text((x + width // 2, header // 2), label, font=font, fill="#f4edf8", anchor="mm")
        sheet.paste(card, (x, header))
    return sheet


def grid_crop(plate):
    floor = plate.crop(PLAYABLE)
    width, height = floor.size
    grid = Image.new("RGBA", floor.size)
    draw = ImageDraw.Draw(grid)
    ink = (247, 240, 224, 110)
    for column in range(1, 12):
        x = round(column * width / 12)
        draw.line((x, 0, x, height - 1), fill=ink)
    for row in range(1, 6):
        y = round(row * height / 6)
        draw.line((0, y, width - 1, y), fill=ink)
    draw.rectangle((0, 0, width - 1, height - 1), outline=ink)
    return Image.alpha_composite(floor.convert("RGBA"), grid).convert("RGB")


def make_previews(package, plates, reference, sprites):
    previews = package / "preview-390"
    previews.mkdir(exist_ok=True)
    contact = [("Original", reference.resize(PREVIEW, LANCZOS))]
    floors = []
    for room, plate in plates.items():
        bare = plate.resize(PREVIEW, LANCZOS)
        bare.save(previews / f"{room}-alone.png")
        compose(plate, sprites).save(previews / f"{room}-furnished.png")
        contact.append((room.title(), bare))
        floors.append((room.title(), grid_crop(plate)))
    strip(contact).save(previews / "contact-sheet.png")
    strip(floors).save(package / "floor-check.png")


def floor_stats(plate):
    luma = np.asarray(plate.crop(PLAYABLE).convert("L"), dtype=float)
    return {
        "median_luma": float(np.median(luma)),
        "luma_5th_to_95th_percentiles": np.percentile(luma, [5, 95]).tolist(),
        "vertical_neighbor_delta_p95": float(np.percentile(np.abs(np.diff(luma, axis=0)), 95)),
    }


def package_files(package):
    return {
        p.relative_to(package).as_posix(): p
        for p in sorted(package.rglob("*"))
        if p.is_file() and p != package / "validation.json"
    }


def build(package, reference_dir, source):
    reference = png(reference_dir / "room_bg.png")
    sprites = {name: png(reference_dir / name) for name, *_ in PROPS}
    plates = {}
    entries = []
    for room, (name, color, contrast) in ROOMS.items():
        wall = png(source / f"generated-{room}.png")
        if room == "rose":
            wall = patch_rose_spines(wall, png(source / "rose-spines-edit.png"))
        plate = assemble(wall, reference, color, contrast)
        plates[room] = plate
        file = f"room_{room}.png"
        path = package / file
        plate.save(path, optimize=True)
        entries.append({
            "id": room, "name": name, "file": file,
            "size": [WIDTH, HEIGHT], "bytes": path.stat().st_size, "sha256": digest(path),
        })
    make_previews(package, plates, reference, sprites)
    write_json(package / "manifest.json", {"backdrops": entries})
    files = {}
    for relative, path in package_files(package).items():
        entry = {"sha256": digest(path), "bytes": path.stat().st_size}
        if path.suffix == ".png":
            image = png(path)
            entry.update(mode=image.mode, size=list(image.size))
        files[relative] = entry
    write_json(package / "validation.json", {
        "sha256_excludes": ["validation.json"],
        "floor_bounds_xyxy_exclusive": list(PLAYABLE),
        "grid_cols_rows": [12, 6],
        "playable_floor": {room: floor_stats(plate) for room, plate in plates.items()},
        "files": files,
    })
    verify(package)


def verify(package):
    data = json.loads((package / "validation.json").read_text())
    manifest = json.loads((package / "manifest.json").read_text())
    files = package_files(package)
    if files.keys() != data["files"].keys():
        raise ValueError(f"Unexpected or missing files: {files.keys() ^ data['files'].keys()}")
    png_count = 0
    for relative, path in files.items():
        expected = data["files"][relative]
        if digest(path) != expected["sha256"] or path.stat().st_size != expected["bytes"]:
            raise ValueError(f"{relative}: digest or byte count mismatch")
        if path.suffix == ".png":
            image = png(path)
            if image.mode != expected["mode"] or list(image.size) != expected["size"]:
                raise ValueError(f"{relative}: image metadata mismatch")
            png_count += 1
    if {entry["id"] for entry in manifest["backdrops"]} != ROOMS.keys():
        raise ValueError("Manifest backdrop IDs do not match the brief")
    for entry in manifest["backdrops"]:
        room = entry["id"]
        if entry["file"] != f"room_{room}.png":
            raise ValueError(f"{room}: unexpected filename")
        expected = data["files"][entry["file"]]
        if (
            entry["size"] != [WIDTH, HEIGHT] or expected["size"] != [WIDTH, HEIGHT]
            or expected["mode"] != "RGB" or entry["sha256"] != expected["sha256"]
            or entry["bytes"] != expected["bytes"]
        ):
            raise ValueError(f"{room}: plate metadata or digest mismatch")
        for variant in ("alone", "furnished"):
            preview = data["files"][f"preview-390/{room}-{variant}.png"]
            if preview["size"] != list(PREVIEW) or preview["mode"] != "RGB":
                raise ValueError(f"{room}: invalid {variant} preview")
    print(f"Verified SHA-256 and byte counts for {len(files)} files, fully decoded {png_count} PNGs.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--package", type=Path, default=ROOT)
    parser.add_argument("--reference", type=Path, default=REFERENCE)
    parser.add_argument("--source", type=Path, help="Override the archived ImageGen source directory")
    parser.add_argument("--verify", action="store_true")
    args = parser.parse_args()
    if args.verify:
        verify(args.package)
    else:
        build(args.package, args.reference, args.source or args.package / "source")


if __name__ == "__main__":
    main()
