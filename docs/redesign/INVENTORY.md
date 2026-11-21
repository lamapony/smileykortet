# Smileykortet: inventory

Every route, section, control, figure, state and no-JS behaviour. A redesign round may not drop anything listed here.
Status columns: `=` unchanged, `+` added in that round, `~` changed (still present). Re-checked at the end of each round.

Snapshot used for the round 1 audit: data fetched 18.11.2026 kl. 14.17, 58.909 units, 958 postcodes, 297 chains,
502 recent remarks, 1.125 canteens.

## Global (every page)

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| Skip link | "Gå til indhold" -> `#indhold`, visible on focus | = | = | = |
| Header | Mark (two linked map tiles) + live wordmark "Smileykortet" -> `/`; nav Kæder, Seneste, Kantiner, Metode (ink) | ~ current section marked with `aria-current` + underline (chain pages = Kæder) | = | ~ mark paths use CanvasText / LinkText in forced colours |
| Footer | Independent tool, official source findsmiley.dk; not affiliated; results can be appealed; no cookies; link to /metode | ~ adds the data stamp ("Data hentet fra Fødevarestyrelsen ..."); pinned to the bottom on short pages | = | = |
| Source line | `data-testid="source"` under every block with figures: publisher, Smileydata link, extra scope, "Data hentet", full variant adds Last-Modified + "kan være ændret" + findsmiley.dk | ~ full variant adds the data age ("for n dage siden") after hydration; one hairline after lists; capped at 40rem; extra short line under the intro of /kaeder and /seneste | = | ~ rule made uniform: short line under each block, the full line (file date, data age) once per page at the end of the main list or the page (home: under the national figures; chain and canteen pages: under the list); links underlined |
| Metadata | Unique title + description per page, canonical from `SITE_URL`, OG image `/og.png`, `lang="da"`, robots noindex until a real domain | ~ Twitter title/description per page (`pageMeta`); 404 has its own title, no canonical, noindex | = | = |
| Sitemap / robots | `sitemap.xml` with all static pages (1.260 URLs); robots disallow until domain | ~ `lastmod` = data fetch date | = | = |
| Dark mode | `prefers-color-scheme: dark` tokens | = | = | = (contrast re-checked, all text >= 7:1) |
| Privacy | No cookies, no third-party requests, typed text never sent | = | = | = |
| Distribution block | Bar + table (4 codes + no result, counts, shares), n and total note (home, postcode, chain, canteens) | = | ~ mixed populations get one line explaining "Resultatkode 2 og 3" (same facts as /metode, links there); home and postcode pages lead with a one-sentence answer | ~ one pattern everywhere (home, postcode, chain, canteens): sentence, bar, table behind "Antal og andele pr. resultat" below 1024px; bar segments at least 6px (no result 8px); forced colours draw the bar in system colours |
| Unit row | Name, address, industry, result block (glyph, official text, date), report link, "Tidligere (n)" | = | ~ layout follows the list width (container query, 600px = the old 640px viewport rule), so rows stack in narrow columns; text and date share a line in the block when they fit | ~ "no result" block keeps its grey fill with a `--rule` hairline edge |
| Form fields | Search, filters, selects (`.field`) | = | ~ 2px ink border (was 1px muted), lighter while disabled (loading) | = |

