"""Build preview composites and manifests with Pillow. Run with --verify after fetch."""
import argparse
import hashlib
import json
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

PACKAGE = Path(__file__).resolve().parent
REPO = PACKAGE.parent.parent
PREVIEW = PACKAGE / "preview-390"
SIZE = (390, 844)
ANCHOR = (1608, 405)
GATES = {"R1": ("tower_gate.png", (180, 360)), "R2": ("R2/tower_gate.png", (234, 328))}
ICONS = ("floor_normal", "floor_elite", "floor_boss", "floor_rest", "stamp_cleared", "floor_locked")
RESAMPLE = Image.Resampling.LANCZOS


def write_json(name, data):
    (PACKAGE / name).write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


def read_json(name):
    return json.loads((PACKAGE / name).read_text())


def load_image(path, mode):
    with Image.open(path) as source:
        return source.convert(mode)


def draw_icons():
    for name in ICONS:
        image = Image.new("RGBA", (512, 512))
        draw = ImageDraw.Draw(image)

        def poly(points, fill, edge=None, width=2):
            xy = [(x * 4, y * 4) for x, y in points]
            draw.polygon(xy, fill)
            if edge:
                draw.line([*xy, xy[0]], fill=edge, width=width * 4, joint="curve")

        def ellipse(box, fill, edge=None, width=2):
            draw.ellipse(tuple(x * 4 for x in box), fill, edge, width * 4)

        locked = name == "floor_locked"
        ink = "#182132" if locked else "#212439"
        rim = "#919bad" if locked else "#e7bb70"
        dark = "#353c50" if locked else "#604052"
        colors = ("#266579", "#6b407e", "#873b4c", "#295867", "#286550", "#4a5268")
        plate = [(64, 8), (104, 29), (115, 61), (109, 94), (64, 120),
                 (19, 94), (13, 61), (24, 29)]
        poly(plate, dark, ink, 5)
        poly([(64, 14), (99, 33), (108, 61), (102, 89), (64, 112),
              (26, 89), (20, 61), (29, 33)], colors[ICONS.index(name)], rim, 3)
        poly([(64, 18), (96, 36), (103, 60), (64, 91), (25, 60), (32, 36)],
             ("#35798a", "#7c5390", "#954956", "#376d78", "#387e64", "#5b6375")[ICONS.index(name)])
        cream, gold, shade = "#fff0bf", "#d6a25d", "#9b613e"
        if name == "floor_normal":
            poly([(34, 87), (38, 77), (42, 77), (42, 41), (53, 41), (53, 32), (75, 32),
                  (75, 41), (86, 41), (86, 77), (90, 77), (94, 87)], gold, ink, 4)
            poly([(44, 43), (56, 43), (56, 35), (72, 35), (72, 46), (82, 46),
                  (82, 56), (44, 56)], cream)
            poly([(54, 83), (54, 68), (64, 59), (74, 68), (74, 83)], ink)
        elif name == "floor_elite":
            poly([(64, 27), (89, 61), (64, 97), (39, 61)], gold, ink, 4)
            poly([(64, 34), (82, 61), (64, 61), (46, 61)], cream)
            poly([(64, 43), (76, 61), (64, 80), (52, 61)], "#f9b7f1", "#5d3b75", 3)
            for x in (32, 96):
                poly([(x, 51), (x + 6, 61), (x, 71), (x - 6, 61)], cream)
        elif name == "floor_boss":
            poly([(31, 46), (49, 58), (64, 32), (79, 58), (97, 46),
                  (88, 88), (40, 88)], gold, ink, 4)
            poly([(36, 53), (50, 63), (64, 40), (78, 63), (92, 53),
                  (87, 70), (41, 70)], cream)
            poly([(64, 60), (74, 72), (64, 83), (54, 72)], "#ffa59e", shade, 2)
        elif name == "floor_rest":
            poly([(30, 84), (64, 37), (98, 84)], gold, ink, 4)
            poly([(34, 82), (64, 41), (56, 82)], cream)
            poly([(56, 84), (69, 60), (80, 84)], "#184556", ink)
            ellipse((81, 33, 92, 44), cream)
        elif name == "stamp_cleared":
            ellipse((35, 33, 93, 91), "#174c43", cream, 3)
            poly([(43, 62), (50, 55), (61, 67), (79, 47), (87, 54),
                  (61, 83)], "#bbffd4", ink, 3)
        else:
            draw.rounded_rectangle((186, 129, 326, 284), radius=55, outline=ink, width=39)
            draw.rounded_rectangle((186, 129, 326, 284), radius=55, outline="#d8dbe2", width=22)
            poly([(39, 56), (89, 56), (89, 89), (39, 89)], "#aeb7c9", ink, 4)
            poly([(42, 59), (86, 59), (86, 66), (42, 66)], "#d8dbe2")
            ellipse((59, 67, 69, 77), ink)
        # Downsample for clean alpha at both the source and the CSS display size.
        image.resize((128, 128), RESAMPLE).save(PACKAGE / f"{name}.png")


