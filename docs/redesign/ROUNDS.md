# Smileykortet: redesign rounds

Each round: screenshots of every key page at 375, 768 and 1440 (`node scripts/screenshots.mjs <round>/<tag>`, saved
under `.orchestra/shots/`, not committed), a critic pass by a separate subagent acting as a strict senior product designer
(scores 1-10 on hierarchy, typography, spacing, colour, mobile, trust/clarity of numbers), then fixes for the top issues.
Each pass used a new critic with no memory of earlier scores, except that pass 2 was shown the pass 1 numbers and told
not to anchor on them.

## v2 round 2 (21.11.2026): review and fix round

Base: `orch/sm-v2-r1` at de0af7d. Protocol: the review/fix shape of `~/code/orchestra-1117/design/REDESIGN_ROUND_TEMPLATE.md`.
Five read-only checker subagents ran in parallel on the built site (consistency, mobile, states, live scenario with a
keyboard-only pass, launch); the live-scenario checker also scored the tasks (before). Then one fix pass in the main
session, the polish pipeline (`baseline-ui`, `fixing-accessibility`, `fixing-motion-performance`), and a new critic
subagent for the after scores. It had not seen any earlier score. Secondary pages were in scope for every checker.

### Task scores (TASKS.md, 0-3 per task, max 24 per width)

| Task | Before 375 | Before 1440 | After 375 | After 1440 |
|---|---|---|---|---|
| T1 postcode normal? who got remarks? | 3 | 3 | 3 | 3 |
| T2 that pizza place on Jagtvej | 2 | 3 | 2 | 3 |
| T3 place name typed on `/` | 3 | 3 | 3 | 3 |
| T4 our canteen | 2 | 3 | 2 | 3 |
| T5 chains, lowest share, vs country | 2 | 3 | 2 | 2 |
| T6 remarks in my area | 2 | 3 | 3 | 3 |
| T7 source, age, code meaning | 3 | 3 | 2 | 3 |
| T8 my postcode vs the country | 3 | 3 | 3 | 3 |
| **Total** | **20** | **24** | **20** | **23** |

Totals moved by at most one point, within the noise between two critics (each was a new subagent). Two cells changed
for reasons that are real:
- **T6 at 375, 2 -> 3:** the area is now in the address (`?omraade=8`) and the page has the result-page order, so the first
  row of the chosen area is in the first screen.
- **T5 at 1440, 3 -> 2, and T7 at 375, 3 -> 2:** the after critic was stricter about two things that were the same
  before. T5: "lowest first" took two presses on "Andel". T7: `/metode#betyder` opened with the wholesale list on a phone.
  Both were fixed after scoring and not re-scored. One press on "Andel" now sorts lowest first, and `/metode#betyder`
  opens with a one-line summary plus a link to the retail note.

The task scores were already near the ceiling. Most of this round's work is in what the task rubric does not count: trust,
states, keyboard and text size. Those findings and their fixes:

| Checker | Before (found) | After |
|---|---|---|
| Launch | Chain H1s and titles named third parties: "ISS, Nordea, The" for 164 ISS units, "Kantine, Coor, Rigspolitiet", "AAU, 4050, CBS" | Label rule: distinctive first words covering 30 % of units, else "CVR 12345678" (169 named, 128 by CVR) |
| Mobile | Every page scrolled sideways at 200 % text (home 535px wide at 375) | 0px at 375 on all nine pages |
| Mobile, states | Focus hidden under sticky group headings; lost after "Vis alle" and the last "Vis 25 flere" | `scroll-margin-top`; toggle stays and flips its label; focus to the first new row |
| States | Without JavaScript: "Henter ..." forever, disabled filters, a dead pager; `/seneste` empty with a blank screen | First 25 rows, a correct status line and a noscript note on every list; no disabled control |
| States | Home: a failed index covered the quick picks on focus, with no retry; empty "Vis" pushed the page 56px | Error only after typing, with "Prøv igen"; a typed postcode still opens; empty "Vis" opens in the panel |
| Live | "Frederiksberg" opened 1800 (28 units), "København" opened 1001 (4); "pizza" routed to a chain; "8000 Aarhus" no match | Towns by unit count; the typed word must start one of a chain's own names; postcode plus town works |
| Live, states | No-match was silent for screen readers; "Ikke beregnet af 0"; "1 enheder"; "kommune" hint matched nothing | No-match in the status line; singular forms; hint "netto, matas" |
| Consistency | H1 40px on four pages, 32px on four; three link texts for `/metode#betyder`; breadcrumb on two of three result pages; a 52px select among 44px ones; sort buttons 1-2px wider when pressed | One `.h1`; "Hvad resultaterne betyder"; breadcrumbs from "Forside"; 44px; reserved bold width |
| Live, mobile | Status line grew from one line to two while typing and pushed the list 20px | Shorter status, two lines reserved on phones |

