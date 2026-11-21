# Smileykortet: inventory

Every route, section, control, figure, state and no-JS behaviour. A redesign round may not drop anything listed here.
Status columns: `=` unchanged, `+` added in that round, `~` changed (still present). Re-checked at the end of each round.

Snapshot used for the round 1 audit: data fetched 18.11.2026 kl. 14.17, 58.909 units, 958 postcodes, 297 chains,
502 recent remarks, 1.125 canteens.

## Global (every page)

| Item | Details | R1 | R2 |
|---|---|---|---|
| Skip link | "Gå til indhold" -> `#indhold`, visible on focus | = | = |
| Header | Mark (two linked map tiles) + live wordmark "Smileykortet" -> `/`; nav Kæder, Seneste, Kantiner, Metode (ink) | ~ current section marked with `aria-current` + underline (chain pages = Kæder) | = |
| Footer | Independent tool, official source findsmiley.dk; not affiliated; results can be appealed; no cookies; link to /metode | ~ adds the data stamp ("Data hentet fra Fødevarestyrelsen ..."); pinned to the bottom on short pages | = |
| Source line | `data-testid="source"` under every block with figures: publisher, Smileydata link, extra scope, "Data hentet", full variant adds Last-Modified + "kan være ændret" + findsmiley.dk | ~ full variant adds the data age ("for n dage siden") after hydration; one hairline after lists; capped at 40rem; extra short line under the intro of /kaeder and /seneste | = |
| Metadata | Unique title + description per page, canonical from `SITE_URL`, OG image `/og.png`, `lang="da"`, robots noindex until a real domain | ~ Twitter title/description per page (`pageMeta`); 404 has its own title, no canonical, noindex | = |
| Sitemap / robots | `sitemap.xml` with all static pages (1.260 URLs); robots disallow until domain | ~ `lastmod` = data fetch date | = |
| Dark mode | `prefers-color-scheme: dark` tokens | = | = |
| Privacy | No cookies, no third-party requests, typed text never sent | = | = |
| Distribution block | Bar + table (4 codes + no result, counts, shares), n and total note (home, postcode, chain, canteens) | = | ~ mixed populations get one line explaining "Resultatkode 2 og 3" (same facts as /metode, links there); home and postcode pages lead with a one-sentence answer |
| Unit row | Name, address, industry, result block (glyph, official text, date), report link, "Tidligere (n)" | = | ~ layout follows the list width (container query, 600px = the old 640px viewport rule), so rows stack in narrow columns; text and date share a line in the block when they fit |
| Form fields | Search, filters, selects (`.field`) | = | ~ 2px ink border (was 1px muted), lighter while disabled (loading) |

## `/` Home

