# Smiley data: what we verified

All checks below were made live on **2026-11-18** (Europe/Copenhagen) from this machine with `curl` and a streaming
parse of the full file. No prep note existed (`grok-prep/out/sm-data.md` was missing), so this is our own research.
The memo's claims are marked confirmed or corrected.

## Files

| File | URL | HTTP | Size | Content-Type | Last-Modified |
|---|---|---|---|---|---|
| XML (used) | https://pub.fvst.dk/publikationer/Smileydata.xml | 200 | 59,932,191 bytes | `text/xml` | Wed, 18 Nov 2026 13:03:28 GMT |
| Excel | https://pub.fvst.dk/publikationer/Smileydata.xlsx | 200 | 7,018,361 bytes | `application/vnd.openxmlformats-officedocument.spreadsheetml.sheet` | Wed, 18 Nov 2026 13:03:28 GMT |

- No key, no login. Served from Azure Blob Storage (`x-ms-blob-type: BlockBlob`), with `ETag` and `Content-MD5`.
- Official landing page that links both files: https://www.findsmiley.dk/om-smiley/statistik-og-data/hent-smileydata (HTTP 200).
- Update frequency is not stated on the page. The memo's "rebuilt daily / multiple times daily" is unverified; we saw a
  Last-Modified of the same day. The pipeline records Last-Modified and ETag on every fetch.
- The XLSX has the same 21 columns (header row with spaces instead of underscores, dates as Excel serials) and the
  same 58,909 data rows (`dimension ref="A1:U58910"`). We use the XML with a streaming parser (`sax` 1.6.1, no known
  advisories), so no spreadsheet parser is needed.
- No API exists (searched findsmiley.dk, data.gov.dk, opendata.dk); the two files are the only official route.

## Structure and fields

`<Root>` with one `<Row>` per unit. An empty cell is an omitted element. Real example (first row of the file, a
limited company):

| Field | Example | Notes |
|---|---|---|
| `ID_nummer` | `505365` | **Stable unit id.** Unique in all 58,909 rows. Used for the report URL. |
| `CVR_nummer` | `34221510` | Missing on 1,022 rows. Used for the chain rollup. |
| `P_nummer` | `1017453234` | Production unit number. Missing on 1,633 rows. **Not kept** (not needed for lookup). |
| `Smileybranche` | `Restauranter, kantiner, takeaway, værtshuse m.fl.` | 26 values. Shown as the unit's industry. |
| `FVST_branchenummer` | `DD.56.10.99` | 60 codes; maps 1:1 to `Smileybranche`, `FVST_branche` and `Virksomhedstype` (checked by the fetch script). |
| `FVST_branche` | `Serveringsvirksomhed - Restauranter m.v.` | |
| `Virksomhedstype` | `Detail` | `Detail` 48,934 or `Engros` 9,975. |
| `Virksomhed` | `Ny Asien Jyllinge ApS` | Unit name as published. Often includes an owner's name for sole proprietorships. |
| `Adresse` | `Strandpromenaden 10` | |
| `Postnummer` | `4040` | 958 valid 4-digit postcodes; 4 rows have `0`. |
| `By` | `Jyllinge` | |
| `Seneste_kontrol_resultat` | `1` | Latest result, code 1-4. Missing on 6,930 rows. |
| `Seneste_kontrol_dato` | `08/30/2023` | **US order MM/DD/YYYY**, no time. Missing on 6,929 rows. |
| `Næstseneste_…`, `Tredjeseneste_…`, `Fjerdeseneste_kontrol_resultat` / `_dato` | `1` / `08/23/2022` | 2nd to 4th latest. |
| `URL` | `https://findsmiley.dk/505365` | Report page. Equals `https://findsmiley.dk/<ID_nummer>` on every row today. |
| `Reklamebeskyttelse` | `0` | `1` on 23,732 rows (40 %). **Not kept**; only counted in the manifest. |