Reports (not committed): the five checker reports and both critic reports are in the session transcript; shots
`.orchestra/shots/v2-r2/before/`, `fix1/` to `fix3/`, `after/`.

### Structural changes (not polish)

- **Heading is the label:** on postcode, chain and canteen pages the H2 wraps the filter's `<label>` ("Find et sted i 2200",
  "Find en enhed", "Find en kantine"); one element instead of two, and the privacy sentence moved into the hint.
- **`/seneste` joins the result-page pattern:** answer in the header (502 with the split by code), the area select and feed
  next, an evidence column with "Efter postnummerområde" (counts per area in fixed order), "Om listen" and the full source.
  The first 25 rows are in the static HTML; the area is kept in the address.
- **`/kaeder` reference row:** "Hele landet 97,9 % af 51.979" sits above the chains in every sort, on the same scale, so
  T5's comparison is on the list itself. Chains with under 10 rated units sort after the others by share.
- **Honest chain labels** (above).

### Encoded into DESIGN.md

Rules: heading as label; breadcrumbs; jump links that are text where the target is on screen; `/seneste` pattern; first
25 rows in static HTML; focus after paging; toggles that stay; field never disabled while loading; status line behaviour;
hover; sort control; chain label rule; one `.h1`; z-index and motion inventory. Nine new named anti-patterns (Borrowed
name, Endless loading, Dead pager, Lost focus, Hidden under sticky, Mid-label hit, Smallest first, Wide word, Silent
no-match) and two new checks before every push (200 % text at 375, no-JS).

### Polish pipeline

- `baseline-ui`: no violations. No `h-screen`, no letter-spacing, no gradients or glows, no arbitrary z-index (1 and 5
  only), one 120ms transform transition with a reduced-motion opt-out. The stack rules about `cn`, Base UI and motion did
  not apply: the project uses native elements and has no animation library, and none was added.
- `fixing-accessibility`: axe 0 violations on all eight pages (existing a11y e2e). Fixes from the skill and the checkers:
  `role="alert"` on both submit errors, `aria-invalid` with a visible border, Escape closing the panel from any element in
  it, sort direction in the accessible name (`aria-label` that starts with the visible label), heading levels under group
  headings (unit names h4 under h3), focus management after paging, retry and toggles, no-match announced.
- `fixing-motion-performance`: nothing to fix. No scroll listeners, no layout reads in animation, no rAF loops; the one
  transition is on `transform`.

### Checks at the end of v2 round 2

- Lint and typecheck clean; unit tests 68; e2e 87 (15 new in `tests/e2e/v2r2.spec.ts`, 8 updated for the new labels and
  sort default). axe 0 violations on every page.
- Lighthouse (mobile, local `out/`): `/`, `/postnummer/2200`, `/seneste` and `/kaeder` all score performance 0.99,
  accessibility 1 and best practices 1, with CLS 0. SEO is 0.66 only because of the deliberate `noindex`. A build with
  `NEXT_PUBLIC_SITE_URL` set gives SEO 1 on `/`.
- No horizontal overflow at 375, 768 or 1440 on any of the 27 shots, and none at 375 with 200 % text. Typing in any
  filter moves nothing above the list (e2e and critic). No control under 44px except inline text links.
