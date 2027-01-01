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

## Brandi's Playground

`brandi.html` is Brandi's Playground ("where work becomes play"): a sky to draw on, where each
shape opens a project. The shapes and what they open are the `PROJECTS` table in the page's
script (B: the workshop, star: the plan, heart: hearts, circle: the balloon, a flick straight up: a
firework); `shapeOf()` reads the stroke. To add a project, teach `shapeOf()` the new shape if it is new and add a line to
`PROJECTS`; add samples to `tools/gestures/samples.mjs` and run `node tools/gestures/run.mjs`
and `node tools/gestures/browser-check.mjs` (static server at the repo root on 8777). Projects
open over the page in a frame (`openShowOverlay(src)`). The page keeps one setting of its own
under `playground-v1` and must never write the calendar's keys (`advent-2026` and the rest):
the archived calendar owns them. The sealed plan (`#showlock`) stays in this page, because
`brandi-show.html` reads it from here. The workshop stays unlinked: the B, or `#workshop`.

The one visible link, "The one thing to do today" (`#today`), opens the plan at its one next step: it unseals the plan as the
star does and opens `brandi-show.html?embed#one`. `#one` lands on the "if you only do one thing" slide until that step is
ticked or crossed off, then on the list, where the next step is marked. The slide is found by its controls (`#oneDone`,
`#tasks`), not by number, so the sealed deck can be re-ordered.

The airplane: every task ticked off in the plan goes on a list, `brandi-done-v1` in localStorage (id, text, when; newest first),
kept by `brandi-show.html` (`recordDone()`), which mirrors the done tasks: un-ticking takes one off. The Playground only reads it.
A plane (`#plane`, inside the scene) tows a banner of the three newest, right to left, soon after the page opens, then every minute
or two, and about a second after a task is ticked in the plan's frame and the frame is closed (the frame's write fires a `storage`
event); never while a project is open or the page is hidden, and not under reduced motion. The banner shows each task's first
clause, or a `short` field if the plan's task has one. `brandi.html?plane` flies at once, with stand-in lines when the list is
empty. Check it with `node tools/playground/plane.mjs` (static server at the repo root on 8777; it also draws the star and ticks
a task in the frame).

The scene since Dec 30, 2026 (Christmas over): a post clock where the tree stood, keeping the phone's time with a sweeping
second hand, the star up in the sky (a tap launches a firework), gold and silver lights, two champagne flutes in the footer
(`#cheers`, a clink and "Cheers to 2027."), and party hats on the dogs. Fireworks (`firework(x,y)`, viewport coordinates) are
drawn on the full-page sky canvas with the confetti.

New Year's Eve runs on Central time, hard-coded (`NYE`, midnight = 2027-01-01T06:00Z; she is in Minnesota). On Dec 31 a sign
under the clock (`#sign`) counts down; at midnight with the page open it strikes: twelve chimes and a phrase of Auld Lang Syne
on the tone synth, fireworks across the sky for half a minute, the greeting under the scene (`#nyeNote`), the sign reads 2027.
Opened on Jan 1: the greeting, three fireworks, and the plane's banner leads with "Happy 2027" (it flies that day even with an
empty list). Jan 2 on: nothing. Dev: `?nye=eve` (midnight in 20 s; `&in=N` seconds), `?nye=now`, `?nye=day`. Check it with
`node tools/playground/nye.mjs`; the gesture samples include upward flicks (`up #N`, want `flick`), and downward ones stay nothing.

The broadcast (`playground/nye.js`, `playground/nye.css`): on Dec 31 a booth under the scene (`#booth`, filled by the script) has
Dick Van Dyke and Kathie Lee, as themselves more or less, calling the evening: banter from a bank of exchanges, milestones as
midnight nears, reactions to what the page does (Twig's episode, a firework, the glasses, a shape drawn, the mute button), a news
ticker. The page tells it what happens through `Playground.emit(name, detail)`; it draws on the sky through `Playground.layers`.
The build-up: fireworks more often as midnight nears, balloons up the sky, the plane towing New Year banners (`Playground.flyWith`),
a mirror ball down a pole above the clock (`#drop`, `#ball`) through the last minute, a ten count over the scene (`#count`). At
midnight the page strikes (chimes, Auld Lang Syne) and the script runs the show: each firework carries a drawing
(`firework(x, y, {morph})`) and its embers flow into a line drawing of the year's work, seventeen in a row (2027, a heart, the star,
Twig in his eight threads, Molly, the plane, the balloon, the glasses, the swing, a B, a snowflake, the clock, the eight doors, the
cube, the dancers, her name, I love you), each called by the booth. Jan 1: the booth is the morning after, with a button that
replays the last 80 seconds and the show (`Playground.nye.restart(seconds)`); `brandi.html?nye=replay` does the same any day, and
after the real midnight the chapters list gets a link to it. Nothing the booth says is said twice: every exchange, headline and
banner spoken is remembered in `booth-seen-v1` (localStorage), across visits, and the banks offer only what has not been heard;
a bank run dry means quiet, not a repeat, and the ticker goes dark once its headlines are spent (the milestones and the midnight
show are bound to their moment and not filtered). The eve's banter is `TONIGHT` (written fresh on the evening of Dec 31, once the day's bank, now `BANTER_2026`, had been heard
over and over), paced so that what is left lasts until midnight; the morning's is `MORNING`, paced over about three hours. New
material goes in those banks in `nye.js` (`TONIGHT`, `MORNING`, `REACT`, `TICKER_*`). Dev: `&fresh` forgets what was heard, `&fast` hurries the banter. Check it with `node tools/playground/booth.mjs` (contact sheet of the
drawings and frame strips of the morphs in `tools/playground/out`).