## `/` Home

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| H1 + lead | "Fødevarekontrol i dit postnummer"; lead with total units (`data-figure="units"`) | = | ~ title and lead span the page; search and national block start on one line below it | = |
| Postcode summary | (new) after choosing: share bar over units with a result + "Ingen anmærkninger ...: x % af n", remarks, no result | + | ~ moved: the postcode page's distribution (with a one-sentence answer) replaces this one-line copy, since choosing a postcode opens that page | = |
| Postcode search | Label "Postnummer eller by", input (inputmode search, placeholder "fx 2200 eller Aarhus"), button "Vis" | = | ~ opens `/postnummer/<nr>` (exact postcode, or the first suggestion); field has a 2px ink border | = |
| Suggestions | Up to 8 postcodes by prefix (digits) or town prefix (accent/Danish-letter folding), with unit count | = | ~ hairline rows, each a link to the postcode page; a line above says how many match and which one "Vis" opens | = |
| Quick picks | Six postcodes with most units, 2 cols phone / 3 cols >= 640px | ~ real links to `/postnummer/<nr>` (work without JS); JS opens the list inline as before | ~ links to the postcode page with and without JS (no inline list) | = |
| Unknown 4-digit postcode | "Der er ingen fødevarevirksomheder med postnummer N i datasættet." | = | = | = |
| No match for a town | (missing before R1: pressing Vis did nothing) | + "Ingen postnumre eller byer matcher ..." | = | = |
| Index load error | LoadError "Postnumrene kunne ikke hentes" | = | = | = |
| Chosen postcode | H2 "2200 København N", link to postcode page, UnitList (filter, status, rows, "Vis 25 flere") | ~ list shares the 40rem measure | ~ moved: the postcode page has the same list, filter, status and paging, plus distribution, recent remarks and the new industry select | = |
| Hash state | `#postnummer=2200` restored on load | = | ~ an old `#postnummer=2200` link opens `/postnummer/2200`; an unknown postcode stays on the search with the not-found message | = |
| Source line (full) | under search | = | = (under search and chain picker) | ~ under search: now the short line (the full one moved to the national block) |
| Aside: chain picker | Native select of 297 chains (label, CVR, units) + "Åbn"; link "alle 297 kæder" | ~ label "Vælg en kæde" (it never accepted a typed CVR) | ~ moved to the left column under the search (the second way in), 44px field | ~ "Åbn" is a filled submit like "Vis" and never disabled; with no chain chosen it says "Vælg en kæde på listen først." (focus to the select, aria-invalid); unit counts in Danish format (1.072) |
| Aside: Hele landet | Distribution (bar + table: 4 codes + no result, counts, shares, n, total) + short source line | ~ hidden while a postcode is open (its own summary replaces it); shown on load and after clearing the search | ~ always shown (no inline list hides it); first in the right column; one-sentence answer above the bar; code 2/3 note | ~ table behind the toggle below 1024px; carries the full source line (the search column has the short one) |
| No JS | Page, figures, quick-pick links, chain links readable; search needs JS | ~ quick picks now navigate without JS; `<noscript>` hint | = | = |

## `/postnummer/[nr]` (958 static pages)

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| Breadcrumb | Forside / Postnummer | = | ~ "Søg et andet postnummer" on the same line (goes to `/` with the cursor in the field) | = |
| H1 + lead | "2200 København N", unit count | = | = | = |
| Jump link | "Find en enhed blandt de N" -> `#alle` | = | ~ shown below 1024px only (the list starts beside the distribution from there); + link to the recent remarks with their count | = |
| Distribution | "Seneste kontrolresultat", sticky at >= 1024px, full source line | = | ~ one-sentence answer above the bar (share without remarks with n, units with a remark); code 2/3 note; no longer sticky; short source line | = |
| Recent remarks | "Anmærkninger de seneste 30 dage", compact rows newest first; empty state `no-recent` | ~ 5 newest shown, the rest behind a native "Vis alle n med anmærkning" (all rows in the HTML); dates as 18.11.2026 | ~ after the unit list on phones, under the distribution from 1024px (left column); rows stack in that column | = |
| All units | UnitList with first 25 rendered statically (no JS), rest loaded from `/data/pc/<nr>.json` | = | ~ right after the distribution on phones, beside it from 1024px; + native "Branche" select with counts; "Vis 25 flere (26–50 af 888)" | ~ "Branche" select has its own hint ("Antal enheder står i parentes"), so the two labels line up |
| Source lines | 3 (distribution full, recent short, list short) | = | ~ still 3: distribution short, list short, recent remarks full (closes the page) | = |

## `/kaeder`

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| H1 + lead | count of CVRs with 10+ units; explanation (CVR = chain, label from names, share of rated, no ranking of single units) | = | = | = |
| Sort | Enheder (default, desc), Andel (accessible name "Andel uden anmærkninger"), Navn (first click A-Z); `aria-pressed`, direction text for SR | ~ shorter visible labels, one row at 375px | = | ~ one segmented control (ink text, joined edges, pale accent fill when pressed); no arrow glyph, the direction is in the status line ("flest enheder først"); aria-pressed and SR direction kept |
| Chain rows | Link to `/kaede/<cvr>`, CVR, units, postcodes, share without remarks with n, remarks split 2/3/4, no result | ~ share right-aligned "x % af n", 4px share bar (base n), remarks spelled out, column legend | = | ~ 25 at a time with "Vis 25 flere (26–50 af 297)"; + filter "Filtrer på navn eller CVR-nummer" with hint, status line and empty state; all 297 rows stay in the static HTML (no JS shows them all) |
| Source line (full) | | = | = | = (full line at the end, short line under the intro) |
| No JS | List renders in default order; sort needs JS | = | = | ~ every chain still listed (paging and the filter start after hydration) |

