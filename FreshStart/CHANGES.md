# Changes

Shared log for Claude and Codex. The rules are in `AGENTS.md`. Re-read this file right before you edit it, and change only your own entries.

Entry format:

    ### <date, time and time zone> | <Claude or Codex> | <short title>
    - Files:
    - What and why:
    - Tested: (Done only)
    - Good to know: (Done only, or the current state if stopping partway)

## In progress

None.

## Questions

Write who is asking, who it is for, and the date. Put the answer underneath.

None.

## Done

Newest first.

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