| Item | Details | R1 | R2 |
|---|---|---|---|
| H1 + lead | "Fødevarekontrol i dit postnummer"; lead with total units (`data-figure="units"`) | = | ~ title and lead span the page; search and national block start on one line below it |
| Postcode summary | (new) after choosing: share bar over units with a result + "Ingen anmærkninger ...: x % af n", remarks, no result | + | ~ moved: the postcode page's distribution (with a one-sentence answer) replaces this one-line copy, since choosing a postcode opens that page |
| Postcode search | Label "Postnummer eller by", input (inputmode search, placeholder "fx 2200 eller Aarhus"), button "Vis" | = | ~ opens `/postnummer/<nr>` (exact postcode, or the first suggestion); field has a 2px ink border |
| Suggestions | Up to 8 postcodes by prefix (digits) or town prefix (accent/Danish-letter folding), with unit count | = | ~ hairline rows, each a link to the postcode page; a line above says how many match and which one "Vis" opens |
| Quick picks | Six postcodes with most units, 2 cols phone / 3 cols >= 640px | ~ real links to `/postnummer/<nr>` (work without JS); JS opens the list inline as before | ~ links to the postcode page with and without JS (no inline list) |
| Unknown 4-digit postcode | "Der er ingen fødevarevirksomheder med postnummer N i datasættet." | = | = |
| No match for a town | (missing before R1: pressing Vis did nothing) | + "Ingen postnumre eller byer matcher ..." | = |
| Index load error | LoadError "Postnumrene kunne ikke hentes" | = | = |
| Chosen postcode | H2 "2200 København N", link to postcode page, UnitList (filter, status, rows, "Vis 25 flere") | ~ list shares the 40rem measure | ~ moved: the postcode page has the same list, filter, status and paging, plus distribution, recent remarks and the new industry select |
| Hash state | `#postnummer=2200` restored on load | = | ~ an old `#postnummer=2200` link opens `/postnummer/2200`; an unknown postcode stays on the search with the not-found message |
| Source line (full) | under search | = | = (under search and chain picker) |
| Aside: chain picker | Native select of 297 chains (label, CVR, units) + "Åbn"; link "alle 297 kæder" | ~ label "Vælg en kæde" (it never accepted a typed CVR) | ~ moved to the left column under the search (the second way in), 44px field |
| Aside: Hele landet | Distribution (bar + table: 4 codes + no result, counts, shares, n, total) + short source line | ~ hidden while a postcode is open (its own summary replaces it); shown on load and after clearing the search | ~ always shown (no inline list hides it); first in the right column; one-sentence answer above the bar; code 2/3 note |
| No JS | Page, figures, quick-pick links, chain links readable; search needs JS | ~ quick picks now navigate without JS; `<noscript>` hint | = |

## `/postnummer/[nr]` (958 static pages)

| Item | Details | R1 | R2 |
|---|---|---|---|
| Breadcrumb | Forside / Postnummer | = | ~ "Søg et andet postnummer" on the same line (goes to `/` with the cursor in the field) |
| H1 + lead | "2200 København N", unit count | = | = |
| Jump link | "Find en enhed blandt de N" -> `#alle` | = | ~ shown below 1024px only (the list starts beside the distribution from there); + link to the recent remarks with their count |
| Distribution | "Seneste kontrolresultat", sticky at >= 1024px, full source line | = | ~ one-sentence answer above the bar (share without remarks with n, units with a remark); code 2/3 note; no longer sticky; short source line |
| Recent remarks | "Anmærkninger de seneste 30 dage", compact rows newest first; empty state `no-recent` | ~ 5 newest shown, the rest behind a native "Vis alle n med anmærkning" (all rows in the HTML); dates as 18.11.2026 | ~ after the unit list on phones, under the distribution from 1024px (left column); rows stack in that column |
| All units | UnitList with first 25 rendered statically (no JS), rest loaded from `/data/pc/<nr>.json` | = | ~ right after the distribution on phones, beside it from 1024px; + native "Branche" select with counts; "Vis 25 flere (26–50 af 888)" |
| Source lines | 3 (distribution full, recent short, list short) | = | ~ still 3: distribution short, list short, recent remarks full (closes the page) |

## `/kaeder`

| Item | Details | R1 | R2 |
|---|---|---|---|
| H1 + lead | count of CVRs with 10+ units; explanation (CVR = chain, label from names, share of rated, no ranking of single units) | = | = |
| Sort | Enheder (default, desc), Andel (accessible name "Andel uden anmærkninger"), Navn (first click A-Z); `aria-pressed`, direction text for SR | ~ shorter visible labels, one row at 375px | = |
| Chain rows | Link to `/kaede/<cvr>`, CVR, units, postcodes, share without remarks with n, remarks split 2/3/4, no result | ~ share right-aligned "x % af n", 4px share bar (base n), remarks spelled out, column legend | = |
| Source line (full) | | = | = |
| No JS | List renders in default order; sort needs JS | = | = |

## `/kaede/[cvr]` (297 static pages)

| Item | Details | R1 | R2 |
|---|---|---|---|
| Breadcrumb | Kæder / CVR | = | = |
| H1 + lead | label, CVR, units, postcodes; note on how the label is derived (names with counts) | = | = |
| Jump link | "Find en enhed blandt de N" -> `#enheder` | = | = |
| Distribution | full source line | = | = |
| Industry table | when > 1 industry: units (>= 480px), share without remarks with "af n", remarks count | ~ share on one line, headers spelled out, missing share "–" (SR: "Intet kontrolresultat") | = |
| Units | UnitList grouped by postcode with sticky group headers and counts; first 25 static | = | = |
| Mobile order | distribution, units, industries | = | = |

