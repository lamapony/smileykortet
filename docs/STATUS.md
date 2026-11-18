# Smileykortet: status

_Last updated: 2026-11-18_

## Live verification log (2026-11-18, Europe/Copenhagen)

| What | URL | HTTP | Result |
|---|---|---|---|
| Dump, XML | https://pub.fvst.dk/publikationer/Smileydata.xml | 200 | 59,932,191 bytes, Last-Modified Wed, 18 Nov 2026 13:03:28 GMT, 58,909 rows, 21 fields |
| Dump, Excel | https://pub.fvst.dk/publikationer/Smileydata.xlsx | 200 | 7,018,361 bytes, same Last-Modified, same 21 columns and 58,909 rows |
| Download page + terms | https://www.findsmiley.dk/om-smiley/statistik-og-data/hent-smileydata | 200 | Terms quoted in docs/DATA.md |
| Result wording | https://www.findsmiley.dk/om-smiley/det-betyder-ikonerne | 200 | Codes 1-4 wording, retail 3-smiley wording |
| Smiley symbol rules | https://www.findsmiley.dk/om-smiley/vejledning-til-virksomheder/saadan-henter-du-smileysymboler | 200 | Rules for businesses; we use no symbols |
| Scale change, elite removed | https://www.findsmiley.dk/om-smiley | 200 | "Elitesmiley'en udgik" |
| Appeals | https://www.foedevarestyrelsen.dk/om-os/kontakt-foedevarestyrelsen/klage-og-whistleblower/klage-som-virksomhed/klage-over-foedevarestyrelsens-afgoerelser | 200 | Quoted in docs/DATA.md |
| Reuse terms (general) | https://digst.dk/data/videreanvendelse-af-offentlige-data/ | 200 | No named licence |
| Publication rules | https://www.retsinformation.dk/eli/lta/2024/1225 | 200 | § 18-20 quoted in docs/DATA.md |

No prep note existed (`grok-prep/out/sm-data.md` missing). Differences between the product memo and live data:

- **No elite field** in the dump (memo listed "elite status"). The elite smiley was abolished (1 January 2022 per FVST).
- Retail units now show **three** smileys on findsmiley.dk, not four; the dump still carries codes 1-4. We show the
  code's official text, not a smiley.
- Dates are **MM/DD/YYYY** (US order), not ISO; parsed strictly, any other format fails the fetch.
- Update frequency ("daily", "multiple times daily") is not stated by the publisher; unverified.
- Reklamebeskyttelse share: 23,732 of 58,909 = 40 % (memo said ~40 %: confirmed).
- There is no canteen code; canteens are identified by name (1,125 units). See docs/DATA.md.

## Done

- Scaffold mirroring the Lønspænd blueprint (Next.js 15 static export, React 19, TS strict, Tailwind 4, ESLint 9,
  Vitest, Playwright + axe, same npm script names), `public/_headers` with a `'self'`-only CSP, `scripts/serve-out.mjs`.
- `npm run data`: streams the XML with `sax`, normalises to typed records (`src/lib/smiley-core.mjs`), writes 959
  postcode shards, industries, postcodes, chains (297), recent remarks (502), canteen summary (1,125) and the manifest.
  Raw dump gitignored. ~16 s.
- `npm run data:check`, `npm run data:build` (1,258 client files, 11.9 MB, largest 197 KB).
- Lib with unit tests (43 tests) on a 43-row real fixture: parsing, compact row round trip, labels, rollup maths,
  recency window, search with Danish letters and accents, client data equals committed data, size budgets, sitemap size.
- Screens: `/` (postcode or town search, name filter, chain picker, quick picks), `/postnummer/[nr]` (958 static
  pages), `/kaeder`, `/kaede/[cvr]` (297 static pages), `/kantiner`, `/seneste`, `/metode`, 404.
- SEO: unique titles/descriptions, canonical from `SITE_URL`, sitemap (1,260 URLs, below the 5,000 split threshold),
  robots `noindex` until a real domain is configured, static OG image, `lang="da"`.
- CI (`ci.yml`) and weekly/manual `data-refresh.yml` that opens a PR with a change summary (`scripts/data-changes.mjs`).
- E2E (27 tests): postcode search at 375 px, error state, hash restore, chain pages, canteens, latest remarks, method
  page, 30-unit audit against `data/units`, axe on 8 pages + dark mode, reflow at 320/375 px with tap targets,
  privacy (no non-local request, typed text never sent or stored), static pages, headers, titles, "Data hentet" and
  source line on every page with figures.

## Known limits

- Static snapshot: results can change after the fetch; every result shows the fetch date and the file's Last-Modified.
  Rebuild cadence is whatever is merged from the weekly refresh PR (no daily auto-rebuild, by scope).
- Canteen rule is name-based and misses canteens without "kantine" in the name.
- Chain label is derived from the most common first words of unit names (no company name in the dump).
- Postcode pages render the first 25 units statically; the rest load from `/data/pc/<nr>.json` in the browser.
- Dev-dependency advisories reported by `npm audit` (vitest/vite/next transitive tooling, same as the blueprint); none in
  runtime code and none in the XML parser.

## Next (out of scope for this track)

- English version; share-card image generator; LinkedIn/Reddit post drafts.
- Domain, Cloudflare Pages project, DNS, analytics decision (Dima).
- Alerts, maps, history beyond four results, per-unit pages (all out of scope).
