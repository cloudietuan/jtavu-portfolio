# Shelved: Snoopy companion animation (Dec 12, 2026)

John shelved this work on Dec 12, 2026. It is kept intact for reuse in a future project.
Nothing here is merged to main or published to gh-pages.

## What is saved
- Branch `feature/snoopy-cartoon-motion` (this branch): spring-based cartoon motion layer.
  - `src/snoopyCartoon.js`: springs, volume-preserving squash and stretch (STRETCH.max 0.11), SPRINGS presets
  - `src/SnoopyCompanion.jsx`: `.snoopy-cartoon` inner layer
  - `src/snoopySkills.js`, `src/snoopyMoves.js`: squash, hop stretch by speed, dash wind-up
  - `src/snoopyRoutines.js`: yawn routine
  - `tests/snoopy-cartoon.test.mjs`: 12 tests (134 total pass)
- Branch `snoopy-resident-agent` (PR #1): the earlier roaming resident-agent version.
- Tags `shelved/snoopy-cartoon-motion-2026-12-12` and `shelved/snoopy-resident-agent-2026-12-12` pin both.
- Original local folder: /Users/jtavu/Documents/Codex/2026-10-13/jtavu-portfolio-design/outputs/creator-demo (untouched).

## Reuse notes
- The roaming, routine and cursor-reaction engine is character-agnostic; swap sprites to reuse it.
- Blinking needs a new eyes-closed sprite.
- Snoopy is Peanuts IP. Do not ship it publicly without rights cleared.
