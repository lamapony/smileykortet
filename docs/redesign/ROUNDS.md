# Smileykortet: redesign rounds

Each round: screenshots of every key page at 375, 768 and 1440 (`node scripts/screenshots.mjs <round>/<tag>`, saved
under `.orchestra/shots/`, not committed), a critic pass by a separate subagent acting as a strict senior product designer
(scores 1-10 on hierarchy, typography, spacing, colour, mobile, trust/clarity of numbers), then fixes for the top issues.
Each pass used a new critic with no memory of earlier scores, except that pass 2 was shown the pass 1 numbers and told
not to anchor on them.

## Round 2 (21.11.2026): core flow (home and the postcode result page)

Base: `orch/sm-redesign-r1` at 85b90f0. Scope: the core journey. A resident types a postcode or town, sees the overall
picture for that place, and finds one unit's latest result, date and official report link. Each critic pass was a new
subagent with no memory of earlier scores. It scored the three core screens at 375, 768 and 1440.

### Scores per screen (overall)

| Screen | Before (pass 1) | Pass 2 | Pass 3 | Pass 4 | Pass 5 (final) |
|---|---|---|---|---|---|
| `/` before searching | 7.5 | 8.0 | 7.8 | 7.5 | 7.7 |
| `/` with a postcode chosen (before) / with suggestions (after) | 5.7 | 7.6 | 8.0 | 7.8 | 8.0 |
| `/postnummer/2200` | 6.8 | 7.2 | 7.3 | 7.0 | 7.5 |
| **Average** | **6.7** | **7.6** | **7.7** | **7.4** | **7.7** |

The second row is a different screen before and after. Before, choosing a postcode opened a thinner copy of its list on
the home page. That state no longer exists, because choosing a postcode now opens the postcode page. Its replacement is
the suggestion state. Passes 3 to 5 moved within about ±0.5 between runs (home went 8.0, 7.8, 7.5, 7.7 with only small
changes in between), so the scores stopped improving and the round ended at the 4-iteration limit. The 9/10 target was
not reached. The open items below are what the critics kept marking down.

One bug found by pass 5 was fixed after scoring and not re-scored: the Branche select sat 24px above the name field at
>= 640px, because only the name field has a hint.

Screenshots: `.orchestra/shots/r2/before/`, `.orchestra/shots/r2/after-1/` (pass 2), `after-2/` (pass 3), `after-3/`
(pass 4), `after/` (pass 5 and the final state).

### What changed

The flow (pass 1 critic, top issue: "two places show a postcode's list, and the home one is worse"):
- One result screen. The exact postcode with "Vis", a suggestion or a quick pick opens `/postnummer/<nr>`. This is a
  real history entry, so Back returns to the search. Old `#postnummer=2200` links open the page; an unknown postcode
  stays on the search with the not-found message. The home inline list, its summary line and the rule that hid the
  national block are gone. Everything they showed is on the postcode page.
- Home: the title spans the page. Below it the search and the chain picker (ways in) sit on the left and "Hele landet"
  on the right, both starting on one line. Suggestions are hairline link rows with a line above them saying how many
  postcodes match and which one "Vis" opens. The example moved from the placeholder into hint text above the field.

The postcode page:
- Finding a unit comes first. On phones the order is distribution, all units, recent remarks. From 1024px the list
  starts at the top beside the distribution, and the remarks sit under the distribution in the left column. The jump to
  the list shows only below 1024px. A link to the remarks gives their count. "Søg et andet postnummer" sits on the
  breadcrumb line and puts the cursor in the home field.
- The answer in words: "97,2 % af de 795 enheder med et resultat havde ingen anmærkninger ved seneste kontrol. 22
  havde en anmærkning. 93 har intet offentliggjort resultat." It uses the same base and counts as the table, so it adds
  no new figure. The home national block has the same sentence at body size.
- Below 1024px the table and its notes sit behind a native toggle, "Antal og andele pr. resultat". Every figure stays
  in the HTML. From 1024px the table is always open (`::details-content`, behind `@supports`). At 375 the filter moved
  from about 1,150px to about 840px down the page.
- The unit list has a native "Branche" select with counts beside the name filter, and the button reads
  "Vis 25 flere (26–50 af 888)". Both fields have a 2px ink border, so a field no longer looks like the 1px outlined
  result block. The filter has a hint, and the status line says "Det du skriver, bliver i din browser."
- Mixed populations explain "Resultatkode 2 og 3" in one line, with the same facts as `/metode` and a link to it. This
  applies to every distribution, including chain and canteen pages.

Rows (all lists):
- Rows follow the width of their list (container query, 600px = the old 640px viewport rule), so the same row stacks in
  the 420px left column.
- Inside the result block, text and date are wrapping items: "Ingen anmærkninger  Kontrol 09.09.2026" fits on one line
  in a full-width phone block.
- Result 1's outline is now a `--rule` hairline, so codes 2 to 4 stand out.

### Checks at the end of round 2

- Lint and typecheck are clean. Unit tests: 68. e2e: 55, of which 7 are new in `tests/e2e/round2.spec.ts`. The
  search, quick-pick, hash, snapshot and a11y tests were rewritten for the new flow. axe reports 0 violations, including
  the postcode page in dark mode.
- Lighthouse (mobile, local `out/`): `/`, `/postnummer/2200`, `/kaede/35954716` and `/seneste` all score 1 on
  performance, accessibility and best practices, with CLS 0. SEO is 0.66 only because of the deliberate `noindex`; a
  build with `NEXT_PUBLIC_SITE_URL` set gives SEO 1 on `/` and `/postnummer/2200`.
- No horizontal overflow at 320, 375, 768 or 1440. Sticky postcode headers on chain pages still stick inside the new
  container.
- `npx impeccable detect`: 0 findings on `/`. On `/postnummer/2200` it flags `first-viewport-column-overflow` (the
  long list beside the shorter left column). That is the same deliberate layout as `/kaede/<cvr>` since round 1: the
  list is the content.
- Inventory re-checked (INVENTORY.md, R2 column): nothing dropped. One feature moved, the home inline list, to the page
  that already had all of it.

### Open for round 3

- On phones the filter field is still about 150px below the first screen at 375x812. Remaining options are a shorter
  source line under the distribution, or dropping the "Find en enhed" jump once the field is close.
- Data stamps: every block keeps its own source line (a product rule), and the critics keep asking for fewer. A
  consistent short format across blocks would help.
- Old inspection dates read like new ones. An aggregate line ("for n af 795 er seneste kontrol mere end 2 år gammel")
  would not rank anyone, but it needs a rule for the cut-off.
- Breadcrumb "Forside / Postnummer" points to no page. Consider "Forside / 2200 København N" or a single back link.
- Unit rows at 375 are about 175px tall. The row anatomy is a taste rule, so only the spacing can be tightened.
- Round 1 items still open: chain labels made of a stop word (pipeline), no industry in the latest-remarks feed
  (pipeline), and the label "Postnr." on `/kantiner`.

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
