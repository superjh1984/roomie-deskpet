#!/usr/bin/env python3
"""Validate crawl-pet manifest, transparency, framing, and packaged privacy."""

from __future__ import annotations

import argparse
import json
from pathlib import Path

from PIL import Image


def fail(message: str) -> None:
    raise RuntimeError(message)


def validate_image(path: Path) -> None:
    if not path.is_file():
        fail(f"missing image: {path}")
    image = Image.open(path).convert("RGBA")
    if image.size != (640, 400):
        fail(f"wrong canvas {image.size}: {path}")
    alpha = image.getchannel("A")
    corners = (
        alpha.getpixel((0, 0)),
        alpha.getpixel((639, 0)),
        alpha.getpixel((0, 399)),
        alpha.getpixel((639, 399)),
    )
    if max(corners) > 12:
        fail(f"corners are not transparent: {path}")
    bbox = alpha.point(lambda value: 255 if value > 18 else 0).getbbox()
    if bbox is None:
        fail(f"empty sprite: {path}")
    if bbox[0] < 4 or bbox[1] < 4 or bbox[2] > 636 or bbox[3] > 396:
        fail(f"subject touches canvas edge: {path} bbox={bbox}")
    visible = sum(alpha.histogram()[19:])
    coverage = visible / (image.width * image.height)
    if not 0.015 <= coverage <= 0.78:
        fail(f"implausible visible coverage {coverage:.3f}: {path}")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--project", required=True, type=Path)
    parser.add_argument("--app", type=Path)
    args = parser.parse_args()

    project = args.project.expanduser().resolve()
    assets = project / "Sources" / "PhotoCrawlPet" / "Assets"
    manifest_path = assets / "pet_manifest.json"
    if not manifest_path.is_file():
        fail(f"missing manifest: {manifest_path}")
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    people = manifest.get("people")
    if not isinstance(people, list) or not people:
        fail("manifest must contain at least one person")

    checked = 0
    for person in people:
        paths = list(person.get("crawlFrames", [])) + [person.get("kneelFrame")]
        if len(paths) != 3 or any(not isinstance(path, str) for path in paths):
            fail(f"person must have exactly 2 crawl frames and 1 kneel frame: {person}")
        for relative in paths:
            resolved = (assets / relative).resolve()
            if assets not in resolved.parents:
                fail(f"asset path escapes root: {relative}")
            validate_image(resolved)
            checked += 1

    if args.app:
        app = args.app.expanduser().resolve()
        resources = app / "Contents" / "Resources"
        forbidden = []
        for path in resources.rglob("*"):
            if not path.is_file():
                continue
            suffix = path.suffix.lower()
            if suffix in {".jpg", ".jpeg", ".heic", ".mov", ".mp4"}:
                forbidden.append(path)
            if any(term in path.name.lower() for term in ("original", "source-photo", "reference-photo")):
                forbidden.append(path)
        if forbidden:
            fail("packaged app contains likely source/reference files: " + ", ".join(map(str, forbidden)))

    print(f"validated {len(people)} people and {checked} transparent frames")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