- Inventory: `.orchestra/inventory-check.mjs` found every listed element on 9 pages (see INVENTORY.md, v2-R2 section).
  Nothing dropped.

### Open after v2 round 2

- T2 at 375: after typing, the match is about 190px below the field (Branche select and status line between). With the
  phone keyboard open it is hidden. A structural option is a combined "Find" row (field and Branche on one line on phones),
  or results that open in place above the select.
- `/kaeder`: the sort is not in the address, so a sorted view cannot be linked.
- Launch decisions for Dima: who is named as the maker (footer or `/metode`); the production domain for
  `NEXT_PUBLIC_SITE_URL` (canonical, OG, sitemap and indexing all depend on it); trailing-slash behaviour on the host.
- Low: footer stamp right after the full source line at the end of result pages; nav RSC prefetch (60-110 KB per page);
  no `favicon.ico` or web manifest; the `/postnummer/<nr>` shard is fetched even when the reader never filters; "Kbh"
  as a town alias; area options carry no place names (a product rule: no invented region names).

## v2 summary (rounds 1 and 2)

v2 replaced the 1-10 beauty loop with reader tasks. Round 1 changed the structure. It compared two layouts ("finder
first" beat "answer first" 19 to 15 on the gate tasks), applied one result-page pattern, made home tool-first and put the
country on the same basis into every result header. That took the gate tasks T1-T3 from failing (T3 = 1) to passing at
both widths, and the task totals from 14/17 to 19/22. Round 2 ran five independent checkers over every page and fixed what
the rubric cannot see. A chain heading had named the wrong company. Text at 200 % scrolled sideways. Pages without
JavaScript stalled. Keyboard focus got lost. Town search put the smallest postcode first. Round 2 also extended the
pattern to `/seneste` and added a country reference row to `/kaeder`. Task totals ended at 20/23 of 24 (375/1440), and
every task now scores 2 or more at both widths.

What made the difference, compared with the visual rounds 1-3: a fixed task rubric instead of a taste score, a structural
variant test instead of retuning, and recurring complaints written into DESIGN.md as named anti-patterns, so the next
round starts from the rules instead of rediscovering them.

## v2 round 1 (21.11.2026): task-first structure

Base: `orch/sm-redesign-r3` at 08311d1. Protocol: `~/code/orchestra-1117/design/REDESIGN_ROUND_TEMPLATE.md` (task-first).
The 1-10 beauty score is retired: every critic scored the reader tasks in `docs/redesign/TASKS.md` (T1-T8, 0-3 each,
max 24 per width) on Playwright shots and a live build, walking each task with Playwright at 375 x 812 and 1440 x 900.
Three critics, each a new subagent: baseline, variant walk, after (the after critic saw no earlier report).

### Task scores

| Task | Before 375 | Before 1440 | After 375 | After 1440 |
|---|---|---|---|---|
| T1 postcode normal? who got remarks? | 3 | 3 | 3 | 3 |
| T2 that pizza place on Jagtvej | 2 | 3 | 2 | 3 |
| T3 place name typed on `/` | **1** | **1** | 3 | 3 |
| T4 our canteen | 2 | 3 | 2 | 3 |
| T5 chains, lowest share, vs country | 1 | 1 | 2 | 2 |
| T6 remarks in the Aarhus area | 2 | 2 | 2 | 3 |
| T7 source, age, code meaning | 2 | 3 | 2 | 2 |
| T8 my postcode vs the country | 1 | 1 | 3 | 3 |
| **Total (max 24)** | **14** | **17** | **19** | **22** |

Before, no page could pass: T3 (a gate task) scored 1. After, T1-T3 are all at 2 or above at both widths. T7 at 1440 went
3 -> 2 because the code note moved from the left column into the evidence column; a "Hvad koderne betyder" link on the
country line was added after scoring (not re-scored), with five other post-score fixes listed below.

Reports (not committed): `.orchestra/critic-v2-r1-before.md`, `.orchestra/critic-v2-r1-variants.md`,
`.orchestra/critic-v2-r1-after.md`. Shots: `.orchestra/shots/v2-r1/before/`, `variant-a/`, `variant-b/`, `after/`.

### Two layout variants (home and the postcode page), chosen by the task walk

| | Variant A "finder first" (chosen) | Variant B "report, answer first" |
|---|---|---|
| Home | Tool first: H1, search, quick picks, then "Andre indgange" (chain picker, Seneste, Kantiner with one live figure each); national figures in the right column | The national finding is the H1 ("97,9 % havde ingen anmærkninger"), bar and table, then "Se dit postnummer", then ways in; one column |
| Postcode page | Answer sentence, bar and country line in the header; the finder right after it; an evidence column (recent remarks, comparison, table) on the right from the top at 1024px, after the list on phones | One 44rem column in question order: distribution and comparison, recent remarks, then the finder; "På denne side" contents on the right |
| T1 / T2 / T3 / T8 at 375 | 3 / 2 / 2 / 1 | 2 / 1 / 2 / 2 |
| T1 / T2 / T3 / T8 at 1440 | 3 / 3 / 3 / 2 | 2 / 2 / 2 / 2 |
| Sum (8 cells) | **19** | **15** (baseline 15) |
| Decisive y | Filter 649 (375), 504 (1440) | Filter 2599 (375), 2076 (1440); home field at 893 at 1440, below the fold |

A won because it is the only variant with T1-T3 at 2 or more at both widths, and the decisive element for each task is in
its first viewport. B won only T8, which A then fixed without changing layout (the country line in the header). Four of
the five references open with the control, not a national figure (REFERENCE.md), and B's home opened with a headline no
task asks for. B's code stayed on a local branch; its shots are in `variant-b/`.

### What changed

- **One result-page pattern** on `/postnummer/<nr>`, `/kaede/<cvr>` and `/kantiner` (`.result-grid`): header with the
  place, a count line, the answer (sentence, bar, "Hele landet til sammenligning: 97,9 % af 51.979"), a jump link and a
  short source line. The finder comes right after it. The evidence column (recent remarks or the breakdown, "Sammenlignet
  med hele landet" as two share rows on one scale, the open count table, the full source line) runs down the right from
  the top at 1024px and follows the list on phones. Long notes (canteen rule, chain label) moved to the evidence column in
  the same words, so the filter is in the first phone screen (y 729 / 757 / 674 at 375; was 896 on the postcode page).
- **Home:** tool first, with "Andre indgange" giving Seneste and Kantiner a way in with one live figure each (the brief's
  three unique views were only in the nav before). Typing never moves the page: matches and messages open in a panel over
  the quick picks (the critic measured +265px at 375 before). A typed place name says what the field takes and how to get
  to a place; a typed chain name ("Lagkagehuset") links to the chain and "Vis" opens it. Escape clears; one polite live
  announcement; an empty "Vis" says what is missing.
- **Language:** the recent-remarks link says how it relates to the sentence ("13 af de 22 med anmærkning fik den de seneste
  30 dage"); list headings "Find et sted i 2200" and "Find en kantine"; filter hints per page ("Navn, vej eller begge:
  “pizza jagtvej”").
- **Secondary:** `/seneste` status line splits the chosen area by code and the header counts say "Hele landet"; `/kaeder`
  sorts chains without a share last in both directions.

Post-score fixes (not re-scored): chain label note moved (filter 829 -> 757 at 375), the share sort, empty "Vis", the
code link on the country line, the `/seneste` label, the canteen/chain no-match text.

### Encoded into DESIGN.md

`docs/redesign/DESIGN.md` is new: reader job and order of goals, composition rules per page type (home tool first,
one result-page pattern), tokens, components (Answer, CountryLine, CompareNational, `.pc-panel`), data-honesty rules,
"Reject generated-design reflexes", twelve named anti-patterns mined from rounds 1-3 (Evidence before finder, Jumping
search, Dead-end search, Lonely number, ...) and the checks to run before every push. CLAUDE.md `## taste` points to it.

### Checks at the end of v2 round 1

- Lint and typecheck clean; unit tests 68; e2e 72 (6 new in `tests/e2e/v2r1.spec.ts`, 3 rewritten for the new order).
  axe: 0 violations on the existing a11y e2e pages, including dark mode. CI green on the PR.
- Lighthouse (mobile, local `out/`): `/` and `/postnummer/2200` performance 0.99, accessibility 1, best practices 1,
  CLS 0. SEO 0.66 only because of the deliberate `noindex`; a build with `NEXT_PUBLIC_SITE_URL` set gives 1.
- No horizontal overflow at 375, 768 or 1440 on any of the 27 shots. No layout shift when typing on `/` (e2e) or opening
  toggles (critic).
- Inventory re-checked by script against the built site (every listed selector present on 7 pages); nothing dropped.

### Open for v2 round 2

- T2 at 375: after typing, the matching row is about 260px below the field (the Branche select sits between them).
- At 375 the recent remark names and the comparison rows come after the 25-row list (reachable by the jump link). A
  country bar on the same scale in the header would make T8 geometric, not only textual.
- `/seneste`: the area choice is not kept in the URL; the bold header line stays national.
- `/kaeder`: the resting "Andel" button shows no direction; the list has no national reference line.
- A national name index (search a place by name from `/`, as findsmiley.dk, FSA and ABCEats do) needs a new data file
  (about 3 MB raw for 58.909 names and addresses); a data and performance decision, not a layout patch.
- Polish pipeline (`baseline-ui`, `fixing-accessibility`, `fixing-motion-performance`) and the five read-only checkers
  are the v2-r2 review round.

## Summary of all rounds

| Round | Scope | Pages scored | Before | After | Passes |
|---|---|---|---|---|---|
| 1 | Audit, bugs, top design issues | all 9 | 7.0 | 8.5 | 4 |
| 2 | Core flow (home, suggestions, postcode page) | 3 core screens | 6.7 | 7.7 | 5 |
| 3 | Secondary pages, consistency, accessibility | all 9 | 6.6 | 7.4 (7.5 in pass 4) | 5 |
| v2-1 | Task-first structure (task rubric, not 1-10) | T1-T8 at 375 / 1440 | 14 / 17 of 24 | 19 / 22 of 24 | 3 critics |
| v2-2 | Review and fix (five checkers, polish pipeline) | T1-T8 at 375 / 1440 | 20 / 24 of 24 | 20 / 23 of 24 | 5 checkers + 1 critic |

Each round's first pass was a new critic who had never seen the product, with a stricter brief each round. So a round's
"before" is lower than the previous round's "after" even where nothing changed: R3 pass 1 scored the R2 end state at 6.6
across all nine pages. Between critics, scores for the same screens move by about ±0.5. The 8.5 target was reached only
in round 1, under the gentlest brief. Rounds 2 and 3 stopped when the scores stopped improving, at the iteration limit.

## Round 3 (21.11.2026): secondary pages, consistency and accessibility

Base: `orch/sm-redesign-r2` at 27203f0. Scope: `/kaeder`, `/kaede/<cvr>`, `/kantiner`, `/seneste`, `/metode` and 404,
one consistency pass across all pages, and accessibility (contrast, focus, forced colours, reduced motion), plus a
performance re-check. Every pass was a new critic subagent with the same written brief (`.orchestra/critic-brief.md`, not
committed). It scored all nine screens at 375, 768 and 1440 and had no memory of earlier scores. From pass 3 on, the
brief named the known pipeline limits (chain labels, no industry in the feed) so they were not counted twice. From pass
4 on, it also named the fixed product rules (percentages with n, postcode groups on chain pages).

### Scores per page (overall)

| Page | Before (pass 1) | Pass 2 | Pass 3 | Pass 4 | Pass 5 (final) |
|---|---|---|---|---|---|
| `/` | 7 | 7 | 7.5 | 7.5 | 7.5 |
| `/` typing "Aarhus" | 7 | 8 | 8 | 8 | 8 |
| `/postnummer/2200` | 7 | 7 | 7.5 | 7.5 | 7.5 |
| `/kaeder` | 5 | 6 | 7 | 7 | 7 |
| `/kaede/35954716` | 6 | 7 | 6.5 | 7.5 | 7 |
| `/kantiner` | 6 | 6 | 6.5 | 7.5 | 7 |
| `/seneste` | 7 | 7 | 7 | 7 | 7 |
| `/metode` | 7 | 8 | 8 | 7.5 | 8 |
| 404 | 7 | 7 | 7 | 8 | 8 |
| **Average** | **6.6** | **7.0** | **7.2** | **7.5** | **7.4** |

The biggest gains were on the weakest pages: `/kaeder` 5 -> 7, `/kantiner` 6 -> 7, `/kaede` 6 -> 7. Pass 5 was 0.1 below
pass 4, within critic noise, so the round ended at the 4-iteration limit. Three items from pass 5 were fixed after scoring
and not re-scored: the body-size definitions on `/kaeder`, `/kantiner` and `/kaede` are muted again, so they no longer
outrank the lead; jump links to "Efter postnummerområde" and "Efter branche" show below 1024px; and the area caption is a
sentence, not "=".

Screenshots: `.orchestra/shots/r3/before/` (pass 1), `after-1/` (pass 2), `after-2/` (pass 3), `after-3/` (pass 4),
`after/` (pass 5 and the final state). Forced colours and dark mode: `.orchestra/shots/r3/a11y-before/` and `a11y-after/`.

### What changed

Consistency (pass 1 critic, top issue: "the same component is done three ways"):
- One distribution pattern on home, postcode, chain and canteen pages: the sentence, the bar, and the table behind
  "Antal og andele pr. resultat" below 1024px. Since pass 4 the sentence splits the remarks by code, as chain rows do:
  "10 havde en anmærkning (9 med kode 2, 1 med kode 4)". A fine or a police report is no longer folded into
  "en anmærkning". Bar segments are at least 6px (no result 8px), so tiny shares no longer show as a stray "(".
- Breakdowns are share rows (`ShareRows`) with the `/kaeder` row anatomy: name, share right ("98,9 % af 696"), a 4px bar
  and counts. Chain industries were a 4-column table that hyphenated almost every label at 375. Canteen areas were a
  similar list with different wording. Same figures as before: units, share with n, remarks, no result.
- `/kantiner` uses the chain-page layout: distribution and areas on the left from 1024px, the list on the right from the
  top. On phones the order is distribution, list, then areas. The heading reads "Seneste kontrolresultat" (it said "Hele
  landet", which means all units on home), and the list is "Alle kantiner".
- Source lines follow one rule: a short line under each block and the full line once per page. This also fixed a CLS
  regression from pass 2: the full line gains "(for n dage siden)" after hydration, and on `/kantiner` it had moved into
  the first screen (CLS 0.022, now 0).
- Group headings on chain pages (postcodes) and on `/seneste` (days) share one style at body size: the label in ink, the
  count small. Day headings read "Onsdag 18.11.2026" (the 18.11.2026 format; "18. november 2026" before). The long date
  stays the group's accessible name.
- One submit style (filled petrol, "Vis" and "Åbn"), one toggle style (segmented sort control), one link-list style
  (hairline rows on 404 and the `/metode` contents). The pressed sort button used to be the same filled petrol as "Vis".
- Filter labels: "Filtrer på navn, firma eller adresse" on `/kantiner` (was "Søg på ..."). The "Branche" select has its
  own hint, so the two labels line up. Area labels read "Postnumre 1000–1999" (was "Postnr. 1000-1999"), and ranges use
  an en dash everywhere.

Secondary pages:
- `/kaeder`: 25 rows at a time with "Vis 25 flere (26–50 af 297)" (it was 297 rows, 35.761px on a phone). Added a
  "Filtrer på navn eller CVR-nummer" field, a status line that names the order ("flest enheder først") and an empty
  state. The static HTML still lists all 297 chains (no-JS test). The arrow glyph on the sort button is gone, because the
  direction is in the status line.
- `/seneste`: counts per code under the lead ("Kode 2: 436, kode 3: 12 og kode 4: 54"); "Vis 25 flere (26–50 af 502)";
  one note instead of two.
- `/metode`: a "På denne side" contents list (5 sections).
- 404: adds "Data og metode" to the links.
- Home: the chain picker shows unit counts in Danish format (it showed "1072").

Accessibility:
- Links: Tailwind's preflight removed every underline, so links in source lines, notes and the footer were marked by
  colour alone. Petrol next to muted grey is about 1.4:1 (WCAG 1.4.1). Body links are underlined again; the header nav
  and the wordmark opt out. The fault was found by the pass 3 critic.
- Contrast: `--muted` `#4f5b59` -> `#4a5654` (6.5 -> 7.0:1 on paper, 7.6:1 on surface), so DESIGN.md's ">= 7:1" is true.
  Every token pair was re-measured in light and dark mode: all text is at least 6:1 and every result tone at least 6.1:1
  on its tint.
- Forced colours (Windows contrast themes): bar segments, the pressed sort button and the mark disappeared or lost
  contrast, because the browser drops backgrounds and box shadows. They now use system colours (CanvasText, Highlight,
  SelectedItem, LinkText).
- No disabled submit: "Åbn" with no chain chosen says "Vælg en kæde på listen først.", moves focus to the select and sets
  `aria-invalid` (GOV.UK).
- Focus: tabbed through the first 14 stops on `/`, `/postnummer/2200` and `/kaeder`. Each stop shows the 3px petrol ring.
- Reduced motion: the only transition (the "Tidligere" chevron) is off; a test asserts that no transition or animation
  runs under `prefers-reduced-motion: reduce`.
- `dd` and `li` get `text-wrap: pretty`, which removed impeccable's single-word line on `/metode`.

### Checks at the end of round 3

- Lint and typecheck are clean. Unit tests: 68. e2e: 66, of which 11 are new in `tests/e2e/round3.spec.ts` (chain
  paging, filter and no-JS list, the distribution toggle on chain, canteen and home pages, share rows, `/seneste`
  headings, range and counts, `/metode` contents, forced colours, reduced motion, the chain picker error, underlined
  links). axe reports 0 serious violations on all 8 pages and in dark mode.
- Lighthouse (mobile, local `out/`): `/`, `/postnummer/2200`, `/kaeder`, `/kaede/35954716`, `/kantiner`, `/seneste` and
  `/metode` score 0.98–0.99 on performance, 1 on accessibility and 1 on best practices, with CLS 0. Desktop (checked on `/`, `/kaede/35954716` and `/kantiner`) scores 1 on performance.
  SEO is 0.66 only because of the deliberate `noindex`; a build with `NEXT_PUBLIC_SITE_URL` set gives SEO 1 on `/`,
  `/kaeder` and `/kantiner`.
- No horizontal overflow at 320, 375, 768 or 1440 on any page.
- `npx impeccable detect`: 0 findings on `/`, `/kaeder`, `/seneste` and `/metode`. It flags
  `first-viewport-column-overflow` on `/kaede/<cvr>` and now on `/kantiner`. This is the deliberate chain-page layout,
  where the list is the content beside a shorter summary column.
- Inventory re-checked (INVENTORY.md, R3 column): nothing dropped. The industry table became share rows with the same
  figures. Every source line is still there; only short and full swapped places on home, chain and canteen pages.

### Open after round 3

- Pipeline: chain labels made of stop words or near-duplicates ("The", "De", "Circle, Cicrle"), and the latest-remarks
  feed has no industry, so remark rows cannot show an industry line or "Tidligere".
- Control heights: the home search and the `/seneste` select are 52px, while list filters and the chain picker are 44px.
- "No result" has several wordings ("Intet kontrolresultat offentliggjort", "Uden resultat", "Ikke beregnet", "–").
  A single term needs a copy decision.
- Chain pages have no "Branche" select, although postcode pages do (the data is there).
- The 404 page could carry the postcode field itself, not only a link.
- Critics keep asking to drop the date from the footer, since every block has its own source line. The footer stamp is
  an inventory item, so it needs a product decision.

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