There are **no phone, email or contact fields** in the dump. There is **no elite field**: the memo's "elite status" is
wrong. findsmiley.dk says "Elitesmiley'en udgik, og er ikke længere en del af smileyordningen"
(https://www.findsmiley.dk/om-smiley).

## Counts (fetch of 2026-11-18)

- Rows: **58,909** (memo said "about 59,000": confirmed).
- Latest result: 1 = 50,877; 2 = 919; 3 = 34; 4 = 149; none = 6,930.
- 10 rows have a date without a result in one of the four positions (for example unit 1252015: latest date
  12/31/2025, no code). We keep the date and show "Intet kontrolresultat offentliggjort".
- No inner gaps: if a position is empty, all later positions are empty too.
- 297 CVR numbers have 10 or more units (largest: 1,072 units under CVR 35954716).

## What the result codes mean

Verbatim from https://www.findsmiley.dk/om-smiley/det-betyder-ikonerne (HTTP 200, verified 2026-11-18 and 2026-12-01), numbered list:

1. "Ingen anmærkninger"
2. "Indskærpelse"
3. "Påbud, forbud eller tvangsbøder"
4. "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget"

For retail (`Detail`) findsmiley.dk shows three smileys since the scale change ("Skalaen blev justeret fra fire til tre
smiley'er … Det lille smil er udgået", https://www.findsmiley.dk/om-smiley): "Ingen anmærkninger", "Indskærpelse,
påbud, forbud eller tvangsbøder", "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget".
The dump still uses codes 1-4 for retail rows, and Fødevarestyrelsen's official sanctions page
(https://www.foedevarestyrelsen.dk/kost-og-foedevarer/kontrol/kontrollens-virkemidler/hvilke-sanktioner-maa-foedevarestyrelsen-bruge,
HTTP 200, verified live 2026-12-01) confirms how the report numbers map to both retail and wholesale:

- Code 2 = "Indskærpelse": "En indskærpelse resulterer i, at der på kontrolrapporten står et 2-tal. For restauranter og fødevarebutikker betyder en indskærpelse en smiley med lige mund på kontrolrapporten."
- Code 3 = "Påbud, forbud eller tvangsbøder": "Et påbud resulterer i, at der på kontrolrapporten står et 3-tal. For restauranter og fødevarebutikker betyder et påbud en smiley med en lige mund." (Same for "Forbud".)
- Code 4 = "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget": "står et 4-tal ... en smiley med en sur mund."

Because all four codes have official plain-language meanings, the site uses Fødevarestyrelsen's exact wording in every
summary, distribution, chart and unit row (never unexplained "Resultatkode 2/3"). Mixed/retail distributions carry a
short footnote noting that findsmiley.dk groups codes 2 and 3 under the middle retail smiley and linking to `/metode#betyder`.
The site never shows official smiley artwork; the current smiley is always in the linked report on findsmiley.dk.

## Units with no inspection

findsmiley.dk shows a "Fødevarekontrol" icon for these: "Denne virksomhed er registreret hos Fødevarestyrelsen.
Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav"
(retail; wholesale: "…har endnu ikke fået kontrol"). The site shows "Intet kontrolresultat offentliggjort" and counts
them separately, never as result 1 or as 0.

## Canteens

There is **no canteen industry code**. Canteens sit mostly under `DD.56.10.99 Serveringsvirksomhed - Restauranter m.v.`
(974 of the units named "kantine…"), `DD.56.29.00 … Institutionskøkkener` (104), catering and others. Rule used: the
name contains "kantine" (case-insensitive), excluding head-office registrations (`EE.46.17…`): **1,125 units**. Known
gap: canteens run by caterers under another name (e.g. "Compass Group … hos …") are missed. The rule is listed on
`/metode` and in `src/lib/constants.ts`.

## Terms for reuse (quoted)

https://www.findsmiley.dk/om-smiley/statistik-og-data/hent-smileydata (HTTP 200, read 2026-11-18):

> Betingelser for anvendelse af data
> Anvendelse af smileydata fra Fødevarestyrelsen tilgængelig på findsmiley.dk er omfattet af vilkår for
> videreanvendelse af offentlige data.
> Vilkårene er suppleret med følgende betingelser:
> - Du skal angive Fødevarestyrelsen som kilde
> - Du må ikke anvende Fødevarestyrelsens logo
> - Hvis der vises smiley'er for enkelte virksomheder, skal disse til enhver tid svare til virksomhedens aktuelle smiley
> - Du skal overholde designkravene til anvendelse af smileysymbolerne

The general terms point to Digitaliseringsstyrelsen, https://digst.dk/data/videreanvendelse-af-offentlige-data/
(HTTP 200). No named licence (CC0, CC BY) is given. The same page notes: "Kontrolrapporter og kontrolresuméer fra før
den 24. januar 2012 vises ikke på findsmiley.dk".

**Reuse is allowed with these conditions, so the site uses the real data (no sample fixture).** How we comply:
credit "Fødevarestyrelsen" in every source line; no FVST logo anywhere; no smiley symbols at all (own neutral glyphs
plus the official text), because a snapshot cannot guarantee "til enhver tid … aktuelle smiley"; every result shows
its inspection date, the fetch date and the file's Last-Modified, and links to the live report.

### May the smiley symbols be used?

The symbol page (https://www.findsmiley.dk/om-smiley/vejledning-til-virksomheder/saadan-henter-du-smileysymboler,
HTTP 200) addresses food businesses: "Smileysymbolerne kan anvendes af fødevarevirksomheder ved for eksempel omtale af
smileyordningen / markedsføring af virksomhedens kontrolresultater" and "den viste smiley til enhver tid skal svare
til virksomhedens aktuelle smiley". It sets design rules (green Pantone 341 / #007953, no background except white on
maps in apps). The data terms imply third parties may show symbols if they follow those rules and keep them current.
**Decision: Smileykortet does not use the official smiley symbols or the logo.** It cannot keep a static snapshot
"til enhver tid" current, and no explicit permission for third-party sites was found.

## Appeal and publication rules

- Appeals: https://www.foedevarestyrelsen.dk/om-os/kontakt-foedevarestyrelsen/klage-og-whistleblower/klage-som-virksomhed/klage-over-foedevarestyrelsens-afgoerelser
  (HTTP 200): "Klager over afgørelser bliver behandlet af Miljø- og Fødevareklagenævnet"; "Bødeforlæg er ikke en
  afgørelse, så du kan derfor ikke klage over bøden"; "Fristen er på fire uger"; "klager ikke har opsættende virkning".
- Bekendtgørelse nr. 1225 af 25/11/2024 (https://www.retsinformation.dk/eli/lta/2024/1225, HTTP 200) § 18 stk. 2:
  results are published "inden de administrative klagemuligheder er udtømte"; § 19 stk. 3: the latest four reports are
  published on findsmiley.dk "indtil virksomheden ophører, eller der er anmeldt ejerskifte eller flytning".
- No official text found on whether the smiley is changed after a successful appeal. The site says results "kan
  påklages og ændres" and points to findsmiley.dk as the official, current source.

## Reklamebeskyttelse

CVR-loven § 19 stk. 2, quoted by Erhvervsstyrelsen (https://erhvervsstyrelsen.dk/hent-oplysninger-fra-cvr, not
re-fetched by us): protected units' data "ikke må benyttes af private juridiske enheder med henblik på direkte
markedsføring". The site has no contact or outreach features and drops the flag from its data; 40 % of units carry it.
