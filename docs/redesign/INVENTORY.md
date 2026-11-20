# Smileykortet: inventory

Every route, section, control, figure, state and no-JS behaviour. A redesign round may not drop anything listed here.
Status column: `=` unchanged, `+` added in that round, `~` changed (still present). Re-checked at the end of each round.

Snapshot used for the round 1 audit: data fetched 18.11.2026 kl. 14.17, 58.909 units, 958 postcodes, 297 chains,
502 recent remarks, 1.125 canteens.

## Global (every page)

| Item | Details | R1 |
|---|---|---|
| Skip link | "Gå til indhold" -> `#indhold`, visible on focus | = |
| Header | Mark (two linked map tiles) + live wordmark "Smileykortet" -> `/`; nav Kæder, Seneste, Kantiner, Metode (ink) | ~ current page marked with `aria-current` |
| Footer | Independent tool, official source findsmiley.dk; not affiliated; results can be appealed; no cookies; link to /metode | ~ adds the data stamp ("Data hentet ...") |
| Source line | `data-testid="source"` under every block with figures: publisher, Smileydata link, extra scope, "Data hentet", full variant adds Last-Modified + "kan være ændret" + findsmiley.dk | ~ full variant adds the data age ("for n dage siden") after hydration |
| Metadata | Unique title + description per page, canonical from `SITE_URL`, OG image `/og.png`, `lang="da"`, robots noindex until a real domain | ~ twitter title/description per page; 404 has its own title and no canonical |
| Sitemap / robots | `sitemap.xml` with all static pages (1.260 URLs); robots disallow until domain | ~ `lastmod` = data fetch date |
| Dark mode | `prefers-color-scheme: dark` tokens | = |
| Privacy | No cookies, no third-party requests, typed text never sent | = |

## `/` Home

| Item | Details | R1 |
|---|---|---|
| H1 + lead | "Fødevarekontrol i dit postnummer"; lead with total units (`data-figure="units"`) | = |
| Postcode search | Label "Postnummer eller by", input (inputmode search, placeholder "fx 2200 eller Aarhus"), button "Vis" | = |
| Suggestions | Up to 8 postcodes by prefix (digits) or town prefix (accent/Danish-letter folding), with unit count | = |
| Quick picks | Six postcodes with most units, 2 cols phone / 3 cols >= 640px | ~ real links to `/postnummer/<nr>` (work without JS); JS opens the list inline as before |
| Unknown 4-digit postcode | "Der er ingen fødevarevirksomheder med postnummer N i datasættet." | = |
| No match for a town | (missing before R1: pressing Vis did nothing) | + "Ingen postnumre eller byer matcher ..." |
| Index load error | LoadError "Postnumrene kunne ikke hentes" | = |
| Chosen postcode | H2 "2200 København N", link to postcode page, UnitList (filter, status, rows, "Vis 25 flere") | = |
| Hash state | `#postnummer=2200` restored on load | = |
| Source line (full) | under search | = |
| Aside: chain picker | Native select of 297 chains (label, CVR, units) + "Åbn"; link "alle 297 kæder" | = |
| Aside: Hele landet | Distribution (bar + table: 4 codes + no result, counts, shares, n, total) + short source line | = |
| No JS | Page, figures, quick-pick links, chain links readable; search needs JS | ~ quick picks now navigate without JS; `<noscript>` hint |

## `/postnummer/[nr]` (958 static pages)

| Item | Details | R1 |
|---|---|---|
| Breadcrumb | Forside / Postnummer | = |
| H1 + lead | "2200 København N", unit count | = |
| Jump link | "Find en enhed blandt de N" -> `#alle` | = |
| Distribution | "Seneste kontrolresultat", sticky at >= 1024px, full source line | = |
| Recent remarks | "Anmærkninger de seneste 30 dage", compact rows newest first; empty state `no-recent` | = |
| All units | UnitList with first 25 rendered statically (no JS), rest loaded from `/data/pc/<nr>.json` | = |
| Source lines | 3 (distribution full, recent short, list short) | = |

## `/kaeder`

