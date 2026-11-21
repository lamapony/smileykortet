# Smileykortet: status

_Last updated: 2026-11-21 (v2 round 2)_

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
- Build: 1,266 static pages in about 11 s locally; CI run about 3 to 4 minutes. `out/` is 3,814 files (about 216 MB on disk,
  largest HTML 264 KB), within Cloudflare Pages limits (20,000 files, 25 MB per file).
- E2E (27 tests): postcode search at 375 px, error state, hash restore, chain pages, canteens, latest remarks, method
  page, 30-unit audit against `data/units`, axe on 8 pages + dark mode, reflow at 320/375 px with tap targets,
  privacy (no non-local request, typed text never sent or stored), static pages, headers, titles, "Data hentet" and
  source line on every page with figures.

## Review fixes (2026-11-18, second-opinion review of #1)

- Postcode distributions got an undefined total (`postcodes.json` has `units`, no `total`): bar widths and "I alt" were
  NaN. Now `postcodeDist()`; `PostcodeEntry` no longer claims a `total`, so the old call fails typecheck.
- Retail (`Detail`) units with code 2 or 3 show "Resultatkode N" and "Ordlyden står i kontrolrapporten"; the numbered
  wording is FVST's wholesale list. Codes 1 and 4 read the same on both scales. Client files carry Virksomhedstype.
- `UnitList` ignores responses for an earlier source; chain name sort fixed (first click A-Z); `predev` builds
  `public/data`; the dump tag check covers all four result/date positions; chain files compared by unit ID sets.
- Unit tests 55, e2e 31 (4 new regression tests, each confirmed failing against the old behaviour).

## Review fixes, round 2 (2026-11-18, second-opinion review of #2)

- Client data is written to `public/data/<snapshot id>/` (digits of `fetchedAt`) and `public/data/` is emptied on every
  build, so a deploy holds one snapshot. A tab opened on an older snapshot gets 404 for files it has not loaded yet and
  shows "Data er blevet opdateret ... Genindlæs siden", never rows from another fetch. (`?v=` alone did not pin the payload.)
- Distributions (home, postcode, chain, canteens) label codes 2 and 3 "Resultatkode 2/3" unless every counted unit is
  wholesale (8 chains and 16 small postcodes are), then the numbered wording. `/metode` and docs/DATA.md say so.
- Tests: a jsdom component test drives `UnitList` itself (A then B, B answers first, late success/failure for A); the
  retail e2e covers code 3 and its report note. Unit tests 65, e2e 33.

## Ship polish (2026-11-19)

- CSS cascade: element defaults (`a`, `body`, focus ring, headings) were unlayered and beat every Tailwind layer, so
  `text-ink` on the header wordmark and nav lost (they rendered petrol). Now in `@layer base`; the `!important`
  workarounds are gone. Computed colours of every link and button on 8 pages, light and dark, diffed before/after: only
  the 5 header links changed. E2E regression test (light + dark).
- Home and unit rows polished in 2 design rounds (critic 6.4, 7.6, 8.3): one action line per row (report link +
  "Tidligere"), rows about 151 to 125 px at 1440 and 222 to 199 px at 375; result 1 outline only; earlier results show
  glyph + text; quick picks in an even grid; side column 400px; postcode summary column sticky. impeccable `detect`:
  0 findings on `/` and `/postnummer/2200`. Unit tests 65, e2e 36.

## Design loop (2 rounds, limit reached)

| Screen | Round 1 | Round 2 | After round-2 fixes (score only) |
|---|---|---|---|
| `/` | 6.8 | 7.9 | 8.3 |
| `/kaede/35954716` | 6.0 | 7.2 | 8.2 |

Screenshots (gitignored, local): `.orchestra/shots/r1-before/` (as first built), `.orchestra/shots/r1-after/`,
`.orchestra/shots/r2-after/` (final). impeccable `detect` on the served pages: the side-rule result block and long text
lines were fixed; no other findings on computed styles. axe: 0 violations of any severity on 9 checked states.

