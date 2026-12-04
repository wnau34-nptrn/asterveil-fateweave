#!/usr/bin/env python3
"""Build the artwork intake and confirm its contents with Pillow."""

import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent
DOORS = {"R1": "door_frame.png", "R2": "R2/door_frame.png"}
SIGN = "sign_plank.png"
PHONE = (390, 844)
PAINTING = (2400, 1000)
DOOR_ANCHOR = (1074, 612)
DOOR_SIZE = (390, 528)
SIGN_SIZE = (330, 96)
THAI_FONT = "/usr/share/fonts/truetype/noto/NotoSansThai-Bold.ttf"
RESAMPLE = Image.Resampling.LANCZOS


def open_image(path):
    with Image.open(path) as image:
        image.load()
        return image.copy()


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def write_json(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def remove_alpha_noise(image):
    image = image.convert("RGBA")
    alpha = image.getchannel("A")
    image.putalpha(alpha.point(lambda value: 0 if value < 18 else value))
    return image


def normalize_sign(source):
    sign = remove_alpha_noise(source)
    result = Image.new("RGBA", SIGN_SIZE)
    # Make room for the Thai label by shortening the ropes and moving their knots above y=18.
    for src_top, src_bottom, dst_top, dst_bottom in (
        (113, 284, 0, 9),
        (284, 340, 9, 17),
        (340, 604, 17, 93),
    ):
        panel = sign.crop((98, src_top, 2077, src_bottom))
        result.paste(panel.resize((SIGN_SIZE[0], dst_bottom - dst_top), RESAMPLE), (0, dst_top))
    return result


def normalize_sources(raw_dir):
    # The crop ends at the bottom stone, retaining the shadow around the foot of the steps.
    # Both crops center the middle of the threshold at x=195.
    door_crops = {"R1": (18, 18, 1062, 1382), "R2": (44, 65, 1036, 1357)}
    for variant, filename in DOORS.items():
        door = remove_alpha_noise(open_image(raw_dir / f"{variant}-refined.png"))
        door = door.crop(door_crops[variant]).resize(DOOR_SIZE, RESAMPLE)
        alpha = door.getchannel("A")
        door.putalpha(alpha.point(lambda value: 0 if value < 4 else min(255, round(value * 255 / 252))))
        target = ROOT / filename
        target.parent.mkdir(exist_ok=True)
        shadow_mask = Image.new("L", DOOR_SIZE)
        # The step meets the canvas edge. Keep the visible shadow soft at the sides.
        ImageDraw.Draw(shadow_mask).ellipse((5, 516, 384, 527), fill=123)
        shadow_mask = shadow_mask.filter(ImageFilter.GaussianBlur(3))
        shadow_mask.paste(0, (0, DOOR_SIZE[1] - 1, DOOR_SIZE[0], DOOR_SIZE[1]))
        shadow = Image.new("RGBA", DOOR_SIZE, "#402b24")
        shadow.putalpha(shadow_mask)
        shadow.alpha_composite(door)
        shadow.save(target)
    normalize_sign(open_image(raw_dir / "sign-raw.png")).save(ROOT / SIGN)


def preview(raw_art, camp_path, font_path):
    canvas_scale = 3
    w, h = PHONE
    scale = max(w / PAINTING[0], h / PAINTING[1])
    offset_x = (w - PAINTING[0] * scale) / 2
    offset_y = (h - PAINTING[1] * scale) * 0.72
    cx = offset_x + DOOR_ANCHOR[0] * scale
    bottom = offset_y + DOOR_ANCHOR[1] * scale
    door_w, door_h = (n * scale / 3 for n in DOOR_SIZE)
    left, top = cx - door_w / 2, bottom - door_h
    sign_left, sign_top = left + door_w * 0.86, top + door_h * 0.38

    canvas_size = (w * canvas_scale, h * canvas_scale)
    camp = open_image(camp_path).convert("RGBA")
    assert camp.size == PAINTING, camp.size
    inverse = 1 / (scale * canvas_scale)
    crop = camp.transform(
        canvas_size,
        Image.Transform.AFFINE,
        (inverse, 0, -offset_x / scale, 0, inverse, -offset_y / scale),
        Image.Resampling.BICUBIC,
    )

    def high_res(point):
        return tuple(round(p * canvas_scale) for p in point)

    folder = ROOT / "preview-390"
    folder.mkdir(exist_ok=True)
    sign = raw_art[SIGN].copy()
    draw = ImageDraw.Draw(sign)
    font = ImageFont.truetype(str(font_path), 36, layout_engine=ImageFont.Layout.RAQM)
    label = "ทางเข้า"
    x0, y0, x1, y1 = draw.textbbox((0, 0), label, font=font)
    label_at = (180 - (x0 + x1) / 2, 48 - (y0 + y1) / 2)
    draw.text((label_at[0], label_at[1] + 2), label, font=font, fill="#3d2115")
    draw.text(label_at, label, font=font, fill="#fff2cc")

    for variant, filename in DOORS.items():
        door = raw_art[filename]
        composite = crop.copy()
        composite.alpha_composite(door.resize(high_res((door_w, door_h)), RESAMPLE), high_res((left, top)))
        composite.alpha_composite(sign, high_res((sign_left, sign_top)))
        composite.convert("RGB").resize(PHONE, RESAMPLE).save(folder / f"{variant}-camp.png")
        thumb = door.resize((110, round(110 * DOOR_SIZE[1] / DOOR_SIZE[0])), RESAMPLE)
        for ground, color in {"dark": "#182334", "light": "#eee3d0"}.items():
            panel = Image.new("RGBA", (390, 193), color)
            panel.alpha_composite(thumb, ((panel.width - thumb.width) // 2, 22))
            panel.convert("RGB").save(folder / f"{variant}-{ground}.png")


def validate_door(door):
    assert door.mode == "RGBA" and door.size == DOOR_SIZE, (door.mode, door.size)
    w, h = door.size
    alpha = door.getchannel("A")
    corners = [alpha.getpixel((x, y)) for x, y in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1)]]
    assert corners == [0, 0, 0, 0], corners
    assert alpha.getextrema() == (0, 255), alpha.getextrema()
    opaque_bottom = sum(a >= 245 for a in alpha.crop((w // 3, h - 1, w * 2 // 3, h)).tobytes())
    assert opaque_bottom >= 80, opaque_bottom
    return {"corner_alpha": corners, "opaque_bottom_pixels_in_middle_third": opaque_bottom}


def validate_sign(sign):
    assert sign.mode == "RGBA" and sign.size == SIGN_SIZE, (sign.mode, sign.size)
    alpha = sign.getchannel("A")
    assert alpha.getextrema() == (0, 255), alpha.getextrema()
    assert alpha.crop((0, 20, 1, 88)).getextrema()[1] >= 128
    assert alpha.crop((0, 0, sign.width, 1)).getextrema()[1] >= 128
    assert alpha.crop((60, 18, 301, 79)).getextrema()[0] >= 245
    return {"arrow_reaches_left_edge": True, "ropes_reach_top_edge": True, "text_safe_area_opaque": True}


def png_record(path):
    with Image.open(path) as image:
        assert image.format == "PNG", path
        image.verify()
    image = open_image(path)
    stem = path.stem
    record = {"png_size": list(image.size), "mode": image.mode, "fully_decoded": True}
    if stem == "door_frame":
        record.update(validate_door(image))
    elif stem == "sign_plank":
        record.update(validate_sign(image))
    else:
        assert image.mode == "RGB", path
        assert image.size == (PHONE if stem.endswith("-camp") else (390, 193)), path
    return record


def inventory():
    return {
        path.relative_to(ROOT).as_posix(): {
            "size_bytes": path.stat().st_size,
            "sha256": digest(path),
            **(png_record(path) if path.suffix == ".png" else {}),
        }
        for path in sorted(ROOT.rglob("*"))
        if path.is_file() and path != ROOT / "validation.json"
    }


def metadata(art):
    files = []
    for filename, image in art.items():
        door = filename != SIGN
        item = {
            "file": filename,
            "size": list(image.size),
            "size_bytes": (ROOT / filename).stat().st_size,
            "anchor": {"kind": "bottom-center", "xy": [195, 528], "normalized": [0.5, 1]}
            if door else {"kind": "top-left", "xy": [0, 0], "normalized": [0, 0]},
            "sha256": digest(ROOT / filename),
        }
        if door:
            item["variant"] = "R1" if filename == DOORS["R1"] else "R2"
        files.append(item)
    write_json(ROOT / "manifest.json", {
        "id": "ART-PET-HOME-006",
        "recommended": "R1",
        "color_mode": "RGBA",
        "camp": {
            "painting_size": list(PAINTING),
            "door_anchor_in_painting": list(DOOR_ANCHOR),
            "door_size_in_painting": [130, 176],
            "vertical_anchor": 0.72,
            "sign_offset_relative_to_door": [0.86, 0.38],
            "sign_preview_size_css_px": [110, 32],
            "sign_text_safe_area_xy_inclusive": [60, 18, 300, 78],
        },
        "files": files,
    })
    write_json(ROOT / "validation.json", {
        "id": "ART-PET-HOME-006",
        "sha256_excludes": ["validation.json"],
        "files": inventory(),
        "visual_review": "Previewed at 390 px. Text appears only in the two camp previews. Owner selection pending.",
    })


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--camp", type=Path, help="original 2400×1000 lobby_bg.webp")
    parser.add_argument("--font", type=Path, default=THAI_FONT)
    parser.add_argument("--raw-dir", type=Path, help="optional original ImageGen PNGs")
    parser.add_argument("--verify", action="store_true", help="verify hashes and fully decode all PNGs")
    args = parser.parse_args()
    if args.verify:
        recorded = json.loads((ROOT / "validation.json").read_text(encoding="utf-8"))
        actual = inventory()
        assert actual == recorded["files"], [
            name for name in sorted(set(actual) | set(recorded["files"]))
            if actual.get(name) != recorded["files"].get(name)
        ]
        print(f'{len(actual)} files match SHA-256. {sum("fully_decoded" in row for row in actual.values())} PNGs fully decoded.')
        return
    if not args.camp:
        parser.error("--camp is required to build previews")
    if args.raw_dir:
        normalize_sources(args.raw_dir)
    art = {filename: open_image(ROOT / filename) for filename in [*DOORS.values(), SIGN]}
    preview(art, args.camp, args.font)
    metadata(art)


if __name__ == "__main__":
    main()
