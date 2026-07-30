#!/usr/bin/env python3
"""Generate rights-safe placeholder crawl/kneel sprites for template validation."""

from __future__ import annotations

import argparse
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw


CANVAS = (640, 400)
PALETTE = [
    (96, 165, 250, 255),
    (248, 151, 92, 255),
    (115, 205, 145, 255),
    (184, 128, 230, 255),
    (245, 204, 91, 255),
    (88, 200, 210, 255),
]


def limb(draw: ImageDraw.ImageDraw, points: list[tuple[int, int]], fill: tuple[int, ...], width: int) -> None:
    draw.line(points, fill=fill, width=width, joint="curve")
    radius = width // 2
    for x, y in points:
        draw.ellipse((x - radius, y - radius, x + radius, y + radius), fill=fill)


def crawl(color: tuple[int, ...], phase: int) -> Image.Image:
    image = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    shift = 42 if phase == 1 else -42
    limb(draw, [(260, 220), (360 + shift, 292), (445 + shift, 326)], color, 44)
    limb(draw, [(235, 225), (155 - shift, 300), (75 - shift // 2, 330)], color, 48)
    limb(draw, [(320, 215), (420 - shift, 260), (525 - shift, 320)], color, 38)
    limb(draw, [(205, 225), (145 + shift, 255), (90 + shift, 305)], color, 40)
    draw.rounded_rectangle((160, 135, 385, 265), radius=62, fill=color)
    draw.ellipse((360, 92, 480, 212), fill=(242, 195, 156, 255))
    draw.arc((388, 132, 450, 177), 10, 150, fill=(70, 50, 45, 255), width=5)
    return image


def kneel(color: tuple[int, ...]) -> Image.Image:
    image = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.ellipse((265, 55, 375, 165), fill=(242, 195, 156, 255))
    draw.rounded_rectangle((230, 145, 410, 300), radius=60, fill=color)
    limb(draw, [(255, 180), (235, 250), (265, 310)], color, 34)
    limb(draw, [(385, 180), (405, 250), (375, 310)], color, 34)
    limb(draw, [(285, 285), (260, 336), (240, 364)], color, 52)
    limb(draw, [(355, 285), (380, 336), (400, 364)], color, 52)
    draw.arc((290, 92, 350, 135), 10, 170, fill=(70, 50, 45, 255), width=5)
    return image


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--people", type=int, default=3)
    args = parser.parse_args()
    if not 1 <= args.people <= 12:
        parser.error("--people must be between 1 and 12")

    project = args.project.expanduser().resolve()
    assets = project / "Sources" / "PhotoCrawlPet" / "Assets"
    people_root = assets / "people"
    people_root.mkdir(parents=True, exist_ok=True)
    manifest_people = []

    for index in range(1, args.people + 1):
        person_id = f"person{index}"
        output = people_root / person_id
        output.mkdir(parents=True, exist_ok=True)
        color = PALETTE[(index - 1) % len(PALETTE)]
        crawl(color, 1).save(output / "crawl_1.png", optimize=True)
        crawl(color, 2).save(output / "crawl_2.png", optimize=True)
        kneel(color).save(output / "kneel_reaction.png", optimize=True)
        manifest_people.append(
            {
                "id": person_id,
                "displayName": f"人物 {index}",
                "crawlFrames": [
                    f"people/{person_id}/crawl_1.png",
                    f"people/{person_id}/crawl_2.png",
                ],
                "kneelFrame": f"people/{person_id}/kneel_reaction.png",
            }
        )

    manifest = {
        "version": 1,
        "reactionText": "爸！",
        "speechText": "爸！",
        "people": manifest_people,
    }
    assets.mkdir(parents=True, exist_ok=True)
    (assets / "pet_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"generated {args.people} placeholder people in {assets}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
