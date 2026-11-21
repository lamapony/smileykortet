# Smileykortet

Static, Danish, phone-first explorer of Fødevarestyrelsen's open smiley (food inspection) data. Adds three views the
official single-unit lookup (findsmiley.dk) does not have: a chain/CVR rollup, a latest-remarks feed, and a canteen
slice. Every unit links to its official report. No server, no cookies, no third-party requests.

- Product brief: [PRODUCT.md](PRODUCT.md). Design tokens: [DESIGN.md](DESIGN.md). Data research: [docs/DATA.md](docs/DATA.md).
  Status: [docs/STATUS.md](docs/STATUS.md).
- Stack: Next.js 15 App Router with static export (`out/`, Cloudflare Pages compatible), React 19, TypeScript strict,
  Tailwind 4, ESLint 9, Vitest, Playwright + axe. Node 22.

## Commands

| Command | What it does |
|---|---|
| `npm run data` | Downloads `Smileydata.xml` (60 MB, gitignored under `data/raw/`), writes committed JSON to `data/` (~16 s). `--offline` re-uses the raw file. |
| `npm run data:check` | Sanity checks on `data/`: row count within 20 % of the previous fetch, codes 1-4 only, dates valid and not in the future, every record has a report URL, no phone/email. |
| `npm run data:build` | Compacts `data/` into `public/data/<snapshot id>/` (runs before `dev`, `build` and `test`). Fails if a file is over 300 KB or the folder over 20 MB. |
| `npm run dev` / `build` / `start` | Dev server / static export to `out/` / serve `out/` on :3000 with the `_headers` rules. |
| `npm run lint`, `typecheck`, `test`, `e2e` | ESLint, `tsc`, Vitest unit tests, Playwright (375 px) incl. data audit, axe and privacy. |
| `node scripts/screenshots.mjs <tag>` | Design-loop screenshots at 375/768/1440 px into `.orchestra/shots/<tag>/` (gitignored). Redesign notes: [docs/redesign/](docs/redesign/ROUNDS.md). |

## Data layout

- `data/units/<postcode>.json`: one shard per postcode (`ukendt.json` for rows without a valid postcode), compact rows
  with a `fields` header: id, name, address, city, CVR, industry code, canteen flag, four results with dates, report URL.
- `data/industries.json`, `data/postcodes.json`, `data/chains.json` (CVR with 10+ units), `data/recent.json`
  (result 2-4 in the 30 days up to the fetch date), `data/canteens.json`, `data/manifest.json` (source, Last-Modified,
  fetch time, row counts, terms).

`SITE_URL` comes from `NEXT_PUBLIC_SITE_URL` (default `https://smileykortet.pages.dev`); robots stay `noindex` until it
is set to a real domain. There is no deploy workflow.
