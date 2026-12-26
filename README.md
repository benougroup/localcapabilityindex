# Kitty Learning Adventures

The former Local Capability Index repository is being repurposed into a browser-based learning-games site. Learning Quest includes an eight-stop story, 17 lessons, six mini games, teaching tools, practice, quizzes, an adult review screen and the separate Shadow Campaign RPG.

## Open in VS Code

Open `localcapabilityindex.code-workspace`, or open this repository folder. Files edited here are the same files shown in VS Code. The optional Codex IDE extension provides chat inside the editor; it is not required to preview the site.

## Build and preview

Python 3.9 or newer is sufficient to build and serve this version. No npm install or API key is needed.

```sh
python3 scripts/build_site.py
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://localhost:8000/`. In VS Code, Terminal → Run Task offers build, preview and website-check tasks. Stop the preview with Ctrl+C.

For a private session on the same Wi-Fi, choose **Preview on iPhone or iPad** in VS Code on the Mac or run `python3 scripts/phone_preview.py`. Open the printed address on the device. The preview uses en0, port 8198 and a random path. Keep the Mac awake. Stop the server with Ctrl+C. It serves the game and its artwork on the local /24 subnet. Browser progress is local to the device, browser and host. Different network addresses or the public domain have separate progress.

## Learning Quest

Use Start Story or Choose Stage for 4 time, 3 equations, 3 English, 3 New Science and 4 Humanities levels. Tap a kitty to meet the guides. Questions give immediate feedback. Quizzes allow changes until submission. A star marks completion. Free writing goes to Grown-ups for review. Learning progress has its own reset in Grown-ups and does not change Adventure saves.

The learning library has 519 Term 1 prompts across Maths, English, Writing, New Science and Humanities. The separate Adventure retains its original subject, term and tier controls. Avoid copying answers from a guided example into the independent check. Keep private student work out of the site.

Use **Teach time** for the day clock or duration examples. Choose **Mini Games** for short rounds, including Potato Chip Crunch. See [the cave design notes](docs/CAVE.md) for timing and progress rules.

## Edit

- Generated pages including the homepage come from `scripts/build_academy.py`
- Navigation and parent review live in `assets/academy.js` and `assets/ui.js`
- Story and lessons live in `assets/journey.js`, `assets/lessons.js` and `assets/discover.js`
- Clock tools live in `assets/teaching.js`
- Quick games use `assets/arcade.js`, `assets/patrol.js`, `assets/chips.js`, `assets/cave.css` and `assets/chips.css`
- Practice content and interactions live in `assets/bank.js` and `assets/rounds.js`
- Homepage styles: `assets/site.css`
- Existing adventure: `games/ninja-kitties/src/`
- Runtime questions: `games/ninja-kitties/src/questions/runtime-bank.json`
- PNG assets: `games/ninja-kitties/assets/`

Rebuild after game source changes. The reviewed Tier1 hash checkpoint deliberately rejects unreviewed question edits. Change question data only after the source and answer review, then intentionally refresh the checkpoint.

The browser build loads separate WebP and PNG assets. The old 134 MB standalone HTML is not copied into GitHub. The first visit to Adventure loads the original PNG artwork and may take time on a slow connection; web image optimisation is a later improvement. Adventure keeps its questions, IDs, accepted answers and subject, term and tier controls. A learning-home link is added to the adventure toolbar.

## Checks

```sh
python3 scripts/validate_site.py
node scripts/arcade.test.mjs
node games/ninja-kitties/tests/engine.test.mjs
```

The engine suite needs a recent Node version supporting `Object.groupBy` (Node 22 or newer). Node is not needed to play or build the current site. On a new machine without Node, install a supported Node version before running the engine suite.

## GitHub and hosting

The remote remains `benougroup/localcapabilityindex`; `CNAME` retains `localcapabilityindex.com`. The repository has GitHub Pages enabled and a retained Netlify root-publish configuration. Confirm which host currently serves the domain before changing deployment settings. This migration does not alter DNS, rename the repository, push, merge or publish.

Review the migration branch in VS Code Source Control. After approval, commit and push using the normal repository workflow. Ensure the deployed version includes the generated game HTML and all referenced assets. Older Local Capability Index URLs intentionally return 404.

The old site is recoverable from its original Git commit and an out-of-repository backup. Do not put the old site under a public `/archive/` folder.

## Content and progress

This repository is public. It excludes raw scans, marked work, test grades, private notes and source-document URLs. Original detailed provenance remains in the private local source project. Local progress stays with its browser and origin; it does not automatically transfer from an old downloaded HTML file or another device. No account/synchronisation system is included.

See AGENTS.md and docs/MIGRATION.json for the current scope.
