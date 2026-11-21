# Smileykortet: product design system

Read this file before any UI change. It is built from five live references of the same reader job
(`docs/redesign/REFERENCE.md`), the reader tasks (`docs/redesign/TASKS.md`) and the complaints that came back in rounds
1-3 (`docs/redesign/ROUNDS.md`). Token values and their history live in the root `DESIGN.md`; this file says how to use
them. When a critic complaint comes back twice, add a rule or a named anti-pattern here, not only a patch in the branch.

## 1. The reader's job

People in Denmark look up Fødevarestyrelsen's published inspection results for many places at once: their postcode,
a chain (CVR), the canteens, the latest remarks. findsmiley.dk is the official one-place lookup; Smileykortet adds the
overview. Order of goals, always: **1. keep the facts** (official wording, date, report link, n, source line);
**2. make the reader's question, answer and evidence clear** (TASKS.md); **3. only then** refine composition and detail.

Two reading speeds on every page with figures:
- **Executive path:** title, one answer sentence with its base, the decisive control (the finder), headings.
- **Audit path:** counts per code, n, "no result" count, code notes, the full source line, `/metode`.
  It stays on the page (never removed, never hidden from the HTML) but it does not come before the finder.

## 2. Composition rules (observable)

### Every page
- One left page edge (the logo's). No centred pages. Main column max 44rem for text blocks; forms, lists,
  distributions and source lines share one 40rem measure inside it. Running text <= 60ch, `text-wrap: pretty`.
- The first viewport answers the page's task (TASKS.md). If a reader saw only that viewport, they know the answer, not the mood.
- One dominant object per screen: on `/` the search field, on result pages the answer sentence followed by the finder.

### `/` (tool first; decided in v2 round 1, variant A)
- Order: H1 + one lead line -> "Postnummer eller by" field with "Vis" -> six quick picks -> "Andre indgange"
  (chain picker; "Seneste anmærkninger" and "Kantiner", each a link plus one sentence with one live figure) -> short
  source line. The national distribution ("Hele landet") is the right column from 1024px and follows the ways in on phones.
- Never open with a national figure as the headline (variant B lost: it pushed the field to y=800 at 1440).
- Typing never moves the page: matches, the not-found and the no-match messages open in a panel (`.pc-panel`) over the
  quick picks; the quick picks keep their space (`invisible`, `inert`).
- The no-match message says what the field takes (postcodes, towns) and how to reach a place by name (postcode first,
  then the filter; chains under "Andre indgange"). Readers come from findsmiley.dk, whose field takes names.

### Result pages (`/postnummer/<nr>`, `/kaede/<cvr>`, `/kantiner`): one pattern
- **Header:** breadcrumb, H1 (the place), one muted count line (body size; long rule notes go to the evidence column),
  then the **answer** (`Answer`: the sentence at lead size, the 12px distribution bar, and "Hele landet til
  sammenligning: 97,9 % af 51.979"), a jump link and a short source line. On postcode pages the jump link says how the
  recent remarks relate to the sentence ("13 af de 22 med anmærkning fik den de seneste 30 dage"); on chain and canteen
  pages it goes to the breakdown below 1024px.
- **Finder next:** the filter (and the "Branche" select on postcode pages) starts right under the header, inside the
  first viewport at 375 x 812 and 1440 x 900.
- **Evidence column:** from 1024px a 400px right column with a hairline on its left, starting level with the header
  (`.result-grid`, areas "head side" / "units side"): recent remarks (postcode) or the breakdown (chain industries,
  canteen areas) first, then "Sammenlignet med hele landet" (`CompareNational`, two share rows), then "Antal og andele
  pr. resultat" (table, code note, n note) and the full source line. On phones the same blocks follow the list in that
  order. The table is open at every width on result pages; only home keeps it behind "Antal og andele pr. resultat".
- Never put the full table, the breakdown or the recent remarks between the answer and the finder.
- **The section heading is the field's label** (v2 r2): "Find et sted i 2200", "Find en enhed", "Find en kantine" are an
  H2 that wraps the `<label>`, followed by the hint (which also says that typing stays in the browser). One element, not an
  H2 plus a second bold label (saved about 40px at 375, so the field sits higher in the first screen).
- **Breadcrumb on every result page:** "Forside / 2200", "Forside / Kæder / CVR 35954716", "Forside / Kantiner". Top-level
  nav pages (`/kaeder`, `/seneste`, `/metode`) have none.
- A jump link whose target is already on screen at this width is plain text there (`lg:hidden` link + `hidden lg:inline` text).
- `/seneste` follows the same pattern (v2 r2): H1, muted period line, the answer ("502 enheder i hele landet: 436 med kode 2,
  12 med kode 3 og 54 med kode 4"), short source; then the area select and the feed; the evidence column holds "Efter
  postnummerområde" (counts per area in fixed area order), "Om listen" (order, retail wording, appeal) and the full source.
  The chosen area is in the address (`?omraade=8`).

### Lists and feeds
- Rows with hairlines, never card grids. Unit row anatomy is fixed (name, address, industry, then one line with
  "Kontrolrapport på findsmiley.dk" and "Tidligere (n)"; result block right from 600px of list width, by container query).
- Every list pages by 25 ("Vis 25 flere (26–50 af 888)"); all rows stay in the static HTML where they are static. The
  first 25 rows of every client-loaded list (postcode, chain, canteen pages and `/seneste`) are in the static HTML.
- After "Vis 25 flere", focus moves to the first new row. A toggle that opens a list stays where it is and flips its label
  ("Vis alle 13 med anmærkning" / "Skjul de 8 ældre"); it is never hidden, or keyboard focus falls to the page top.
- `/kaeder` has a fixed "Hele landet" reference row (same anatomy, muted name, no link) above the chains in every sort.
  Sorting by share puts chains with fewer than 10 units with a result after the others ("100 % af 1" is one unit's result).
- Units are alphabetical (or by date in the feed). Never sort, filter or highlight single named units by result.

## 3. Tokens (values in root DESIGN.md and `src/app/globals.css`)

| Kind | Rule |
|---|---|
| Colour | Paper `#f4f6f5`, surface white, ink `#16201f`, muted `#4a5654` (7:1), rule `#d5dcda`, accent petrol `#0b5563`. Result tones r1-r4 + none, each with a pale tint. Dark mode mirrors every token. Colour is never the only signal. |
| Type | Public Sans 400/700 only. Six sizes: display 32/38 (40/46 from 1024px), title 22/28, lead 18/27, body 16/24, small 14/20, tiny 12/16 (legend only). Every H1 uses `.h1` (one size per width on every page). Sentence case. Tabular figures for counts and shares. A word breaks only when it cannot fit a line of its own (`overflow-wrap: break-word` on text; `anywhere` on chain-row names and quick picks). |
| Spacing | 4, 8, 12, 16, 24, 32, 48, 64 px. Section gap 40px; header to finder 24px. |
| Radius | 10px fields, buttons and the search panel; 6px result block; 2px bars. |
| Shadow | None, except the functional shadow of the layer that covers content (`.pc-panel`, token `--shadow` with a dark value). |
| z-index | 1 (sticky group headings, focused segment), 5 (search panel). Nothing else. |
| Motion | One: the 120ms chevron turn on "Tidligere" (transform only, off with reduced motion). No hover transitions. |
| Targets | 44px minimum for every control that is not an inline text link. |

## 4. Components

| Component | Rule |
|---|---|
| Field (`.field`) | 2px ink border, label above in bold, hint under the label (never a placeholder). 44px for filters and selects; 52px only for the home search. Never disabled while its data loads (what is typed applies when the file arrives); the only disabled state is a replaced data snapshot, explained by the box above it. `aria-invalid` turns the border r4. |
| Submit | Filled petrol, verb label ("Vis", "Åbn"). Never disabled: an empty choice shows an error (`role="alert"`) next to the field; on home it opens in the panel so nothing moves. |
| Buttons | Hover: outline buttons take the pale accent, filled submits darken a step. A pager ("Vis 25 flere") exists only once its data has loaded, never as a dead button. |
| Toggle | Sort is one segmented control (`.seg`) with a bold label "Sorter efter" beside it; pressed = pale accent fill; the bold width is reserved (`data-label`), so pressing never changes the button size. The accessible name carries the direction ("Andel uden anmærkninger, stigende"). A filled petrol button always means submit. |
| Status line | `role="status"` under every filter. Reserves two lines on phones, so "der matcher" never pushes the list. Says no-match in words ("Ingen enheder matcher “zzqq”."), so screen readers hear it; the box under it gives the next action. Without JavaScript it reads "Viser 25 af 888 enheder, efter navn." plus a noscript line on what needs JavaScript. |
| Chain label | `chainLabel()`: the distinctive first words of the unit names (generic words such as "Børnehuset", "Kantine", "The" and numbers removed) when the first covers at least 30 % of the units, further names at 5 % and 3 units; otherwise "CVR 12345678". "Om overskriften" lists the counted first words. |
| Result block (`.rb`) | Glyph + official wording + "Kontrol dd.mm.åååå". Result 1 outline only (`--rule` hairline), 2-4 warm tints, "no result" pale grey fill. Retail codes 2/3: "Resultatkode N" + "Ordlyden står i kontrolrapporten". |
| Answer sentence (`DistSummary`) | "97,2 % af de 795 enheder med et resultat havde ingen anmærkninger ved seneste kontrol. 22 havde en anmærkning (14 med kode 2, 2 med kode 3, 6 med kode 4). 93 har intet offentliggjort resultat." |
| Country line (`CountryLine`) | One line after the bar on result pages: "Hele landet til sammenligning: 97,9 % af 51.979." Same rule and base as the sentence. |
| Distribution bar | 12px, spans all units, ends in the pale outlined "no result" segment; min segment 6px (no result 8px). |
| Share bar | 4px, spans only units with a result (same base as "x % af n" beside it). Used in chain rows, `ShareRows`, comparison rows. |
| Share rows (`ShareRows`) | Name left, "98,9 % af 696" right in tabular figures, 4px bar, then counts. Breakdowns and the place-vs-country comparison (`CompareNational`). Never a 4-column table at 375. |
| Group heading (`.grp`) | Body size bold, label ink, count small muted, sticky in long lists. |
| Source line (`.src`) | Short under each block; the full line (file date, data age, "kan være ændret", findsmiley.dk) once per page. |
| Native toggles | `<details>` for "Tidligere (n)", "Vis alle n med anmærkning", "Antal og andele pr. resultat" where collapsed. The toggle never moves when it opens. |
| Search panel (`.pc-panel`) | Surface, 1px rule border, 10px radius, opens over the quick picks; links in hairline rows (48px). |

## 5. Data honesty (product rules)

- Results exactly as published, in the publisher's wording, with the inspection date and the official report link.
- Every number sits in a block with a visible source line (`data-testid="source"`) and "Data hentet ...".
- Percentages always with n beside them ("97,9 % af 51.979"). Shares are of units with a published result; units
  without a result are counted separately, never as 0 and never as "ingen anmærkninger". A missing value shows as missing.
- Comparisons share one basis and one scale (place vs country: same share rule, same bar kind).
- No ranking of individual named units. Rankings and sorting by result only for chains with 10+ units and aggregates.
  The latest-remarks feed is by date and says so.
- No phone, email or contact features; no official logo or smiley artwork; no third-party requests; no cookies.
- Danish formats: 1.234, 18.11.2026, "97,9 %". Never "Andelsplan"-style invented names; use the publisher's terms.

## 6. Do / don't

| Do | Don't |
|---|---|
| Lead a result page with one sentence that states the answer and its base | Open with a masthead plus setup, or with stats tiles |
| Put the finder directly under the answer | Make the reader scroll past tables or breakdowns to reach the filter |
| Name ways in by what the reader gets, with one live figure | Use feature names or marketing verbs as link text |
| Use rows with hairlines and right-aligned tabular numbers | Use card grids, nested boxes, or borders to repair weak hierarchy |
| Keep the audit path on the page, after the finder | Remove a figure, a source line or a control to "simplify" |
| Explain a dead end in place (what the field takes, what to do) | Show a bare "no match" |
| Keep layout stable when typing or opening toggles (reserve space or overlay) | Swap blocks of different height in the flow while the reader types |
| Underline body links | Mark links by colour alone |

## 7. Reject generated-design reflexes

The critic fails a page that shows any of these:
- A centred hero with marketing copy followed by a card grid. A gradient, glow, glass or ornamental shadow.
- Metric tiles ("58.909 enheder", "297 kæder" in boxes) instead of one sentence with the relationship.
- Cards inside cards; a badge or pill for ordinary metadata; an icon next to every heading.
- Decorative charts, legends instead of direct labels, colour without meaning, peer bars that do not share a scale.
- The same section silhouette repeated for unrelated questions; a summary that restates the sentence above it.
- All-caps eyebrows, monospace labels, arrows appended to links, Inter, generic dark mode as the identity.
- Tiny muted prose for content the reader needs; a narrow table floating in a wide column; a wide table hyphenated at 375.
- A disabled submit button; a placeholder used as the label.

## 8. Named anti-patterns (rounds 1-3 and v2 r2)

| Name | What it looked like | Rule now |
|---|---|---|
| Evidence before finder | Distribution table and remarks between the answer and the filter; filter at y=896 at 375 | Result-page pattern above |
| Jumping search | Quick picks swapped for suggestions in the flow (+265px at 375) | `.pc-panel` overlay |
| Dead-end search | "Lagkagehuset" on `/` -> "no postcode or town" and nothing else | No-match message routes names |
| Lonely number | "97,2 %" with no national figure on the page (T8) | Country line + comparison rows |
| Same component three ways | Distribution as table here, list there, sentence elsewhere | One distribution pattern, one share-row pattern |
| Inverted hierarchy | 14px group headings over 16px bold unit names | `.grp` at body size |
| Wrong-base bar | Chain bar over all units next to a share of rated units | Share bars over rated units only |
| Stray sliver | A tiny share drawn as a 1px "(" | Min segment 6px / 8px |
| Duplicate stamp | "Data hentet" three times in one screen | Short line per block, full line once per page |
| Colour-only link | Petrol text next to muted grey without underline | Body links underlined |
| Disabled submit | Grey "Åbn" with no reason | Never disabled; error next to the field |
| Jumping page edge | Narrow pages centred, content jumped 200px between nav items | One left edge |
| Borrowed name | "ISS, Nordea, The" as the H1 of 164 ISS units; "Kantine, Coor, Rigspolitiet" | Chain label rule (section 4) |
| Endless loading | "Henter enheder ..." and disabled controls in the static HTML, forever without JavaScript | Server text reads right; loading wording only after hydration |
| Dead pager | A disabled "Vis 25 flere" before load, after an error, and without JavaScript | Pager only when its data has loaded |
| Lost focus | Opening "Vis alle" or the last "Vis 25 flere" dropped focus to the page top | Focus to the first new row; toggles stay |
| Hidden under sticky | Shift+Tab put the focused link under the sticky group heading | `scroll-margin-top: 56px` on row links |
| Mid-label hit | "pizza" matched the second word of an auto label and "Vis" opened that chain | Typed word must start one of the chain's own names |
| Smallest first | "Frederiksberg" opened 1800 (28 units), "København" opened 1001 (4 units) | Town matches by unit count, most first |
| Wide word | At 200 % text "fødevarevirksomheder" and nbsp-joined quick picks pushed every page sideways | Shrinkable grid column, scrollable count table, breakable names |
| Silent no-match | The no-match box sat outside the live region | No-match sentence in the status line |

## 9. Checks before every push

- `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` green.
- `node scripts/screenshots.mjs <round>/<tag>`: no horizontal overflow at 375, 768, 1440; no control under 44px
  except inline text links.
- At 375 with `html { font-size: 32px }` (200 % text): no horizontal overflow on any page (`.orchestra/zoom.mjs` in r2).
- Without JavaScript: every list shows its first 25 rows, no "Henter ...", no disabled control, no dead button.
- On `/` and every result page at 375 x 812: the answer sentence and the finder are both in the first viewport.
- Typing in any field and opening any toggle: no element outside the panel or the opened region moves.
- Lighthouse on `/` (mobile, local `out/`): 0.9 or higher in every category (SEO is 0.66 only because of the deliberate
  `noindex` until a real domain; a build with `NEXT_PUBLIC_SITE_URL` gives 1).
- Every figure on a changed page still has a source line; INVENTORY.md re-checked.