## `/kaede/[cvr]` (297 static pages)

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| Breadcrumb | Kæder / CVR | = | = | = |
| H1 + lead | label, CVR, units, postcodes; note on how the label is derived (names with counts) | = | = | = |
| Jump link | "Find en enhed blandt de N" -> `#enheder` | = | = | ~ hidden from 1024px (the list starts beside the distribution), as on postcode pages |
| Distribution | full source line | = | = | ~ sentence above the bar, table behind the toggle below 1024px; short source line (the full one closes the unit list) |
| Industry table | when > 1 industry: units (>= 480px), share without remarks with "af n", remarks count | ~ share on one line, headers spelled out, missing share "–" (SR: "Intet kontrolresultat") | = | ~ now share rows with the /kaeder row anatomy (name, share "98,9 % af 696", 4px bar, "741 enheder. Med anmærkning: 8. Uden resultat: 45."); same figures (units, share with n, remarks), no hyphenated columns at 375 |
| Units | UnitList grouped by postcode with sticky group headers and counts; first 25 static | = | = | ~ group headings share the `.grp` style with /seneste day headings (label in ink, count muted); full source line under the list |
| Mobile order | distribution, units, industries | = | = | = (canteens use the same order since R3: distribution, list, areas) |

## `/kantiner`

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| H1 + lead + rule note | canteen count, name-based rule, what is excluded | = | = | ~ + jump link "Find en kantine blandt de 1.125" (below 1024px) |
| National distribution | + full source line | = | = | ~ heading "Seneste kontrolresultat" (as on postcode and chain pages); sentence + toggle; short source line |
| By postcode area | 9 areas: units, share without remarks with n, remarks, no result | ~ 4px share bar; "af n" wording; short source line | = | ~ share rows (same component as chain industries); labels "Postnumre 1000–1999" (was "Postnr. 1000-1999"); after the list on phones, under the distribution from 1024px |
| Find a canteen | UnitList over canteens, label "Søg på navn, firma eller adresse", first 25 static | = | = | ~ heading "Alle kantiner", label "Filtrer på navn, firma eller adresse"; beside the distribution from 1024px (chain-page layout); full source line |

## `/seneste`

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| H1 + lead | count, window from-to, "Nyeste først"; note "efter dato, ikke en rangering", appeal note | = | = | ~ + one line with counts per code ("Kode 2: 436, kode 3: 12 og kode 4: 54") and the retail wording note, linked to /metode |
| Area filter | Hele landet + 9 postcode areas | ~ native select "Postnummerområde" with counts per option (was 10 toggle chips) | = | ~ option ranges with an en dash (2000–2999) |
| Status | live region; loading text | ~ "Viser n af m enheder [i område], nyeste først" | = | = |
| Feed | grouped by day (sticky day heading), rows with name, address, result block, report link; "Vis N flere" | ~ unit-row anatomy, day heading with count, 25 per step (was 60), space reserved while loading (CLS 0) | = | ~ day headings "Onsdag 18.11.2026" in the shared group-heading style (long date stays the group name for SR); "Vis 25 flere (26–50 af 502)" |
| Empty / error | "Ingen kontroller med anmærkninger i dette område i perioden."; LoadError with retry | = | = | = |
| No JS | (blank feed before R1) | + `<noscript>` note that the list needs JavaScript and links to postcode pages | = | = |

## `/metode`

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| Kilde | manifest dl: publisher, dataset + XML + Excel links, fetched, Last-Modified, units/with/without, postcodes, chains, canteens, terms | ~ XML link text "Smileydata.xml" instead of the raw URL; grouped pairs on phones | = | = |
| Refresh note | how the snapshot is made | ~ plain-language copy, no `npm run data` in monospace | = | = |
| Hvad resultaterne betyder | 4 codes + no result with glyphs; retail 3-smiley explanation; own icons note | ~ retail explanation as a 3-row key/value list (same facts, no new mapping claimed) | = | ~ "no result" key block with hairline edge |
| Klage | appeal note with link | = | = | = |
| Hvad Smileykortet ikke viser | 6 refusals | = | = | = |
| Egne valg | CONSTANTS list with source and verified date; share rule | ~ hairline list instead of side rules | = | = |

## `404`