Molly and Twig: `tugScene()` runs their tug of war, and about once a minute an episode (a true story): Twig lets go, trots round
behind Molly, climbs on, she looks back and steps out from under him, and they pick the rope back up. `brandi.html?twig` runs it
every twelve seconds; `window.Playground.twig()` starts one. `node tools/playground/twig.mjs` saves a frame sheet of it.

## Christmas card

`john_brandi_christmas_card_puzzle.html` is the Christmas card John and Brandi send out: the constellation
toy from the workshop (`workshop/angle.js`, medium) on its own, with the shared ending in `workshop/shared.js`
(the dance, the card video `media/card/card.mp4`, then the photo `media/card/us.jpg`). It has no link to the
workshop or the Playground and must not gain one. It loads the same `workshop/shared.js?v=N` as `workshop.html`:
bump both together. Check it with `node tools/workshop/card.mjs` (static server at the repo root on 8777).

Sound on phones: a phone lets the video play with its sound only after a real tap. `WS.cardVideo()` in
`shared.js` asks on every touch until the browser allows it, without the video being heard. If the video's
sound is still refused at the ending, the video plays muted and `media/card/card.m4a` (the video's sound, cut
from it with `ffmpeg -i card.mp4 -vn -c:a copy card.m4a`; cut it again if the video changes) plays beside it
through the page's own audio. If that cannot play either, a "tap for sound" button shows. The card page's
"sound on" button is a real tap and turns sound on for the visit (`WS.soundForce`, in memory only).
`node tools/workshop/card-sound.mjs` checks all of this under a simulated phone rule.

The card as a video (for Instagram): `media/card/john_brandi_christmas_card.mp4`, 1080x1920, made by
`node tools/workshop/video/make.mjs [video.mp4] [photo.jpg] [out.mp4]` (static server on 8777, ffmpeg). It plays
the card page on a stepped clock with a scripted finger and saves every frame, records the page's sounds in a
second, real-time run, and puts the video's own sound in where the page starts the video. Make it again and
replace the file when the card changes; pass the original recording and photo if John supplies them.

## New Year's card

`john_brandi_new_year_party_card.html` is the Christmas card made over for the New Year, for other people, at its own
link: the same constellation toy (`workshop/angle.js`, medium) with the New Year's ending in `workshop/nye.js` (the
disco ball, their party clothes, the hats and glitter on the twirl, the count from ten, the midnight burst, the
fireworks sky and confetti, Happy New Year, Auld Lang Syne on the music box). It has no link to anything and must
not gain one. It sets `window.WS_NO_CARD` before `shared.js`, so the Christmas card's video, photo and sound are not
loaded; `nye.js` keeps its own copy of the Christmas ending's sparkle, bloom and lettering machinery, so a change
to the Christmas ending (`WS.Release`) does not reach it and the other way round. The photos at the end, behind the
words, are a slideshow (the New Year's Eve shoot by the tree): the page's `PHOTOS` list, in order, each with its path in
`media/nye/` and `focus` (where their faces are); the first fades in over the sky, each next blooms over the last a few
seconds on, drifting a little, and the last one stays. To add a photo, resize it into `media/nye/` and add a line before the
last. The page preloads them (`WS.NYE.preload`). Check it with
`node tools/workshop/nye-card.mjs` (static server at the repo root on 8777; it also saves a frame sheet).

The card as a video (for Instagram): `media/nye/john_brandi_new_year_party_card.mp4`, 1080x1920, made by
`node tools/workshop/video/make-nye.mjs [out.mp4]` (static server on 8777, ffmpeg): the same recorder as the Christmas
card's (`rec.mjs`, `aud.mjs`, which take the page from `CARD_PAGE` and, on a page that sets `WS_NO_CARD`, splice no video
and run until the ending says it is `done`, the last photo all there). Make it again when the card or its photos change.

`john_brandi_card_videos.html` is where Brandi gets both videos onto her phone: it fetches each as it opens and a
"Save to Photos" button hands the file to the phone's share sheet (`navigator.share` with files, where iPhones offer
Save Video), with a plain download link under it; where files cannot be shared the button downloads. It links only to
the two mp4s and is linked from nowhere.

## Archives

`brandi-advent-2026.html` is the advent calendar and the Dec 22 trip to Santa Barbara as they
ended: a copy of the calendar page with its scripts frozen in `archive/advent-2026/` and the
flight times in `flight-status-dec22.json`. `?recap=1` (or the button under the scene) replays
the trip a scene at a time. `brandi-dec22-trip.html` is that trip's tracker, frozen at landing;
it shows the archive's scene in a frame (`brandi-advent-2026.html?embed`). Both share the
calendar's localStorage keys, so they show the same progress. Leave them alone, like the
earlier archives (`brandi-dec11.html`, `brandi-dec14.html`, `brandi-dec22.html`).
