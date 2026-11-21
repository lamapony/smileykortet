# Smileykortet: design tokens

The product design system (composition rules, components, data honesty, rejected reflexes, checks) is
`docs/redesign/DESIGN.md` since v2 round 1. This file keeps the token values and their history.

Studio family: calm, official-data, phone-first (sibling of Lønspænd), with its own accent, typeface and wordmark.

## Layout decision (one layout, no variants)
Phone-first single column. The search field *is* the hero on `/`: the first thing on screen is "which postcode?",
because the one job is looking up a place. Results are a plain list of rows separated by hairlines, not cards: the
list is long (up to ~1,300 units in a postcode) and rows scan faster than a grid of boxes. Each row ends with the
**result block**, the one memorable element: an outlined form field (1px border and tint in the result tone, own
geometric glyph, the publisher's wording, "Kontrol dd.mm.åååå") modelled on a box in an inspection report. A thick
left rule was tried first and dropped (impeccable flagged it as the generic "side-tab" pattern). Everything else stays quiet.
At >= 1024px the page becomes two columns: main content plus a 400px side column with the other views and the data
stamp, so the list line length stays under 80 characters. On the postcode page the summary column sat sticky beside the
long list until round 2; it now holds the distribution and the recent remarks and scrolls with the page.

Unit row (polish pass 19.11.2026): name, address, industry, then one action line with "Kontrolrapport på findsmiley.dk"
and "Tidligere (n)" (both 44px targets; the shorter link text lets both fit on one line at 375px). The opened history
is a sibling list shown with `.more[open] ~ .earlier`, so the toggle never jumps. At >= 640px the result block sits in a
17rem right column spanning the row. Result 1 is outline-only (transparent); 2-4 and "no result" keep their tints.

Redesign round 1 (21.11.2026, see docs/redesign/ROUNDS.md): every page starts on the logo's left edge (narrow pages are
no longer centred). Forms, lists, distributions and source lines share one 40rem measure; running text is capped at 60ch.
Chain rows: name left, share right ("99,0 % af 1.007", tabular), a 4px share bar, then CVR and counts. Latest remarks: a
native select with counts per area; rows use the unit-row anatomy. Home with a postcode open: a summary line with a 4px
share bar above the list; the national block beside it is hidden.

Redesign round 2 (21.11.2026, core flow): the postcode page is the one result screen; the home search, suggestions and
quick picks open it. Home: the title spans the page; below it the search and chain picker (ways in) sit left and the
national figures right, both starting on one line. Postcode page: `.pc-grid` areas "dist" "units" "recent" on phones;
from 1024px "dist units" / "recent units" (420px left column, list on the right from the top). The distribution leads
with one sentence (lead size; body size in the 400px home column) and, below 1024px, keeps its table behind a native
toggle that is always open from 1024px (`::details-content`, behind `@supports`). Unit rows use a container query
(`ul:has(> .row)` is the container, 600px threshold), so the same row stacks in a narrow column. The result block lays
out its text and date as wrapping items: one line in a full-width phone block, two lines in the 17rem column. The unit
list on postcode pages has a native "Branche" select with counts beside the name filter.