| Item | Details | R1 | R2 | R3 |
|---|---|---|---|---|
| Copy | "Siden findes ikke", explanation, links to search and chains | ~ four hairlined links: search, chains, Seneste, Kantiner | = | = |
| Metadata | (before R1: home title and canonical "/") | ~ own title "Siden findes ikke", no canonical, noindex | = | = |

## `/metode` additions (R3)

| Item | Details | R3 |
|---|---|---|
| Contents | "På denne side": 5 hairlined links to the sections (GOV.UK contents pattern) | + |

## Shared states

| State | Where | R1 | R2 | R3 |
|---|---|---|---|---|
| Loading | UnitList "Henter enheder ...", RecentFeed "Henter seneste anmærkninger ..." | = | = | = |
| Filter no match | UnitList `empty` box with examples | = | = | = |
| Load failed | LoadError with "Prøv igen" | = | = | = |
| Snapshot gone | LoadError "Data er blevet opdateret ... Genindlæs siden" | = | = | = |
| Missing value | no result -> "Intet kontrolresultat offentliggjort"; missing date -> "Ingen dato"; share -> "Ikke beregnet" | = | = | = |
| Retail code 2/3 | "Resultatkode N" + "Ordlyden står i kontrolrapporten" | = | = | = |

## Figures (must stay, each with a source line)

Home: total units, national distribution (5 counts, 4 shares, n, total), chain count. Postcode: units, distribution,
recent rows. Chains: chain count; per chain units, postcodes, share1 + n, remarks 2/3/4, none. Chain: units, postcodes,
name counts, distribution, industry table. Canteens: total, national distribution, 9 areas. Recent: count, window.
Method: manifest figures. Every unit row: result, date, report link, earlier results.

## v2 round 2 (21.11.2026): what moved, what was added

Nothing was removed. Every figure, source line, control and state is still on its page. `+` added, `~` changed or moved.

| Where | Item | v2-R2 |
|---|---|---|
| Every page | H1 | ~ one class `.h1`: 32px on phones, 40px from 1024px on all eight pages (was 32px on four of them at 1440) |
| Every page | Text at 200 % | ~ no sideways scroll at 375 (shrinkable grid column, scrollable count table, breakable chain-row names and quick picks) |
| Result pages, `/kantiner` | Breadcrumb | ~ "Forside / 2200", "Forside / Kæder / CVR …", + "Forside / Kantiner" |
| Result pages, `/kantiner` | List heading and filter label | ~ one element: the H2 wraps the label ("Find et sted i 2200", + "Find en enhed" on chain pages (was the H2 "Alle enheder, efter postnummer"; the order is in the status line), "Find en kantine"). Hint under it, now with "Det du skriver, bliver i din browser." (moved from the status line) |
| `/postnummer/[nr]` | Branche select | ~ its hint "Antal enheder står i parentes" dropped (the counts are in the options); same select, same counts |
| `/postnummer/[nr]` | Recent-remarks jump | ~ a link below 1024px, the same sentence as plain text from 1024px (the target is already on screen there) |
| `/postnummer/[nr]` | "Vis alle n med anmærkning" | ~ stays when open and reads "Skjul de n ældre" (was hidden) |
| `/postnummer/[nr]` | Count line | ~ "888 enheder i smileydata" (the unit word used in the sentence under it) |
| UnitList (all list pages) | Filter and Branche | ~ never disabled while loading; typed text applies when the file arrives. Disabled only for a replaced data snapshot (box above says reload) |
| UnitList | Status line | ~ shorter ("Viser 25 af 888 enheder, efter navn."), two lines reserved on phones; no-match sentence in the status line; without JavaScript "Viser 25 af 888 …" instead of "Henter enheder ..." |
| UnitList | Pager | ~ shown only once the file has loaded (was a disabled button before load, after an error and without JavaScript); focus moves to the first new row |
| UnitList | Load error | ~ "Filteret og resten af listen kunne ikke hentes. De første 25 af 888 står herunder." + "Prøv igen" (focus back to the field after a successful retry) |
| UnitList | No-JS note | + noscript: "Filteret og resten af listen kræver JavaScript. Uden JavaScript vises de første 25." |
| UnitList | Search | ~ also matches postcode and town ("2650" finds the Hvidovre canteens) |
| Chain names | Label | ~ `chainLabel()` rule (DESIGN.md section 4): 169 of 297 keep a name, 128 are labelled "CVR 12345678". The counted first words are unchanged and listed in "Om overskriften" and, for CVR-labelled rows, in the `/kaeder` row text |
| `/kaede/[cvr]` | Count line | ~ starts "CVR …:" only when the H1 is a name |
| `/kaede/[cvr]` | Group and unit headings | ~ unit names are h4 under the h3 postcode group headings |
| `/kaeder` | Reference row | + "Hele landet 97,9 % af 51.979" with a 4px share bar, above the list in every sort |
| `/kaeder` | Sort | ~ bold "Sorter efter" label; accessible names carry the direction; button width fixed; by share, chains with under 10 rated units go after the others (status line says so) |
| `/kaeder` | Filter | ~ hint "Fx netto, matas eller …" ("kommune" matched nothing); also searches the counted first words; no-match in the status line, legend hidden when empty |
| `/kaeder` | Chain without a share | ~ "Ikke beregnet" alone (was "Ikke beregnet af 0") |
| `/seneste` | Layout | ~ the result-page pattern: header (period line, the answer with the national split by code and a link to `/metode#betyder`, short source), feed, evidence column |
| `/seneste` | Area overview | + "Efter postnummerområde": count per area with the split by code, fixed area order, short source line |
| `/seneste` | Notes | ~ the order/retail/appeal note moved to "Om listen" in the evidence column (same words), with the full source line |
| `/seneste` | Area select | ~ 44px like every other select; the choice is kept in the address (`?omraade=8`) and read back on load |
| `/seneste` | Rows without JavaScript | + the first 25 rows and day counts are in the static HTML (was an empty list and an endless "Henter ...") |
| `/` | Town search | ~ matches ordered by unit count ("Frederiksberg" opens 2000); "8000 Aarhus" takes the postcode |
| `/` | Chain hint | ~ only when the typed word starts one of the chain's own names (generic words never match) |
| `/` | Empty "Vis" | ~ the message opens in the panel (`role="alert"`), nothing moves |
| `/` | Index load error | ~ shown only after typing or "Vis", with "Prøv igen"; a typed four-digit postcode still opens its page |
| `/` | Escape | ~ closes the panel from a suggestion link too |
| `/` | Chain picker | ~ named chains first, then CVR-labelled ones; + noscript link to `/kaeder`; error has `role="alert"` |
| Metode links | Link text | ~ "Hvad resultaterne betyder" everywhere (was three names) |
| `/kantiner` | Title, anchor | ~ title "…for enheder med “kantine” i navnet"; header link "Hvad tæller som kantine" (matches its target) |
| 404 | Copy, meta | ~ generic first sentence; own OG/Twitter title and description |

