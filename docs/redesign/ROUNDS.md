# Smileykortet: redesign rounds

Each round: screenshots of every key page at 375, 768 and 1440 (`node scripts/screenshots.mjs <round>/<tag>`, saved
under `.orchestra/shots/`, not committed), a critic pass by a separate subagent acting as a strict senior product designer
(scores 1-10 on hierarchy, typography, spacing, colour, mobile, trust/clarity of numbers), then fixes for the top issues.
Each pass used a new critic with no memory of earlier scores, except that pass 2 was shown the pass 1 numbers and told
not to anchor on them.

## Round 1 (21.11.2026): audit, improvements, top design issues

Base: `main` at 05ff131 (MVP plus ship polish, logo, review fixes).

### Scores per page (overall)

| Page | Before (pass 1) | Pass 2 | Pass 3 | Pass 4 (final) |
|---|---|---|---|---|
| `/` | 7.5 | 7.8 | 8.4 | 8.6 |
| `/` with 2200 chosen | 6.8 | 7.3 | 8.0 | 7.8 * |
| `/postnummer/2200` | 7.3 | 7.8 | 8.4 | 8.7 |
| `/kaeder` | 6.3 | 6.8 | 8.2 | 8.4 |
| `/kaede/35954716` | 7.1 | 7.4 | 7.9 | 8.6 |
| `/kantiner` | 7.0 | 7.4 | 8.1 | 8.3 |
| `/seneste` | 6.7 | 7.2 | 8.4 | 8.7 |
| `/metode` | 7.2 | 7.7 | 8.2 | 8.6 |
| 404 | 7.3 | 7.5 | 8.4 | 8.6 |
| **Average** | **7.0** | **7.4** | **8.2** | **8.5** |

\* Pass 4 marked this page down for two bugs, both fixed after scoring and not re-scored (the 4-pass limit was reached).
The national table was still visible beside the 2200 list at 768 and 1440: a `grid` utility beat the hide rule. Two
links on the page went to the same postcode page. A test now asserts that the table is hidden.

Screenshots: `.orchestra/shots/r1/before/` (pass 1), `.orchestra/shots/r1/after-1/` (pass 2), `.orchestra/shots/r1/after/`
(passes 3 and 4, and the final state).

### What changed

Bugs and gaps (audit):
- Home: pressing "Vis" for a town that matched nothing did nothing at all. It now says so.
- 404: inherited the home title and `canonical: /`. It now has its own title, no canonical, `noindex`, and links to every section.
- Every subpage inherited the home Twitter card (title "Smileykortet" with the home description). The new
  `pageMeta()` sets the title, description, canonical, OG and Twitter card together.
- `/kaeder` bars (new in this round, caught by pass 2): the bar was drawn over all units, but the share counts only units
  with a result. Bars now use the same base as the "x % af n" next to them.
- `/seneste`: Lighthouse CLS was 0.28, because the footer jumped when the client-side feed loaded. Space is now reserved while
  it loads, giving CLS 0 and performance 0.85 -> 0.99.
- `/metode`: the refresh copy showed a developer command in monospace (`npm run data`). It is now plain Danish.
- Sitemap: `lastmod` is now the data fetch date.

Freshness and orientation:
- The full source line shows the data age after hydration ("for 3 dage siden"). The footer carries the fetch time on every page.
- The header marks the current section (`aria-current`; a chain page counts as "Kæder").
- The footer sits at the bottom on short pages.

Design (critic top issues):
- One left page edge: narrow pages are no longer centred, so content no longer jumps 200px between nav items. One 40rem
  measure for forms, lists, distributions and source lines; running text capped at 60ch, with `text-wrap: pretty`.
- `/kaeder`: each chain row has the name, a right-aligned tabular share ("99,0 % af 1.007") and a 4px share bar, with
  remarks spelled out ("9 med kode 2, 1 med kode 4"). Shorter intro and one-row sort buttons; a short source line under the intro.
- `/seneste`: a native select with counts replaces the ten chips that filled the first phone screen. Rows have the same
  anatomy as unit rows. Day headings show counts, 25 per page as elsewhere, and a short source line under the intro.
- `/` with a postcode: a summary line with a share bar above the list. The national figures beside it are hidden.
  Quick picks are real links, so they work without JS.
- `/postnummer/<nr>`: the 5 newest remarks, the rest behind "Vis alle n med anmærkning". This is a native `<details>`,
  and all rows stay in the HTML.
- Source lines: one hairline, not two, when they follow a hairlined list. Short source lines for repeated blocks on `/kantiner`.
- `/metode`: the retail code paragraph is now a three-row key/value list. The `dl` groups label and value, and the
  side rule became a hairline list.
- Result 3 tint is more orange (`#fde3cc`), so it no longer reads as result 4 pink.
- Industry table: one-line "98,9 % af 696", headers spelled out, and a missing share shows as "–" with screen-reader text.

### Checks at the end of round 1

- Lint, typecheck: clean. Unit tests 68 (3 new), e2e 47 (11 new in `tests/e2e/round1.spec.ts`, 2 updated). axe: 0
  violations on the 8 checked pages and dark mode (existing e2e).
- `npx impeccable detect` on the served pages: 0 findings on `/`, `/postnummer/2200`, `/kaeder`, `/kantiner`, `/seneste`,
  `/metode` (it flagged line length before the 60ch cap). It still flags `first-viewport-column-overflow` on `/kaede/<cvr>`:
  the long unit list sits beside a shorter summary column. That layout is deliberate; see open issues.
- Lighthouse (mobile, local `out/`): `/`, `/postnummer/2200`, `/kaeder`, `/seneste` at 0.99 performance, 1 accessibility,
  1 best practices. SEO is 0.66 in the default build only because of the deliberate `noindex` (no real domain yet). A build
  with `NEXT_PUBLIC_SITE_URL` set gives SEO 1 on all four.
- No horizontal overflow at 320, 375, 768 or 1440 on any page.
- Inventory re-checked: no feature, figure or source line dropped (see INVENTORY.md, R1 column).

### Open for round 2

- Chain labels made only of a stop word ("The", "Den" for 6 CVRs) come from the pipeline (`smiley-core.mjs`). Fixing
  them needs a data rebuild.
- The latest-remarks feed file has no industry, so feed rows cannot show the industry line that unit rows have (pipeline).
- Chain page at >= 1024px: the summary column (distribution and industry table) ends long before the unit list. The
  industry names wrap to 2-3 lines in the 420px column.
- Code 4's official wording is four bold lines in the result block. Consider weight 400 for long wording.
- Home before a search shows "Data hentet" three times in one screen (search block, national block, footer).
- `/metode`: "Resultattekster 1 til 4" under "Egne valg" repeats the result key above it.
- `/kantiner` area labels read "Postnr. 1000-1999". "Postnummer" would be clearer (tests and the feed status use the same label).
