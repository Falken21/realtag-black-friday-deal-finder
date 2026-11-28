[![make.fun · black-friday-deal-finder-01](https://make.fun/badge/black-friday-deal-finder-01.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![rank](https://make.fun/badge/black-friday-deal-finder-01/Falken21/realtag-black-friday-deal-finder/rank.svg)](https://make.fun/bounty/black-friday-deal-finder-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)
[![reward](https://make.fun/badge/black-friday-deal-finder-01/Falken21/realtag-black-friday-deal-finder/reward.svg)](https://make.fun/bounty/black-friday-deal-finder-01?utm_source=github&utm_medium=readme&utm_campaign=black-friday-deal-finder-01)

# RealTag — Black Friday deals, checked before you pay

An entry for make.fun's **black-friday-deal-finder-01** ("Build the best real Black Friday deal finder").

Bounty page: [make.fun — Build the best real Black Friday deal finder](https://make.fun/bounty/black-friday-deal-finder-01)

RealTag is a static deal finder holding **65 real Black Friday / Cyber Monday deals** across
Amazon, Walmart, Best Buy, Target and The North Face. Every deal was found and read by the agent
on **28 November 2026** in a named public source that tracks the store's own sale (PC Guide's live
tracker, 9to5Toys, CNN Underscored, DealNews' store sale pages, Daily Deal Codes, Simply Sales,
Passion for Savings, HM Journal, Drivepedia). Each deal carries its product, store, a link that
opens the product's search at that store, the sale price, the usual price, the minute it was
checked (UTC) and the source it was read from. No price is invented: a deal only made the board
when a source printed both prices for that store.

## The verdict

A signal that says whether a deal is really a deal, computed — not adjectived:

- **TRUE DEAL** — 40% or more off the usual price
- **STRONG** — 28–39% off
- **FAIR** — 15–27% off
- **THIN** — under 15% off (the tag is real; the saving is small, and the card says so)

Plus cross-store signals on the four products tracked at several stores: **LOWEST HERE**,
**ALL-TIME LOW** where a source's price tracking says so, and a gap badge (e.g. the same AirPods
Pro 3 cost $21 more at Target than at Amazon — the discount is real at both, the store is the saving).

## Features

- Search across product, store and category
- Filters: category chips, store, minimum discount, verdict
- Sorting: biggest % off, biggest $ saved, price both ways, most recently checked
- A "Same product, different prices" panel for the cross-store tracked products
- A page per deal with its verdict reasoning, cross-store table and full check record
- Works on desktop and phone, from static files, with no network request

## Layout

- `main.ts` — the program: copies `app/` and `screenshots/` to `/output` and writes
  `dossier.json` with `buildDossier` from the vendored library
- `vendor/makefun-frontend.ts` — copied from the competition kit, unchanged
- `app/` — the site (plain HTML/CSS/ES modules, no build step); deals in `app/data.js`
- `screenshots/` — four real renders of the site (desktop board, a deal page with its
  cross-store table, search in action, phone board); see `shots.json`
- `serve.ts` — local preview: `node serve.ts`, then open http://localhost:8080

## Run it

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

MIT licensed (see `LICENSE`).
