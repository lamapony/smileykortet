# Smileykortet

Static Danish explorer of Fødevarestyrelsen's open smiley data. Next.js 15 static export, see README.md,
PRODUCT.md, DESIGN.md, docs/DATA.md, docs/STATUS.md.

Rules that are part of the product: show results exactly as published with date and official report link; no
ranking of individual named units (only chains with 10+ units and aggregates); no phone/email/contact features; no
official logo or smiley artwork; no third-party requests; a missing value is shown as missing.

## taste
- Read `docs/redesign/DESIGN.md` before any UI change (product design system, v2). Tasks: `docs/redesign/TASKS.md`.
- Cool report-paper background (#f4f6f5), not cream; petrol accent (#0b5563), deliberately not Lønspænd cobalt and
  not the official smiley green.
- One typeface: Public Sans, 400/700. Max 6 sizes (DESIGN.md). Rejected Atkinson Hyperlegible: slashed zero reads as Ø in Danish.
- Home offers the six postcodes with most units as quick picks (a factual criterion, not "popular").
- Search field is the hero on `/`. No marketing hero, no stats tiles, no gradient.
- Lists are rows with hairlines, not card grids. The result block (outlined field, not a thick side rule) is the one expressive element.
- Distribution bar: no stripes for "no result"; a pale fill with a hairline outline.
- Text blocks capped near 70ch (source lines, footer).
- Result 1 is quiet (no alarm for "no remarks"): outline only, no tint (a tinted box on 97.9 % of rows was a wall of
  grey-green; a white one read as an empty input). 2-4 get warm tones, always with glyph + official text; "no result" keeps
  its pale grey fill (same as the bar).
- Unit row: name, address, industry, then one line with "Kontrolrapport på findsmiley.dk" and "Tidligere (n)"; the
  opened history sits under that line and never moves the toggle. Result block on the right at >= 640px.
- Quick picks are an even grid (2 columns on phones, 3 at >= 640px, max 40rem), transparent, not ragged chips.
- Header wordmark and nav are ink, body links petrol. Element defaults live in `@layer base`; never add unlayered
  element rules or `!important` to beat them.
- Sentence case everywhere; no all-caps eyebrows, no monospace, no arrows appended to links.
- Every number sits in a block with a visible source line (`data-testid="source"`) and "Data hentet ...".
- Percentages always with n next to them ("97,9 % af 1.007").
- Danish number and date formats: 1.234 and 18.11.2026.
- Logo: the approved Recraft direction A mark (two linked map tiles, one petrol) is the mark everywhere: header, favicons, OG. Live text beside it, never the outlined lockup.
- Redesign round 1 (21.11.2026, docs/redesign/): one left page edge (no centred pages); one 40rem measure for forms, lists,
  distributions and source lines; running text <= 60ch with `text-wrap: pretty` (Public Sans digits are wide).
- Two bar kinds: full distributions span all units and end in the pale outlined "no result" segment; 4px share bars
  (chain rows, postcode summary, canteen areas) span only units with a result, the same base as "x % af n" beside them.
- Long filters are native selects with counts (latest remarks), not rows of chips. Lists page by 25 everywhere.
- A long remarks list on a postcode page shows 5, then a native `<details>` "Vis alle n"; never hide rows from the HTML.
- Main design reference: GOV.UK Design System rules (docs/redesign/REFERENCE.md), not its look.
- Redesign round 2 (21.11.2026, core flow): one result screen. Choosing a postcode on `/` opens `/postnummer/<nr>`
  (old `#postnummer=` links redirect); home never shows a second, thinner copy of the list.
- Postcode page order (superseded by v2 round 1 below): distribution, all units, recent remarks on phones.
- Distributions on home and postcode pages lead with one sentence: "97,2 % af de 795 enheder med et resultat havde
  ingen anmærkninger ved seneste kontrol. 22 havde en anmærkning." Mixed populations add one line on "Resultatkode 2 og 3".
- Form fields: 2px ink border, so a field never looks like the 1px outlined result block. Result 1's outline is a
  `--rule` hairline.
- Unit rows follow the width of their list (container query at 600px), not the viewport.
- Redesign round 3 (21.11.2026, secondary pages + a11y): every distribution uses the same pattern (sentence with the
  remarks split by code, bar, table behind a toggle below 1024px). Breakdowns are share rows with the chain-row anatomy,
  never a table that hyphenates at 375. /kantiner uses the chain-page layout. Every list pages by 25 (/kaeder too, with
  a name/CVR filter; all rows stay in the static HTML).
- Filled petrol = submit only; sort toggles are a segmented control. Never a disabled submit: say what is missing.
- Body links are underlined (colour alone fails WCAG 1.4.1). Group headings at body size, above 16px unit names.
- Source lines: short under each block, the full line once per page. Forced colours must keep bars and pressed states.
- Redesign v2 round 1 (21.11.2026, task-first structure; variant A "finder first" beat variant B "answer first" on the
  TASKS.md walk, 19 vs 15 of 24): one result-page pattern on postcode, chain and canteen pages. Header = place, count line,
  answer sentence, bar, "Hele landet til sammenligning: 97,9 % af 51.979", jump link, short source line; the finder comes
  right after it (in the first viewport at 375 and 1440); the evidence column (recent remarks or breakdown, "Sammenlignet
  med hele landet", the open count table, full source line) runs down the right from the top at 1024px and follows the
  list on phones. Only home keeps its table behind the toggle.
- Home is tool first, never a national headline. "Andre indgange": chain picker, Seneste, Kantiner, one live figure each.
- Typing never moves the page: home matches and messages open in `.pc-panel` over the quick picks. A typed place name gets
  a message that says what the field takes; a typed chain name links to the chain page and "Vis" opens it.
- Redesign v2 round 2 (21.11.2026, review and fix round): chain labels only from distinctive first words that cover
  30 % of a CVR's units, otherwise "CVR 12345678" (a label once read "ISS, Nordea, The"). On result pages the section
  heading is the filter label ("Find et sted i 2200"). Every result page has a breadcrumb from "Forside". `/seneste`
  uses the result-page pattern and keeps the area in the address. `/kaeder` has a fixed "Hele landet" reference row.
- Server HTML must read right without JavaScript: first 25 rows of every list, no "Henter ...", no disabled control, no
  dead pager. Focus goes to the first new row after "Vis 25 flere"; toggles that open lists stay and flip their label.
- Text at 200 % never scrolls sideways at 375. One H1 size per width on every page (`.h1`).
