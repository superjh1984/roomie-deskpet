#!/usr/bin/env python3
"""Build an .icns from generated kneeling sprites without source photos."""

from __future__ import annotations

import argparse
import json
import shutil
import subprocess
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter


SIZE = 1024
ICON_SIZES = {
    "icon_16x16.png": 16,
    "icon_16x16@2x.png": 32,
    "icon_32x32.png": 32,
    "icon_32x32@2x.png": 64,
    "icon_128x128.png": 128,
    "icon_128x128@2x.png": 256,
    "icon_256x256.png": 256,
    "icon_256x256@2x.png": 512,
    "icon_512x512.png": 512,
    "icon_512x512@2x.png": 1024,
}


def trimmed(path: Path) -> Image.Image:
    image = Image.open(path).convert("RGBA")
    bbox = image.getchannel("A").getbbox()
    if bbox is None:
        raise RuntimeError(f"empty sprite: {path}")
    return image.crop(bbox)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    args = parser.parse_args()
    project = args.project.expanduser().resolve()
    assets = project / "Sources" / "PhotoCrawlPet" / "Assets"
    manifest = json.loads((assets / "pet_manifest.json").read_text(encoding="utf-8"))
    people = manifest["people"][:6]
    if not people:
        raise RuntimeError("manifest contains no people")

    canvas = Image.new("RGBA", (SIZE, SIZE), (83, 54, 166, 255))
    glow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    ImageDraw.Draw(glow).ellipse((130, 120, 894, 884), fill=(235, 126, 255, 95))
    canvas.alpha_composite(glow.filter(ImageFilter.GaussianBlur(55)))

    sprites = [trimmed(assets / person["kneelFrame"]) for person in people]
    slot_width = 820 / len(sprites)
    target_height = min(680, round(slot_width * 2.8))
    centers = [102 + slot_width * (index + 0.5) for index in range(len(sprites))]

    for sprite, center in zip(sprites, centers):
        scale = min(target_height / sprite.height, slot_width * 1.35 / sprite.width)
        size = (max(1, round(sprite.width * scale)), max(1, round(sprite.height * scale)))
        sprite = sprite.resize(size, Image.Resampling.LANCZOS)
        x = round(center - sprite.width / 2)
        y = 820 - sprite.height
        shadow = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
        shadow.alpha_composite(sprite, (x + 12, y + 18))
        shadow_alpha = shadow.getchannel("A").filter(ImageFilter.GaussianBlur(14))
        black = Image.new("RGBA", canvas.size, (0, 0, 0, 90))
        black.putalpha(shadow_alpha.point(lambda value: round(value * 0.4)))
        canvas.alpha_composite(black)
        canvas.alpha_composite(sprite, (x, y))

    rounded = Image.new("L", canvas.size, 0)
    ImageDraw.Draw(rounded).rounded_rectangle((32, 32, 992, 992), radius=210, fill=255)
    canvas.putalpha(rounded)

    packaging = project / "packaging"
    packaging.mkdir(parents=True, exist_ok=True)
    source = packaging / "AppIconSource.png"
    canvas.save(source, optimize=True)

    iconset = packaging / "AppIcon.iconset"
    if iconset.exists():
        shutil.rmtree(iconset)
    iconset.mkdir()
    for filename, dimension in ICON_SIZES.items():
        canvas.resize((dimension, dimension), Image.Resampling.LANCZOS).save(iconset / filename)
    subprocess.run(["iconutil", "-c", "icns", str(iconset), "-o", str(packaging / "AppIcon.icns")], check=True)
    shutil.rmtree(iconset)
    print(packaging / "AppIcon.icns")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
