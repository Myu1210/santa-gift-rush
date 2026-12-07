# Santa Gift Rush — 12 Days of Christmas

A holiday arcade game for **Netlify Unwrapped, Track 1 (Gifting or Games)**.
Santa's sleigh hit a snowstorm over the village. For 12 days, gifts rain down
on the workshop yard — catch them, wrap the bare ones, dodge the coal, and
beat the world on today's route.

## Why it can win

- **A world, not an empty arena:** the game happens in Santa's workshop yard —
  workshop building with a smoking chimney, a Christmas tree that gets lit,
  a snowman, string lights, moon, sleigh flybys, falling snow. Finish days
  and the yard decorates itself (tree Day 3, lights Day 5, snowman Day 7,
  star Day 10). You are taken somewhere.
- **A journey, not one flat round:** 12 days, 30 seconds each, with a gift
  quota per day. Each day is faster and coal-heavier than the last. Finish a
  day and an advent-calendar window lights up; miss the quota and you retry
  the day. Finish all 12 and Christmas is saved.
- **Real interaction:** move the sack (mouse / touch / arrows) to catch gifts,
  and **drag bare brown boxes to the wrapping bench** to wrap them for bonus
  points. Gifts have values (10/20/30), golden gifts (50, rare) sparkle,
  combos multiply up to **x5**, and four power-ups (Magnet, Shield, Slow-mo,
  2x Star) change each run. A **Nice-O-Meter** tracks gifts vs coal and
  decides your elf title (Coal Keeper → Santa's Star Elf).
- **Holiday music:** an original WebAudio arrangement of "Jingle Bells"
  (public domain, 1857) loops under the game, with jingles that rise with
  your combo. Mute button included.
- **The primitive is the game:** a **Netlify Server Function** deals one
  **daily seed** every day. The seed drives the falling pattern, so every
  player faces the *same route* on a given day — today's leaderboard is a
  fair race, not a random high-score list. Scores live in **Netlify Blobs**
  (top 10 per day + all-time). No account, no sign-up, instant play.

## How to play

Move the sack with mouse, touch-drag, or arrow keys / A,D. Catch gifts,
avoid coal. Grab a falling bare box and drag it to the WRAP HERE bench.
Meet the day's gift quota in 30 seconds to advance. Save your total score
with your elf name, then share it.

## Tech

- Static site, **no build step**: `index.html` (game + CSS + JS), `netlify/functions/leaderboard.js`, `netlify.toml`.
- Function API:
  - `GET /.netlify/functions/leaderboard` — today's top 10
  - `GET /.netlify/functions/leaderboard?all=1` — all-time top 10
  - `GET /.netlify/functions/leaderboard?seed=1` — `{ date, seed }`
  - `POST /.netlify/functions/leaderboard` `{name, score, nice}` — `{ rank, top }`
- `@netlify/blobs` is the only dependency. Blobs needs no extra config on
  Netlify (auto-provisioned) and works on the free plan.

## Deploy (once a Netlify account exists)

```bash
cd gift-rush
npm install -g netlify-cli   # or use npx netlify
netlify login
netlify init                 # pick "create a new site", no build command, publish dir: .
netlify deploy --prod        # deploys the site + the leaderboard function
```

Then open the live URL. The leaderboard works immediately — no env vars,
no database to create. To test locally first: `npx netlify dev` (serves the
site + functions with local Blobs emulation on http://localhost:8888).

## Local test notes

- `window.SGR` is a small documented test hook: `SGR.state` (live state),
  `SGR.start()`, `SGR.debugSetTimeLeft(seconds)`, `SGR.debugDay(n)`,
  `SGR.debugCompleteDay()`, `SGR.debugFailDay()`.
- Verified 2026-12-07: full playthrough in headless Chromium via `netlify
  dev` — start → catch items → drag a bare gift to the bench (+25) →
  day-complete flow → next day → campaign end → save score → leaderboard
  round-trips — zero console errors. See the delivery report for the log.
