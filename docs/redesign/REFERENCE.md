# Smileykortet: design reference

## Main reference: GOV.UK Design System

https://design-system.service.gov.uk, read from the `govuk-frontend` 6.6.0 Sass source (settings and the summary
list and table components), 21.11.2026.

Why this one: it is the best-tested public-sector pattern library for exactly our job. People look up an official
record, scan long lists of key/value rows and read numbers they need to trust. It makes no marketing gestures, it
puts text before decoration, and it has been tested on phones. We borrow its rules, not its look. GOV.UK's colours,
typeface and crown belong to the UK government, and our palette, Public Sans and the linked-tiles mark stay as they are.

### Rules taken from its CSS

1. **Rows are hairlines with steady padding; numbers are right-aligned and tabular.**
   `govuk-summary-list__row` and `govuk-table__cell` use `border-bottom: 1px solid` in the border colour (black tint 80
   %, very light) and `padding: spacing(2) spacing(4) spacing(2) 0` (10px top and bottom, 20px right, none on the
   left). `.govuk-table__cell--numeric` sets `text-align: right` plus tabular numbers.
   *Ours:* unit rows, chain rows, distribution and industry tables all use 1px `--rule` hairlines with no boxes. Every
   count and share is right-aligned in tabular numerals. Round 1 moved the chain share to the right of the name
   ("99,0 % af 1.007") and gave the `/metode` data list the same key/value grouping (4px between key and value,
   16px between pairs).

2. **Text sits in a two-thirds column on a left page edge that never moves.**
   `$govuk-page-width: 960px` with `two-thirds` as the reading column. Content always starts at the page grid's left
   edge, and pages are never centred individually.
   *Ours:* `max-w-6xl` page and a 44rem reading column. Round 1 removed `mx-auto` from `/kaeder`, `/kantiner`,
   `/seneste`, `/metode` and 404, so every page starts on the logo's edge (before this, the content jumped 200px
   sideways between nav items at 1440px). Prose stays capped near 70ch.

3. **One spacing scale and one responsive type scale, where headings shrink on phones.**
   Spacing points 5, 10, 15, 20, 25, 30, 40, 50, 60px. The type scale steps down on small screens: 48 -> 32, 36 -> 27,
   24 -> 21, body 19 -> 16.
   *Ours:* the same idea on a 4px base (4, 8, 12, 16, 24, 32, 48, 64) and six sizes. Display is 32 on phones and 40 at
   >= 1024px; there are no other breakpoint jumps. New components in round 1 use only these steps. The chain-row bar
   is 6px and the gaps are 8 and 16px.

## Family: Lønspænd (sister product)

Same studio look: cool paper background, one accent colour, live wordmark text beside a small mark, hairline rows,
source lines under every figure, Danish number formats. Smileykortet keeps its own accent (petrol `#0b5563`, not
Lønspænd cobalt) and its own mark. Nothing in round 1 changed the family traits.

## Looked at, not used as the main reference

- findsmiley.dk (official, one unit at a time): we link to it on every row. We do not copy its look, its smiley
  artwork or its logo (the reuse terms forbid it).
- Danmarks Statistik's statbank: tables are dense, but on a phone they need horizontal scrolling. That breaks our
  no-overflow-at-375px rule.