| Item | Details | R1 |
|---|---|---|
| H1 + lead | count of CVRs with 10+ units; explanation (CVR = chain, label from names, share of rated, no ranking of single units) | = |
| Sort | Flest enheder (default, desc), Andel uden anmærkninger, Navn (first click A-Z); `aria-pressed`, direction text for SR | = |
| Chain rows | Link to `/kaede/<cvr>`, CVR, units, postcodes, share without remarks with n, remarks split 2/3/4, no result | = |
| Source line (full) | | = |
| No JS | List renders in default order; sort needs JS | = |

## `/kaede/[cvr]` (297 static pages)

| Item | Details | R1 |
|---|---|---|
| Breadcrumb | Kæder / CVR | = |
| H1 + lead | label, CVR, units, postcodes; note on how the label is derived (names with counts) | = |
| Jump link | "Find en enhed blandt de N" -> `#enheder` | = |
| Distribution | full source line | = |
| Industry table | when > 1 industry: units (>= 480px), share without remarks with "af n", remarks count | = |
| Units | UnitList grouped by postcode with sticky group headers and counts; first 25 static | = |
| Mobile order | distribution, units, industries | = |

## `/kantiner`

| Item | Details | R1 |
|---|---|---|
| H1 + lead + rule note | canteen count, name-based rule, what is excluded | = |
| National distribution | + full source line | = |
| By postcode area | 9 areas: units, share without remarks with n, remarks, no result | = |
| Find a canteen | UnitList over canteens, label "Søg på navn, firma eller adresse", first 25 static | = |

## `/seneste`

| Item | Details | R1 |
|---|---|---|
| H1 + lead | count, window from-to, "Nyeste først"; note "efter dato, ikke en rangering", appeal note | = |
| Area filter | Hele landet + 9 postcode areas (toggle buttons, `aria-pressed`) | = |
| Status | "N kontroller med anmærkninger [i område]" (live region); loading text | = |
| Feed | grouped by day (sticky day heading), rows with name, address, result block, report link; 60 per step, "Vis N flere" | ~ row uses the same info / result / action layout as unit rows |
| Empty / error | "Ingen kontroller med anmærkninger i dette område i perioden."; LoadError with retry | = |
| No JS | (blank feed before R1) | + `<noscript>` note that the list needs JavaScript and links to postcode pages |

## `/metode`

| Item | Details | R1 |
|---|---|---|
| Kilde | manifest dl: publisher, dataset + XML + Excel links, fetched, Last-Modified, units/with/without, postcodes, chains, canteens, terms | = |
| Refresh note | how the snapshot is made | ~ plain-language copy, no `npm run data` in monospace |
| Hvad resultaterne betyder | 4 codes + no result with glyphs; retail 3-smiley explanation; own icons note | = |
| Klage | appeal note with link | = |
| Hvad Smileykortet ikke viser | 6 refusals | = |
| Egne valg | CONSTANTS list with source and verified date; share rule | = |

## `404`

| Item | Details | R1 |
|---|---|---|
| Copy | "Siden findes ikke", explanation, links to search and chains | ~ adds the six quick-pick links' destination (search) and Seneste/Kantiner |
| Metadata | (before R1: home title and canonical "/") | ~ own title "Siden findes ikke", no canonical, noindex |

## Shared states

| State | Where | R1 |
|---|---|---|
| Loading | UnitList "Henter enheder ...", RecentFeed "Henter seneste anmærkninger ..." | = |
| Filter no match | UnitList `empty` box with examples | = |
| Load failed | LoadError with "Prøv igen" | = |
| Snapshot gone | LoadError "Data er blevet opdateret ... Genindlæs siden" | = |
| Missing value | no result -> "Intet kontrolresultat offentliggjort"; missing date -> "Ingen dato"; share -> "Ikke beregnet" | = |
| Retail code 2/3 | "Resultatkode N" + "Ordlyden står i kontrolrapporten" | = |

## Figures (must stay, each with a source line)

Home: total units, national distribution (5 counts, 4 shares, n, total), chain count. Postcode: units, distribution,
recent rows. Chains: chain count; per chain units, postcodes, share1 + n, remarks 2/3/4, none. Chain: units, postcodes,
name counts, distribution, industry table. Canteens: total, national distribution, 9 areas. Recent: count, window.
Method: manifest figures. Every unit row: result, date, report link, earlier results.