## `/kantiner`

| Item | Details | R1 | R2 |
|---|---|---|---|
| H1 + lead + rule note | canteen count, name-based rule, what is excluded | = | = |
| National distribution | + full source line | = | = |
| By postcode area | 9 areas: units, share without remarks with n, remarks, no result | ~ 4px share bar; "af n" wording; short source line | = |
| Find a canteen | UnitList over canteens, label "Søg på navn, firma eller adresse", first 25 static | = | = |

## `/seneste`

| Item | Details | R1 | R2 |
|---|---|---|---|
| H1 + lead | count, window from-to, "Nyeste først"; note "efter dato, ikke en rangering", appeal note | = | = |
| Area filter | Hele landet + 9 postcode areas | ~ native select "Postnummerområde" with counts per option (was 10 toggle chips) | = |
| Status | live region; loading text | ~ "Viser n af m enheder [i område], nyeste først" | = |
| Feed | grouped by day (sticky day heading), rows with name, address, result block, report link; "Vis N flere" | ~ unit-row anatomy, day heading with count, 25 per step (was 60), space reserved while loading (CLS 0) | = |
| Empty / error | "Ingen kontroller med anmærkninger i dette område i perioden."; LoadError with retry | = | = |
| No JS | (blank feed before R1) | + `<noscript>` note that the list needs JavaScript and links to postcode pages | = |

## `/metode`

| Item | Details | R1 | R2 |
|---|---|---|---|
| Kilde | manifest dl: publisher, dataset + XML + Excel links, fetched, Last-Modified, units/with/without, postcodes, chains, canteens, terms | ~ XML link text "Smileydata.xml" instead of the raw URL; grouped pairs on phones | = |
| Refresh note | how the snapshot is made | ~ plain-language copy, no `npm run data` in monospace | = |
| Hvad resultaterne betyder | 4 codes + no result with glyphs; retail 3-smiley explanation; own icons note | ~ retail explanation as a 3-row key/value list (same facts, no new mapping claimed) | = |
| Klage | appeal note with link | = | = |
| Hvad Smileykortet ikke viser | 6 refusals | = | = |
| Egne valg | CONSTANTS list with source and verified date; share rule | ~ hairline list instead of side rules | = |

## `404`

| Item | Details | R1 | R2 |
|---|---|---|---|
| Copy | "Siden findes ikke", explanation, links to search and chains | ~ four hairlined links: search, chains, Seneste, Kantiner | = |
| Metadata | (before R1: home title and canonical "/") | ~ own title "Siden findes ikke", no canonical, noindex | = |

## Shared states

| State | Where | R1 | R2 |
|---|---|---|---|
| Loading | UnitList "Henter enheder ...", RecentFeed "Henter seneste anmærkninger ..." | = | = |
| Filter no match | UnitList `empty` box with examples | = | = |
| Load failed | LoadError with "Prøv igen" | = | = |
| Snapshot gone | LoadError "Data er blevet opdateret ... Genindlæs siden" | = | = |
| Missing value | no result -> "Intet kontrolresultat offentliggjort"; missing date -> "Ingen dato"; share -> "Ikke beregnet" | = | = |
| Retail code 2/3 | "Resultatkode N" + "Ordlyden står i kontrolrapporten" | = | = |

## Figures (must stay, each with a source line)

Home: total units, national distribution (5 counts, 4 shares, n, total), chain count. Postcode: units, distribution,
recent rows. Chains: chain count; per chain units, postcodes, share1 + n, remarks 2/3/4, none. Chain: units, postcodes,
name counts, distribution, industry table. Canteens: total, national distribution, 9 areas. Recent: count, window.
Method: manifest figures. Every unit row: result, date, report link, earlier results.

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