Redesign round 3 (21.11.2026, secondary pages and accessibility): one distribution pattern on every page (sentence, bar,
table behind "Antal og andele pr. resultat" below 1024px); the sentence splits the remarks by code ("10 havde en anmærkning
(9 med kode 2, 1 med kode 4)"). Breakdowns (chain industries, canteen areas) use the chain-row anatomy as `ShareRows`
(name, share right, 4px bar, counts), not a table. `/kantiner` uses the chain-page grid (`.chain-grid`). `/kaeder` pages
by 25 with a name/CVR filter. Sort toggles are one segmented control (`.seg`: ink text, `--muted` edges, pale accent
fill when pressed), so a filled petrol button always means submit ("Vis", "Åbn"). Submit buttons are never disabled; an
empty choice shows an error. Group headings (`.grp`, chain postcodes and seneste days "Onsdag 18.11.2026") are body
bold with a small count. Body links are underlined (Tailwind's preflight removed it). Source lines: short under each
block, the full line once per page. Forced colours: bar segments and the pressed toggle switch to system colours.

## Colour
| Token | Light | Dark | Use |
|---|---|---|---|
| `--paper` | `#f4f6f5` | `#0f1514` | page background (cool report paper, not cream) |
| `--surface` | `#ffffff` | `#161e1d` | fields, result block |
| `--ink` | `#16201f` | `#e8eeec` | text |
| `--muted` | `#4a5654` | `#a3b0ad` | secondary text (7.0:1 on paper, 7.6:1 on surface; `#4f5b59` until round 3 was 6.5:1) |
| `--rule` | `#d5dcda` | `#2a3533` | hairlines, borders |
| `--accent` | `#0b5563` | `#7cc4d2` | links, focus, wordmark tile (petrol; not cobalt, not the official smiley green #007953) |
| `--r1` | `#2f4f4a` on `#e9f0ee` | `#a8d0c8` on `#1a2725` | result 1 (quiet: no remark needs no alarm; the result block is transparent with a `--rule` hairline outline since round 2) |
| `--r2` | `#7a4b00` on `#fbf0d9` | `#f0c46d` on `#2d2414` | result 2 |
| `--r3` | `#8f3a0b` on `#fde3cc` | `#f5a36f` on `#301c12` | result 3 |
| `--r4` | `#981b1b` on `#fbe5e5` | `#ff9b9b` on `#341515` | result 4 |
| `--none` | `#55605e` on `#eceeed` | `#a3b0ad` on `#1c2322` | no published result |
Result tones always come with the official text and a glyph; colour is never the only signal. Result 3's tint moved from
`#fbe6d9` to `#fde3cc` in round 1 (it read as result 4's pink); its tone text stays at 6.1:1.

Fields (`.field`): 2px `--ink` border since round 2 (GOV.UK input rule), `--rule` while disabled.

## Spacing scale (px)
4, 8, 12, 16, 24, 32, 48, 64. Tap targets >= 44px.

## Type (one family: Public Sans, 400 and 700, self-hosted at build time)
A neutral, public-sector-born grotesque with plain digits for addresses, dates and CVR numbers. (Atkinson Hyperlegible
was tried first and rejected: its slashed zero reads as the Danish letter Ø, so "2200" looked like "22ØØ".) Max 6 sizes:
| Name | Size / line height | Use |
|---|---|---|
| display | 32/38 (40/46 at >= 1024px) | page title |
| title | 22/28 | section headings |
| lead | 18/27 | intro paragraph, search field |
| body | 16/24 | rows, text |
| small | 14/20 | meta, source lines |
| tiny | 12/16 | legend only |
No all-caps labels, no monospace, no eyebrow labels.

## Icons
Own glyphs (`src/components/ResultGlyph.tsx`), 20px: 1 = ring with check, 2 = ring with one bar, 3 = outlined
triangle with bar, 4 = filled diamond with bar, none = dashed ring. Each code differs in shape, not only in colour
(round 1 critic: two rings with bars were indistinguishable at 14px). No faces, nothing resembling the official smiley symbols.

## Wordmark
"Smileykortet" as live text in Public Sans 700 next to the approved mark (Recraft direction A, "linked map tiles",
approved 18.11.2026; it replaced the earlier 2x2 tile mark): two rounded tiles joined at one corner, one ink, one
petrol = map sheets ("kortet") linked together. No faces, nothing resembling the official smiley symbols.
- Source files: `docs/brand/` (copied unchanged from the approved pack). Path data for the header lives in
  `src/components/mark-paths.ts`; the header uses a tight viewBox of the same paths so the mark fills 24px.
- Header: fills use `--ink` and `--accent`, so in dark mode the tiles become `#e8eeec` and `#7cc4d2` (the pack's
  on-dark twin keeps `#0b5563`, which is only about 2:1 on the dark surface).
- Favicon: `src/app/icon.svg` = `A-favicon.svg` paths with a tighter viewBox (glyph about 2px larger at 16px) and a
  `prefers-color-scheme: dark` rule that swaps the tiles to `#e8eeec` / `#7cc4d2` (same as the dark header). `icon1.png` (32), `icon2.png` (64) and
  `apple-icon.png` (180) are the pack PNGs, wired by Next.js file conventions.
- Social card: `public/og.png` is rendered by `scripts/render-og.mjs` (run after `npm run build` so it embeds Public Sans).
- The outlined lockup `A-wordmark.svg` is reference only; the live header keeps real text so it follows the site font and dark mode.
