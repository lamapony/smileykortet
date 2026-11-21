# Smileykortet: design references

v2 round 1 (21.11.2026) replaces the single-reference rule with five live references of the same reader job: *look up
an official inspection result for a place, or for many places at once, and trust it*. Each was opened live on
21.11.2026 at 375 and 1440 px (Playwright shots in `.orchestra/refs/`, not committed). We extract rules, never a look:
no reference's colours, typeface, logo or artwork is copied. GOV.UK's crown and type, Fødevarestyrelsen's crown and
smiley artwork, and the FSA's rating stickers belong to their owners.

| # | Reference | Same job because | Extracted (what we use) | Rejected (what we do not use) |
|---|---|---|---|---|
| 1 | **Food Standards Agency, Food hygiene ratings** (ratings.food.gov.uk) | UK equivalent of findsmiley.dk: one rating per food business, from a public register | Two named fields on the first screen: "Business name" and "Street, town or postcode". The reader is never asked to know the data model. Bold labels above 2px-bordered fields. Filters ("Business type", "Country or local authority") as native selects behind "More search options" | The teal hero band with a photo, the swoosh, the dotted rules, the cookie banner, map toggles |
| 2 | **findsmiley.dk** (Fødevarestyrelsen) | The official source of our data; where our readers come from | One field labelled "Søg på virksomhed, adresse, postnummer, by". Readers arrive with the habit of typing a *name*, so our postcode field must say what it takes and route a name to the place (T3). The official wording per result, the four latest reports per unit | Smiley artwork, crown, logo (reuse terms forbid it), the serif all-caps title, the cookie dialog, the third-party scripts |
| 3 | **NYC Health, ABCEats** (a816-health.nyc.gov/ABCEatsRestaurants) | Restaurant inspection grades for a whole city, many places at once | A filter rail (name, grade, food type, address, borough, zip) next to the results: the finder *is* the page, results stay beside the controls. The result list is the dominant object, not a summary | The map as the hero (we make no third-party tile requests), the small Bootstrap buttons, a required borough before any result |
| 4 | **City of Toronto, DineSafe** (toronto.ca/.../dinesafe) | Municipal food-safety inspection lookup | Two plainly named ways in ("Explore nearby establishments", "Explore all establishments"), each one sentence long. Ways in are named by what the reader gets, not by our feature names | The photo hero, boxed cards for two links, "In this section" side navigation repeated from the site tree, reCAPTCHA |
| 5 | **Det Fælles Designsystem (DKFDS)** (designsystem.dk), with the **GOV.UK Design System** rules it builds on (design-system.service.gov.uk, govuk-frontend 6.6.0 source, see round 1) | Danish public self-service conventions (borger.dk, Virk); the base for how Danish readers expect forms and labels to behave | Labels above fields, hint text under the label (never a placeholder that vanishes), buttons with a verb, error text next to the field, plain Danish. From GOV.UK: hairline rows with steady padding, numbers right-aligned in tabular figures, one left page edge, a two-thirds reading column, a contents list for long pages, one spacing and one type scale | DKFDS's IBM Plex Sans and green outline buttons, the illustration hero, GOV.UK's colours, type and crown |

## What the five agree on (the rules we take)

1. **The control is the opening.** All five put the lookup in the first viewport; none opens with a national figure.
   A national answer is context beside the tool, not a headline above it (this decided v2 round 1 against variant B).
2. **Name-first habit.** Three of five (FSA, findsmiley.dk, ABCEats) search by business name from the first screen.
   Smileykortet's field takes postcodes and towns; it must say so and route a name to the postcode page (T3). A
   national name index is a possible later feature (data size, see ROUNDS.md), not a design patch.
3. **Results beside their filters.** ABCEats and FSA keep the filters next to (or directly above) the list; the reader
   never scrolls past evidence to reach the finder. On our result page the filter field sits right under the answer.
4. **One sentence per way in.** Toronto names each way in by what the reader gets, in one sentence. Our "Andre
   indgange" rows: a link plus one sentence with one live figure (count, window) and its source line.
5. **Official wording, official link, date.** findsmiley.dk and FSA always show the result in the publisher's words with
   the inspection date and a link to the report. We keep the glyph + official text + "Kontrol dd.mm.åååå" + report link.

## Family: Lønspænd (sister product)

Same studio traits: cool paper background, one accent, live wordmark text beside a small mark, hairline rows, source
lines under every figure, Danish number formats. Smileykortet keeps its own accent (petrol `#0b5563`) and mark.

## Looked at, not used

- Danmarks Statistik's statbank: dense tables that scroll sideways on a phone (breaks no-overflow-at-375).
- compare-school-performance.service.gov.uk: returned "Service unavailable" on 21.11.2026, so it could not be checked.

## Appendix: GOV.UK rules taken from its CSS (round 1, still in force)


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

