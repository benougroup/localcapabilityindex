# Kitty Learning Adventures

This repository is repurposed from Local Capability Index by the owner's instruction on 22 December 2026. The old directory/research requirements are retired; recover the original site from Git history or the external migration backup. Never run old directory generators.

- `index.html` and `assets/site.css`: generated entry point and learning styles. Edit scripts/build_academy.py and assets/*.js for Learning Quest.
- `games/ninja-kitties/src/`: editable existing RPG; `games/ninja-kitties/index.html` is generated.
- `games/ninja-kitties/assets/`: separate PNG assets; do not embed them into a >100MB HTML file.
- Run `python3 scripts/build_site.py` after game source edits. Run the existing Node engine suite when changing gameplay or question contracts.
- Keep current question IDs, answers, accepted variants, subject/term focus and saved-progress contracts unless the parent explicitly changes them.
- The learning site includes story lessons, Frizzy as a guide and a glasses overlay. 3D remains planned. Do not label planned activities playable or infer mastery from one correct answer.
- Keep raw school scans, marked papers, grades, screenshots, private notes and source-document URLs out of this public repository. The public runtime copy has reviewed question content and opaque review references; original private provenance stays in the original local game/archive.
- Preserve `CNAME` and the domain verification file. GitHub Pages is enabled; Netlify root-publish configuration is retained. Confirm the active deployment path before changing hosting.
- Do not merge/push/publish without an explicit release instruction. Work locally on the learning migration branch until reviewed.
