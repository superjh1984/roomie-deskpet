---
name: build-group-photo-crawl-pet
description: Turn a consented group photo into a private, native macOS multi-person crawling desktop-pet app. Use when Codex needs to identify people in a group image, generate identity-preserving two-phase human crawl sprites plus a front-facing kneeling click reaction, remove chroma-key backgrounds, package the sprites into a transparent AppKit desktop overlay, validate a Universal 2 app, or publish only a sanitized open-source engine without private photos or likeness assets.
---

# Build Group Photo Crawl Pet

Create a native macOS desktop pet in which each photographed person remains
fully human, crawls on all fours, and switches to a front-facing kneeling
reaction when clicked.

## Required boundaries

1. Confirm the user owns the photo or has permission to use it.
2. Treat every recognizable person, voice, logo, uniform, and private photo as
   restricted material unless explicit public-distribution permission exists.
3. Default generated apps to private, local use.
4. Never publish source photos, generated likeness frames, names, prompts that
   expose private details, or built private apps to a public repository.
5. For open source, publish only this generic engine, scripts, Skill, and
   abstract placeholder sprites. Read
   [references/privacy-and-release.md](references/privacy-and-release.md).

## Workflow

### 1. Inspect the photo

- Count the people in left-to-right order.
- Record each person's recognizable face, hair, build, and clothing.
- Note props and occlusions that must be removed and reconstructed.
- Reject ambiguous person mappings instead of silently swapping identities.
- Support 1–12 people.

### 2. Create a clean project

Run:

```bash
python3 scripts/create_project.py \
  --target /absolute/output/path \
  --app-name "应用名称" \
  --bundle-id "com.example.photo-crawl-pet" \
  --placeholder-people 4
```

The clean template initially contains only rights-safe generated placeholders.
Keep the user's photo in an ignored `private-source/` directory and generated
chroma-key sheets in an ignored `generated-source/` directory.

### 3. Generate per-person assets

Use the built-in image generation tool with the group photo as the identity and
clothing reference. Generate two project-bound files per person:

- `generated-source/personN-crawl.png`: exactly two non-overlapping, side-view
  crawl phases on one flat `#ff00ff` background.
- `generated-source/personN-kneel.png`: one full-body, front-facing kneeling
  reaction on the same background.

Keep every character fully human. Preserve face, hair, build, and clothing.
Remove bags, bottles, notebooks, and other props; reconstruct complete hands,
arms, legs, and feet. Read
[references/prompt-contract.md](references/prompt-contract.md) before generating.

Inspect every result before continuing. Reject extra limbs, clipped fingers or
feet, identity swaps, animal bodies, overlapping crawl phases, nonuniform
backgrounds, and missing clothing features.

### 4. Prepare transparent sprites

Run:

```bash
python3 scripts/prepare_sprites.py \
  --project /absolute/output/path \
  --input-dir /absolute/output/path/generated-source \
  --people 4 \
  --names "人物一,人物二,人物三,人物四" \
  --reaction-text "爸！" \
  --speech-text "爸！"
```

This removes the chroma key, splits the two crawl phases, normalizes every frame
to a 640×400 transparent canvas, and writes `pet_manifest.json`.

Validate:

```bash
python3 scripts/validate_assets.py --project /absolute/output/path
```

### 5. Build and verify

Generate the private app icon from prepared kneeling frames:

```bash
python3 scripts/generate_app_icon.py --project /absolute/output/path
```

Then run:

```bash
cd /absolute/output/path
./scripts/check_demo.sh
python3 scripts/validate_assets.py \
  --project "$PWD" \
  --app "$PWD/dist/应用名称.app"
```

Require:

- `arm64` and `x86_64` in the executable;
- valid ad-hoc signing for local builds;
- three transparent frames per person;
- no source/reference photo in the app bundle;
- correct click reaction, drag behavior, screen-edge bounce, person collision,
  window obstacles, menu-bar controls, Spaces, and multi-display placement.

### 6. Deliver safely

- Deliver the `.app` and usage instructions locally.
- State that the app is ad-hoc signed and not notarized unless the user supplied
  their own Developer ID workflow.
- Keep generated likeness assets private.
- If asked to publish, create a new sanitized public repository rather than
  cleaning a private-history repository in place.

## Bundled resources

- `scripts/create_project.py`: copy and brand the generic AppKit template.
- `scripts/prepare_sprites.py`: split, key, normalize, and manifest sprites.
- `scripts/validate_assets.py`: verify alpha, framing, manifest, and packaging.
- `scripts/generate_app_icon.py`: build an icon without including the source
  photo.
- `scripts/generate_placeholder_assets.py`: make rights-safe test assets.
- `assets/template/`: native multi-person macOS desktop-pet engine.
