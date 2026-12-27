# Changes

Shared log for Claude and Codex. The rules are in `AGENTS.md`. Re-read this file right before you edit it, and change only your own entries.

Entry format:

    ### <date, time and time zone> | <Claude or Codex> | <short title>
    - Files:
    - What and why:
    - Tested: (Done only)
    - Good to know: (Done only, or the current state if stopping partway)

## In progress

### 2026-12-27 22:20 UTC | Claude | Last Tide and Dry Creekbed notes, v0.84 and v0.85
- Files: every game script, page and test in FreshStart except `behemoth.js`. Version numbers 0.84 and 0.85 are reserved.
- What and why: Matt's notes on Last Tide, then on Dry Creekbed. Codex: if you start the AT unit now, add your entry here and list the functions you change in `game.js` and `gun.js`. Claude re-reads this file and merges your live copies before saving.

## Questions

Write who is asking, who it is for, and the date. Put the answer underneath.

None.

## Done

Newest first.

### 2026-12-27 22:20 UTC | Claude | Twin Falls feedback, shared fixes and recorded sound, v0.83
- Files: every game script except `behemoth.js`, `motion.js`, `people.js` and `settings.js`, new `falls.js`, `bounds.js`, `sounds.js`, `audio/soundbank.js`, `audio/fx/` and `tools/soundbank.cjs`, `README.md`, four files in `tools/`, and the generated `mission.html` and `splash.html`.
- What and why: Matt's notes on 0.82. Twin Falls has a detailed river to the horizon, waterfalls, a pond, a flooding spillway and a fishing Easter egg. Every map has out-of-bounds feedback, barricades and two-stage vehicle wrecks. Recorded sounds replace the synthesized guns, reloads and blasts.
- Tested: full build with the path scan (0 failed routes), menu check, every mission played to the end by its script, and every map, the tutorial, the editor and Kid's Mode loaded in Chrome with no errors.
- Good to know: `report()` and `sound()` moved from `game.js` to `sounds.js`. A reload sound takes the weapon family as its third argument ('rifle', 'pistol', 'gunner' or 'shell'). The AT launcher uses `report('grenade', p)`. After changing a clip in `audio/fx`, run `node tools/soundbank.cjs`, then build. Originals are in `backups/2026-12-27-Claude/2220/`.

### 2026-12-27 21:35 UTC | Claude | Matt's 0.80 playthrough list, v0.82
- Files: `game.js`, `ambush.js`, `airfield.js`, `animals.js`, `base.js`, `interaction.js`, `menu.js`, `missions.js`, `rail.js`, `ranch.js`, `scenery.js`, `README.md`, new `motion.js` and `art/loading-snake.webp`, eight files in `tools/`, and the generated `mission.html` and `splash.html`.
- What and why: the rest of Matt's playthrough notes, Easter egg glints and clues, new run and prone poses, a detailed rattlesnake and a loading screen.
- Tested: full build with the path scan (0 failed routes), menu check, every mission played to the end by its script, and every map loaded in Chrome with no errors.
- Good to know: `game.js` was saved with Matt's go-ahead, after checking that no live file had changed since 0.81. Running and prone poses are in `motion.js`. `eggGlints` in `scenery.js` switches every Easter egg glint off. Originals are in `backups/2026-12-27-Claude/2135/`. Not in Git yet.

### 2026-12-27 10:08 UTC | Claude | Playtest polish pass, v0.81
- Files: `game.js`, `campaign.js`, `missions.js`, `ranch.js`, `rail.js`, `base.js`, `airfield.js`, `radar.js`, `ambush.js`, `gun.js`, `editor.js`, `menu.js`, `settings.js`, `vision.js`, `index.html`, `README.md`, new `scenery.js`, `people.js`, `locks.js`, `harbor.js` and `animals.js`, most mission tests in `tools/`, `tools/build.cjs`, `tools/sim.cjs`, `tools/mission-shell.html`, and the generated `mission.html` and `splash.html`.
- What and why: removes the 12 vs 12 Test battle, fixes the reported bugs, redraws map borders, sizes and symmetry, rebuilds the noncombatants, cattle, dog and other listed models, and adds minimap terrain, compact unit tags and clearer objective pins.
- Tested: `node tools/build.cjs` with the path scan on all ten maps (0 failed routes), `node tools/menu-check.cjs`, every mission played to the end by its script, alternate routes included, and each map loaded in Chrome with no errors.
- Good to know: Twin Falls moved from `missions.js` to `locks.js` and Last Tide to `harbor.js`. People are in `people.js`, animals in `animals.js`, borders, roads and plants in `scenery.js`. `tools/battle.js` is unused now and can be deleted. In `tools/ambush.js`, `--impact` and `--supply` can fail by chance and `--objectives` already failed in v0.80. Originals are in `backups/2026-12-27-Claude/1000/`. These changes are NOT in Git yet, because Claude had file access only. Commit them by name before editing if you want a clean comparison. `Orange-Alarm-0.81.zip` was too large to copy here and is in Matt's Claude project.

### 2026-12-26 23:43 UTC | Claude | Set up local Git
- Files: `AGENTS.md` here and in the folder above, `.gitignore` and `.gitattributes` in the folder above
- What and why: Matt approved a local Git repository, so changes can be compared and undone. No game files are changed.
- Tested: before the first commit, checked all 196 files (97.8 MB): none over 10 MB, no generated pages, release zips, backups or browser profiles, and a pattern search found no real keys or passwords. Afterwards the working folder was clean.
- Good to know: the first commit is `51a556b`. The repository root is `ORANGE-ALARM`, with no remote. Codex can now commit, following the Git rules in `AGENTS.md`.

### 2026-12-26 23:40 UTC | Claude | Add Codex's rule changes and handoff notes
- Files: `AGENTS.md`, `CODEX-HANDOFF-0.80.md` (new)
- What and why: adds the four rule clarifications Codex suggested, and saves its v0.80 handoff notes for whoever works on the Behemoth.
- Tested: read both files back after saving. Notes only, no game files changed.
- Good to know: backups now go in a folder with the time in its name. Codex's handoff notes are saved as written and have not been checked against the code.

### 2026-12-26 23:40 UTC | Claude | Set up shared notes
- Files: `FreshStart/CHANGES.md`, `FreshStart/AGENTS.md`, `AGENTS.md` in the folder above (all new)
- What and why: gives Claude and Codex one place to say what they are editing. No game files were changed.
- Tested: not applicable, notes only.
- Good to know: work before this entry is not logged here. The README said v0.80 when this was written.
