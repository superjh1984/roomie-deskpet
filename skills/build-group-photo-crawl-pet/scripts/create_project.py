#!/usr/bin/env python3
"""Create a clean, runnable multi-person macOS crawl-pet project."""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
from pathlib import Path


SKILL_ROOT = Path(__file__).resolve().parent.parent
TEMPLATE = SKILL_ROOT / "assets" / "template"
TEXT_SUFFIXES = {".md", ".swift", ".json", ".plist", ".sh", ".py"}


def replace_placeholders(root: Path, app_name: str, bundle_id: str) -> None:
    for path in root.rglob("*"):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        try:
            text = path.read_text(encoding="utf-8")
        except UnicodeDecodeError:
            continue
        updated = text.replace("__APP_NAME__", app_name).replace("__BUNDLE_ID__", bundle_id)
        if updated != text:
            path.write_text(updated, encoding="utf-8")


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, type=Path)
    parser.add_argument("--app-name", required=True)
    parser.add_argument("--bundle-id", required=True)
    parser.add_argument("--placeholder-people", type=int, default=3)
    args = parser.parse_args()

    app_name = args.app_name.strip()
    if not app_name:
        parser.error("--app-name cannot be empty")
    if not re.fullmatch(r"[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+", args.bundle_id):
        parser.error("--bundle-id must use reverse-DNS form")
    if not 1 <= args.placeholder_people <= 12:
        parser.error("--placeholder-people must be between 1 and 12")

    target = args.target.expanduser().resolve()
    if target.exists():
        parser.error(f"target already exists: {target}")
    if not TEMPLATE.is_dir():
        parser.error(f"template missing: {TEMPLATE}")

    shutil.copytree(TEMPLATE, target)
    replace_placeholders(target, app_name, args.bundle_id)

    for script_name in ("prepare_sprites.py", "generate_app_icon.py", "validate_assets.py"):
        destination = target / "scripts" / script_name
        shutil.copy2(SKILL_ROOT / "scripts" / script_name, destination)
        destination.chmod(0o755)
    for shell_script in (target / "scripts").glob("*.sh"):
        shell_script.chmod(0o755)

    subprocess.run(
        [
            "python3",
            str(SKILL_ROOT / "scripts" / "generate_placeholder_assets.py"),
            "--project",
            str(target),
            "--people",
            str(args.placeholder_people),
        ],
        check=True,
    )
    subprocess.run(
        ["python3", str(SKILL_ROOT / "scripts" / "generate_app_icon.py"), "--project", str(target)],
        check=True,
    )
    print(target)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