Re-check at the end of v2 round 2: `.orchestra/inventory-check.mjs` loads every page of this file on the built site and
asserts the listed test ids and figures (results under "Checks" in ROUNDS.md).

## v2 round 1 (21.11.2026): what moved, what was added

Nothing was removed. Every figure, source line, control and state above is still on the page; the rows below say where
it went. `+` added, `~` changed or moved.

| Where | Item | v2-R1 |
|---|---|---|
| Result pages (postcode, chain, canteens) | Distribution block | ~ split in two: the **answer** in the header (`Answer`: sentence, 12px bar, country line) and **"Antal og andele pr. resultat"** (table, code 2/3 note, n note) in the evidence column, open at every width (was behind a toggle below 1024px). Same figures, same `data-figure` names |
| Result pages | Country line | + "Hele landet til sammenligning: 97,9 % af 51.979" under the bar (national share and n from the manifest, the home page's figures) |
| Result pages | Comparison | + section "Sammenlignet med hele landet": two share rows (the place and the country) on one scale, units, remarks, no result, short source line |
| Result pages | Layout | ~ `.result-grid`: header and finder left, evidence column right from the top at 1024px; on phones header, finder, evidence. Replaces `.pc-grid` and `.chain-grid` |
| Result pages | Source lines | ~ + a short line closing the header; short under the list and each evidence block; the full line once, at the end of the evidence column (end of the page on phones) |
| Result pages | Jump link "Find en enhed blandt de N" / "Find en kantine blandt de N" | ~ superseded: the finder is the block right under the header at every width (filter field at y~700 at 375). The count stays in the header count line and the list status |
| `/` | Lead | ~ reworded, same figure (`data-figure="units"`) |
| `/` | Suggestions, not-found and no-match messages, index load error | ~ open in a panel over the quick picks (`.pc-panel`), so typing moves nothing; Escape clears the field; one polite live announcement |
| `/` | No-match message | ~ says the field takes postcodes and towns and how to find a place by name; + up to 3 chains whose label starts with the typed word, as links; "Vis" opens the first chain when no postcode matches; link to "Andre indgange" |
| `/` | Empty "Vis" | + "Skriv et postnummer eller begyndelsen af et bynavn først." next to the field, focus back in it (it did nothing before) |
| Result pages | Code explanation | + "Hvad koderne betyder" link (to `/metode#betyder`) on the country line, in the first viewport |
| `/` | Quick picks | ~ always rendered; hidden with their space kept and `inert` while the panel is open |
| `/` | "Andre indgange" | + section: the chain picker and its "alle 297 kæder" link (moved in), + "Seneste anmærkninger" with the 30-day count, + "Kantiner" with the canteen count; short source line |
| `/postnummer/[nr]` | Header | ~ count line shorter ("888 fødevarevirksomheder i smileydata"); answer; recent link reworded "13 af de 22 med anmærkning fik den de seneste 30 dage" (singular and zero cases handled) |
| `/postnummer/[nr]` | List | ~ heading "Find et sted i 2200" (was "Alle enheder i 2200"); hint "Navn, vej eller begge: “pizza jagtvej”" |
| `/postnummer/[nr]` | Evidence column | ~ recent remarks (5 + "Vis alle n"), comparison, count table, full source line |
| `/kaede/[cvr]` | Header | ~ count line + link "Om overskriften"; answer; "Efter branche (n)" jump below 1024px |
| `/kaede/[cvr]` | Label note | ~ moved, same words, to "Om overskriften" at the end of the evidence column (linked from the header), so the filter is in the first phone screen (y 829 -> 757) |
| `/kaede/[cvr]` | Evidence column | ~ industries (share rows), comparison, count table, full source line |
| `/kantiner` | Header | ~ one sentence ("1.125 enheder i smileydata har “kantine” i navnet. Sådan er de fundet."); answer; "Efter postnummerområde (9)" jump below 1024px |
| `/kantiner` | Name rule | ~ moved, same words, to "Hvad tæller som kantine" at the end of the evidence column (linked from the header) |
| `/kantiner` | List | ~ heading "Find en kantine" (was "Alle kantiner"); hint "Fx firmaets navn, vejnavnet eller begge" |
| `/seneste` | Status line | ~ with an area chosen, its split by code: "Viser 25 af 94 enheder i postnumre 8000–8999 (kode 2: …), nyeste først" |
| `/kaeder` | Sort by share | ~ chains without a share ("Ikke beregnet") last in both directions |
| `/seneste` | Code counts in the header | ~ prefixed "Hele landet:" (the status line carries the area's split) |
| UnitList | No-match text | ~ "Prøv en kortere del af navnet eller vejnavnet" (the pizza/nørrebrogade examples were wrong on canteen and chain pages) |
| UnitList | Filter hint | ~ per page (`filterHint`); chain pages "Fx vejnavnet eller en del af navnet" |

Re-check at the end of v2 round 1: walked every row of this file against the built site (`out/`, 21.11.2026). All
figures, source lines, controls and states are present; covered by the existing e2e suite plus `tests/e2e/v2r1.spec.ts`.

## Round 2 re-check (21.11.2026, end of round)

Walked every row against the built site. Nothing was dropped. One feature moved: the home page no longer opens a postcode's list inline. Choosing
a postcode opens `/postnummer/<nr>`, which already had everything the inline list had (heading, filter, status line,
rows with result, date and report link, "Vis 25 flere", load and snapshot errors), plus the full distribution and the
recent remarks. The one-line home summary is replaced by that page's distribution, which now leads with the same figures
in a sentence (share without remarks with n, units with a remark). Old `#postnummer=` links still work: they open the
page. The national block on home is now always visible. Every source line is still there: the postcode page keeps 3
(the full one moved from the distribution to the end of the page), home keeps 2. Covered by `tests/e2e/search.spec.ts`
(rewritten for the new flow) and `tests/e2e/round2.spec.ts`.

## Round 1 re-check (21.11.2026, end of round)

Walked every row above against the built site: every route, control, state, figure and source line is still present.
One near-miss caught during the re-check: hiding the industry table's "Enheder" column at >= 1024px (to cut
hyphenation) would have dropped a figure, so it was reverted. The column is shown from 480px as before. The national
distribution on home is hidden only while a postcode list is open, and it is back on reload or when the search is cleared.
