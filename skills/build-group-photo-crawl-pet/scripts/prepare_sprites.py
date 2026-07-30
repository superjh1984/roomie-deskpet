#!/usr/bin/env python3
"""Convert generated chroma-key crawl/kneel images into app-ready alpha sprites."""

from __future__ import annotations

import argparse
import json
import statistics
from pathlib import Path

from PIL import Image, ImageChops


CANVAS = (640, 400)
CONTENT = (600, 330)


def border_key(image: Image.Image) -> tuple[int, int, int]:
    rgb = image.convert("RGB")
    width, height = rgb.size
    step_x = max(1, width // 64)
    step_y = max(1, height // 64)
    samples = []
    for x in range(0, width, step_x):
        samples.extend((rgb.getpixel((x, 0)), rgb.getpixel((x, height - 1))))
    for y in range(0, height, step_y):
        samples.extend((rgb.getpixel((0, y)), rgb.getpixel((width - 1, y))))
    return tuple(round(statistics.median(channel)) for channel in zip(*samples))  # type: ignore[return-value]


def remove_chroma(image: Image.Image, transparent_at: int, opaque_at: int) -> Image.Image:
    rgba = image.convert("RGBA")
    current_alpha = rgba.getchannel("A")
    corners = (
        current_alpha.getpixel((0, 0)),
        current_alpha.getpixel((rgba.width - 1, 0)),
        current_alpha.getpixel((0, rgba.height - 1)),
        current_alpha.getpixel((rgba.width - 1, rgba.height - 1)),
    )
    if min(corners) <= 8 and current_alpha.getextrema()[0] < 255:
        return rgba

    key = border_key(rgba)
    solid = Image.new("RGB", rgba.size, key)
    difference = ImageChops.difference(rgba.convert("RGB"), solid)
    red, green, blue = difference.split()
    distance = ImageChops.lighter(ImageChops.lighter(red, green), blue)
    span = max(1, opaque_at - transparent_at)
    matte = distance.point(
        lambda value: 0
        if value <= transparent_at
        else 255
        if value >= opaque_at
        else round((value - transparent_at) / span * 255)
    )
    rgba.putalpha(ImageChops.darker(current_alpha, matte))
    return rgba


def visible_bbox(image: Image.Image) -> tuple[int, int, int, int]:
    bbox = image.getchannel("A").point(lambda value: 255 if value > 18 else 0).getbbox()
    if bbox is None:
        raise RuntimeError("no visible subject after background removal")
    return bbox


def normalize(image: Image.Image) -> Image.Image:
    crop = image.crop(visible_bbox(image))
    scale = min(CONTENT[0] / crop.width, CONTENT[1] / crop.height)
    size = (max(1, round(crop.width * scale)), max(1, round(crop.height * scale)))
    crop = crop.resize(size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", CANVAS, (0, 0, 0, 0))
    canvas.alpha_composite(crop, ((CANVAS[0] - crop.width) // 2, CANVAS[1] - crop.height - 22))
    return canvas


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--input-dir", required=True, type=Path)
    parser.add_argument("--people", type=int, required=True)
    parser.add_argument("--names", help="Comma-separated display names in photo order")
    parser.add_argument("--reaction-text", default="爸！")
    parser.add_argument("--speech-text", default="爸！")
    parser.add_argument("--transparent-at", type=int, default=18)
    parser.add_argument("--opaque-at", type=int, default=95)
    args = parser.parse_args()

    if not 1 <= args.people <= 12:
        parser.error("--people must be between 1 and 12")
    if not 0 <= args.transparent_at < args.opaque_at <= 255:
        parser.error("require 0 <= --transparent-at < --opaque-at <= 255")

    names = [item.strip() for item in args.names.split(",")] if args.names else []
    if names and len(names) != args.people:
        parser.error("--names count must match --people")

    project = args.project.expanduser().resolve()
    input_dir = args.input_dir.expanduser().resolve()
    assets = project / "Sources" / "PhotoCrawlPet" / "Assets"
    people_root = assets / "people"
    people_root.mkdir(parents=True, exist_ok=True)
    records = []

    for index in range(1, args.people + 1):
        crawl_source = input_dir / f"person{index}-crawl.png"
        kneel_source = input_dir / f"person{index}-kneel.png"
        for source in (crawl_source, kneel_source):
            if not source.is_file():
                raise FileNotFoundError(f"missing generated source: {source}")

        crawl_sheet = remove_chroma(
            Image.open(crawl_source),
            transparent_at=args.transparent_at,
            opaque_at=args.opaque_at,
        )
        midpoint = crawl_sheet.width // 2
        halves = (
            crawl_sheet.crop((0, 0, midpoint, crawl_sheet.height)),
            crawl_sheet.crop((midpoint, 0, crawl_sheet.width, crawl_sheet.height)),
        )
        kneel = remove_chroma(
            Image.open(kneel_source),
            transparent_at=args.transparent_at,
            opaque_at=args.opaque_at,
        )

        person_id = f"person{index}"
        person_dir = people_root / person_id
        person_dir.mkdir(parents=True, exist_ok=True)
        paths = []
        for frame_index, half in enumerate(halves, start=1):
            filename = f"crawl_{frame_index}.png"
            normalize(half).save(person_dir / filename, optimize=True)
            paths.append(f"people/{person_id}/{filename}")
        normalize(kneel).save(person_dir / "kneel_reaction.png", optimize=True)

        records.append(
            {
                "id": person_id,
                "displayName": names[index - 1] if names else f"人物 {index}",
                "crawlFrames": paths,
                "kneelFrame": f"people/{person_id}/kneel_reaction.png",
            }
        )

    manifest = {
        "version": 1,
        "reactionText": args.reaction_text,
        "speechText": args.speech_text,
        "people": records,
    }
    assets.mkdir(parents=True, exist_ok=True)
    (assets / "pet_manifest.json").write_text(
        json.dumps(manifest, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"prepared {args.people} people in {assets}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