def draw_sign():
    image = Image.new("RGBA", (540, 180))
    d = ImageDraw.Draw(image)
    edge = [(12, 45), (36, 18), (505, 18), (528, 43), (525, 140), (503, 159),
            (35, 159), (12, 136)]
    d.polygon(edge, "#382536")
    d.line([*edge, edge[0]], "#201c2d", 8, joint="curve")
    d.rounded_rectangle((22, 27, 518, 145), 18, fill="#76503b", outline="#edbd75", width=4)
    for y in range(34, 140):
        shift = round((y - 34) / 106 * 12)
        d.line((35, y, 505, y), (84 - shift, 51 - shift, 45 - shift // 2), 1)
    for y in (52, 96, 130):
        d.line((49, y, 489, y - 3), "#59382e", 2)
    for x in (33, 506):
        for y in (48, 126):
            d.ellipse((x - 4, y - 4, x + 4, y + 4), "#dfad67", "#2c222c", 2)
    image.save(PACKAGE / "tower_sign.png")


def export_paintings(raw):
    for variant, (name, footprint) in GATES.items():
        image = load_image(raw / f"{variant}.png", "RGBA")
        alpha = image.getchannel("A").point(lambda p: 0 if p < 10 else 255 if p >= 252 else p)
        image.putalpha(alpha)
        box = alpha.getbbox()
        assert box and alpha.getextrema() == (0, 255), variant
        w, h = (n * 3 for n in footprint)
        art = image.crop(box).resize((w - 16, h - 16), RESAMPLE)
        target = Image.new("RGBA", (w, h))
        target.paste(art, (8, 8))
        path = PACKAGE / name
        path.parent.mkdir(exist_ok=True)
        target.save(path)
    for name in ("bg_tower", "bg_tower_top"):
        image = load_image(raw / f"{name}.png", "RGB").resize((1536, 1024), RESAMPLE)
        if name == "bg_tower_top":
            # Soften the cracks while preserving the blue floor and the rim above it.
            y_start = 490
            floor = image.crop((0, y_start, 1536, 1024))
            blur = floor.filter(ImageFilter.GaussianBlur(4))
            mask = Image.new("L", (1, floor.height))
            mask.putdata([round(155 * min(1, row / 34)) for row in range(floor.height)])
            image.paste(blur, (0, y_start), mask.resize(floor.size))
        image.save(PACKAGE / f"{name}.webp", quality=92, method=6)


def view_crop(image, origin, scale):
    x, y = origin
    w, h = SIZE
    return image.transform(SIZE, Image.Transform.EXTENT,
                           (-x / scale, -y / scale, (w - x) / scale, (h - y) / scale),
                           Image.Resampling.BICUBIC)


def camp_previews(font_path):
    camp = load_image(REPO / "public/assets/lobby/lobby_bg.webp", "RGB")
    tent = load_image(REPO / "public/assets/lobby/tent_door.webp", "RGBA")
    sign = load_image(PACKAGE / "tower_sign.png", "RGBA").resize((150, 50), RESAMPLE)
    font = ImageFont.truetype(str(font_path), 13)
    floor_font = ImageFont.truetype(str(font_path), 12)
    w, h = SIZE
    world_w = w * 3
    scale = max(world_w / camp.width, h / camp.height)
    offset_x = (world_w - camp.width * scale) / 2
    offset_y = (h - camp.height * scale) * .72
    pans = ((world_w - w) / 2, round(offset_x + ANCHOR[0] * scale - w / 2))
    assert 0 <= pans[1] <= world_w - w
    for variant, (name, (gw, gh)) in GATES.items():
        gate_size = (round(gw * scale), round(gh * scale))
        assert min(gate_size) >= 64
        gate = load_image(PACKAGE / name, "RGBA").resize(gate_size, RESAMPLE)
        door = tent.resize((round(130 * scale), round(176 * scale)), RESAMPLE)
        contact_sheet = Image.new("RGB", (w, h * 2))
        for i, pan in enumerate(pans):
            ox = offset_x - pan
            frame = view_crop(camp, (ox, offset_y), scale)
            dx, dy = round(ox + 1074 * scale), round(offset_y + 612 * scale)
            frame.paste(door, (dx - door.width // 2, dy - door.height), door)
            gx, gy = round(ox + ANCHOR[0] * scale), round(offset_y + ANCHOR[1] * scale)
            frame.paste(gate, (gx - gate.width // 2, gy - gate.height), gate)
            sy = gy + 6
            frame.paste(sign, (gx - 75, sy), sign)
            draw = ImageDraw.Draw(frame)
            draw.text((gx, sy + 15), "หอคอยแห่งชะตา", font=font, fill="#fff2cc", anchor="mm")
            draw.text((gx, sy + 32), "ชั้น ๑", font=floor_font, fill="#fff2cc", anchor="mm")
            contact_sheet.paste(frame, (0, h * i))
        contact_sheet.save(PREVIEW / f"camp_{variant}.png")


def battle_previews():
    slots = read_json("strips.json")["preview_geometry"]
    fx, fy, fw, fh = slots["field"]
    ax, ay = fx + fw / 2, fy + fh * .27
    w, h = SIZE
    scale = max(fw / 1536, fh / 768, ax / 768, (w - ax) / 768,
                ay / (1024 * .45), (h - ay) / (1024 * .55))
    for name, key in (("bg_tower", "hall"), ("bg_tower_top", "top")):
        art = load_image(PACKAGE / f"{name}.webp", "RGB")
        frame = view_crop(art, (ax - 768 * scale, ay - 1024 * scale * .45), scale)
        shade = Image.new("RGBA", SIZE)
        d = ImageDraw.Draw(shade)
        for y in range(h):
            opacity = round(36 + 70 * max(0, (y - 620) / (h - 620)))
            d.line((0, y, w, y), fill=(9, 15, 34, opacity))
        frame = Image.alpha_composite(frame.convert("RGBA"), shade).convert("RGB")
        d = ImageDraw.Draw(frame)
        for cell in sorted(slots[key], key=lambda item: item["y"]):
            x, y, unit = cell["x"] + fx, cell["y"] + fy, cell["size"]
            enemy = cell["id"] in (4, 5, 6, 7, 10, 11)
            boss = enemy and key == "top" and cell["id"] == 10
            edge, light = ("#bd8cbb", "#eec0da") if enemy else ("#699fb6", "#aee1ea")
            ring = "#ffc59e" if enemy else "#a7f7dc"
            d.ellipse((x-unit*.30, y-8, x+unit*.30, y+7), "#182131", ring, 2)
            d.rounded_rectangle((x-unit*.23, y-unit*.64, x+unit*.23, y-4),
                                radius=10, fill="#263143", outline=edge, width=2)
            d.ellipse((x-unit*.27, y-unit*.88, x+unit*.27, y-unit*.40),
                      "#344054", light, 2)
            tip = y-unit*.96
            if enemy:
                d.polygon([(x, tip-9), (x+7, tip-2), (x, tip+5), (x-7, tip-2)],
                          "#ffdeb0" if boss else "#f4a0a9", "#262034")
            panel = cell["panel"]
            bar = min(66, panel["width"] - 8)
            bx = fx + panel["x"] + (panel["width"] - bar) / 2
            by = fy + panel["y"] + 7
            d.rounded_rectangle((bx, by, bx+bar, by+6), radius=3, fill="#131829",
                                outline="#657385")
            hp = .58 + cell["id"] % 4 * .11
            d.rounded_rectangle((bx+2, by+2, bx+2+(bar-4)*hp, by+4), radius=1,
                                fill="#ff987e" if enemy else "#92ecad")
            if not enemy:
                d.ellipse((x-4, by+8, x+4, by+16), "#88c3ff", "#233051")
        frame.save(PREVIEW / f"battle_{name.removeprefix('bg_')}.png")


def floor_preview(font_path):
    frame = Image.new("RGB", (390, 420), "#121a33")
    d = ImageDraw.Draw(frame)
    font = ImageFont.truetype(str(font_path), 16)
    rows = ("ชั้น ๑   ต่อสู้", "ชั้น ๕   อีลิท", "ชั้น ๑๐   บอส",
            "จุดพัก   หลังชั้น ๑๐", "ชั้น ๔   ผ่านแล้ว", "ชั้น ๖   ล็อก")
    for i, (icon, row) in enumerate(zip(ICONS, rows)):
        y = 18 + i * 65
        d.rounded_rectangle((14, y, 376, y+54), 10, "#121a33", "#334260")
        art = load_image(PACKAGE / f"{icon}.png", "RGBA").resize((40, 40), RESAMPLE)
        frame.paste(art, (24, y+7), art)
        d.text((80, y+27), row, font=font, fill="#fff2cc", anchor="lm")
    frame.save(PREVIEW / "floor_list.png")


def inventory():
    files = {}
    for path in sorted(PACKAGE.rglob("*")):
        if not path.is_file() or path.name == "validation.json":
            continue
        key = path.relative_to(PACKAGE).as_posix()
        entry = {"sha256": hashlib.sha256(path.read_bytes()).hexdigest(),
                 "bytes": path.stat().st_size, "size": None, "mode": None, "alpha": None}
        if path.suffix in (".png", ".webp"):
            with Image.open(path) as image:
                image.verify()
            with Image.open(path) as image:
                image.load()
                entry["size"], entry["mode"] = list(image.size), image.mode
                if "A" in image.getbands():
                    alpha = image.getchannel("A")
                    entry["alpha"] = list(alpha.getextrema())
                    assert entry["alpha"] == [0, 255], key
                    l, t, r, b = alpha.getbbox()
                    assert l and t and r < image.width and b < image.height, key
        files[key] = entry
    return files


def verify():
    files = inventory()
    expected = read_json("validation.json")["files"]
    bad = sorted(key for key in files.keys() | expected.keys() if files.get(key) != expected.get(key))
    if bad:
        raise SystemExit("Verification failed: " + ", ".join(bad))
    for key, contract in read_json("strips.json")["files"].items():
        if contract.get("size") is not None:
            assert files[key]["size"] == contract["size"], key
            assert files[key]["mode"] == contract["mode"], key
    print(f"Verified {len(files)} files and decoded {sum(bool(x['mode']) for x in files.values())} images.")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--verify", action="store_true")
    parser.add_argument("--raw-dir", type=Path, help="Optional four selected ImageGen PNGs")
    parser.add_argument("--font", type=Path,
                        default=Path("/usr/share/fonts/truetype/noto/NotoSansThai-Bold.ttf"))
    args = parser.parse_args()
    if args.verify:
        verify()
        return
    if args.raw_dir:
        export_paintings(args.raw_dir)
    PREVIEW.mkdir(exist_ok=True)
    draw_icons()
    draw_sign()
    camp_previews(args.font)
    battle_previews()
    floor_preview(args.font)
    write_json("validation.json", {"algorithm": "SHA-256",
                                  "self": "validation.json is excluded from its own hashes",
                                  "files": inventory()})
    verify()


if __name__ == "__main__":
    main()
