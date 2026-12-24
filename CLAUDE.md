# Project notes for Claude

## Git / PR workflow

PRs in this repo are **squash-merged** (see #60–64). A squash merge puts the
branch's combined diff onto `main` as a single new commit with a *new* SHA and
**no ancestry link** to the branch's commits.

**After every merge, realign the working branch to `main` before doing more work:**

```
git fetch origin main
git reset --hard origin/main        # branch == main; nothing lost, work is already merged
git push --force-with-lease origin <branch>   # only if the remote branch still has the old commits
```

Why this matters: if you keep committing on the same branch *without* realigning,
the next PR's merge-base is the pre-squash commit. Git then sees both `main` (via
the squash) and the branch (via its original commits) as having changed the same
files, producing a **phantom merge conflict** even when the content agrees. The
fix is to realign — not to repeatedly rebase/`reset --soft` at merge time.

Equivalent alternatives: cut a fresh branch from `main` for each batch, or switch
to regular merge commits (preserves history but clutters `main`).

## Scores

Engraved sheet music lives in `tools/scores/*.ly` (absolute octaves) and builds to
`scores/<piece>/*.svg` via `tools/scores/build_scores.py`. See the `score-workflow`
skill in `.claude/skills/` for the full process.

## Self-update

Every page includes `<script src="self-update.js" defer></script>` in its `<head>`
(the two archived trackers, `brandi-dec11.html` and `brandi-dec14.html`, keep their
own older checker). `brandi-dec22.html` is the advent calendar as it stood on Dec 22,
with its scripts frozen in `archive/advent-dec22/`; it shares the live page's
localStorage keys, so it shows the same progress. Leave both alone. It watches the page and its same-origin scripts and stylesheets
and reloads when the server copy changes, because GitHub Pages lets browsers cache
HTML for ten minutes. The deploy workflow also stamps every page's `<head>` with the
commit (`<meta name="site-build">`) and writes the same stamp to `version.txt`, so a
page served stale from a browser cache reloads at its first check. New pages must
include the script; the stamp is added at deploy, not in the source. A page can define
`window.selfUpdateHold = () => true` to postpone a reload mid-interaction.

## Archives

`brandi-advent-2026.html` is the advent calendar and the Dec 22 trip to Santa Barbara as they
ended: a copy of the calendar page with its scripts frozen in `archive/advent-2026/` and the
flight times in `flight-status-dec22.json`. `?recap=1` (or the button under the scene) replays
the trip a scene at a time. `brandi-dec22-trip.html` is that trip's tracker, frozen at landing;
it shows the archive's scene in a frame (`brandi-advent-2026.html?embed`). Both share the
calendar's localStorage keys, so they show the same progress. Leave them alone, like the
earlier archives (`brandi-dec11.html`, `brandi-dec14.html`, `brandi-dec22.html`).