Open design defects (not fixed, 2-round limit):
- Desktop rows: about 40 px of space between the meta block and the report link; the link could sit in the left column at >= 1024 px.
- Home sidebar distribution is narrow at 1440 px: the result 4 label wraps to several lines.
- Home desktop zero state: left column ends well above the sidebar.
- 375 px: "Tidligere (n)" beside industry names that wrap to two lines looks ragged.
- Chain page on phones is long (about 8,500 px); a jump link to "Efter branche" under the distribution would help.
- Industry table names wrap to three lines in the 420 px desktop column; "af 696" could read "n = 696".

## Redesign round 1 (2026-11-21)

Audit, improvements and top design issues; details and per-page critic scores in docs/redesign/ROUNDS.md (average 7.0 ->
8.5 over 4 critic passes), inventory in docs/redesign/INVENTORY.md, reference in docs/redesign/REFERENCE.md. Fixed: town
search with no match did nothing; 404 claimed the home canonical; subpages carried the home Twitter card; CLS 0.28 on
/seneste; developer copy on /metode. Added: data age and footer data stamp, current nav section, sitemap lastmod, no-JS
quick picks, postcode summary on home, chain share bars, latest-remarks select. Unit tests 68, e2e 47.

## Redesign round 2 (2026-11-21)

Core flow: the home search, suggestions and quick picks now open the postcode page, the one result screen. Old
`#postnummer=` links redirect. On the postcode page the list comes right after the distribution (beside it from 1024px),
the distribution leads with a sentence, and an industry select sits beside the name filter. Rows size to their list.
Critic average 6.7 -> 7.7 over 5 passes (docs/redesign/ROUNDS.md). Nothing dropped (INVENTORY.md, R2 column).
Unit tests 68, e2e 55.

## Redesign round 3 (2026-11-21)

Secondary pages, consistency and accessibility. One distribution pattern everywhere; chain industries and canteen areas
as share rows; /kantiner on the chain-page layout; /kaeder pages by 25 with a name/CVR filter; /seneste per-code counts,
weekday day headings and page range; /metode contents list. Accessibility: links underlined (WCAG 1.4.1), muted text at
7:1, forced-colours bars and pressed state, no disabled submit, reduced motion verified by test. Critic average 6.6 -> 7.5
(docs/redesign/ROUNDS.md). Nothing dropped (INVENTORY.md, R3 column). Unit tests 68, e2e 66.

## Redesign v2 round 1 (2026-11-21)

Task-first structure (docs/redesign/TASKS.md, DESIGN.md, REFERENCE.md with five live references, ROUNDS.md). Two layout
variants walked against the tasks; "finder first" won 19 to 15. One result-page pattern on postcode, chain and canteen
pages (answer and country line in the header, finder next, evidence column); home tool first with "Andre indgange"; no
layout shift while typing; typed chain names route to the chain. Task scores 14 -> 19 of 24 at 375, 17 -> 22 at 1440.
Nothing dropped (INVENTORY.md, v2 round 1 section). Unit tests 68, e2e 72. Lighthouse `/` 0.99 / 1 / 1, CLS 0.

## Redesign v2 round 2 (2026-11-21)

Review and fix round: five read-only checkers, one fix pass, polish pipeline. Chain labels no longer borrow third-party
names (CVR number when no name covers 30 % of the units). No sideways scroll at 200 % text. Every list works without
JavaScript for its first 25 rows. Focus is kept after paging and toggles. `/seneste` uses the result-page pattern and keeps
the area in the address. `/kaeder` has a "Hele landet" reference row. Task scores 20/23 of 24 (375/1440). Unit tests 68,
e2e 87. Lighthouse `/` 0.99 / 1 / 1, CLS 0. Details in docs/redesign/ROUNDS.md.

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
