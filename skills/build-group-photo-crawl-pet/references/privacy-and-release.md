# Privacy and release

## Private lane

- Store source photos under ignored `private-source/`.
- Store raw generated sheets under ignored `generated-source/`.
- Package only normalized transparent frames and the manifest.
- Add a first-run notice that requires the operator to confirm consent.
- Do not upload, publish, or redistribute without every recognizable person's
  permission.

## Public lane

Publish only:

- generic AppKit engine code;
- abstract placeholder sprites;
- reusable scripts and Skill instructions;
- website code with no uploaded/generated user content;
- a privacy policy and explicit consent requirement.

Never publish:

- group photos or crops;
- generated likeness frames, icons, screenshots, or `.app` bundles;
- names, voices, private prompt details, absolute local paths, credentials, or
  processing logs;
- git history that ever contained restricted files.

Start the public project in a new directory and new repository. Run a deny-term
and media audit before pushing. A disclaimer or noncommercial label does not
replace consent.
