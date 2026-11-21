# Smileykortet: reader tasks

The critic walks these tasks on Playwright shots (375, 768, 1440) and on the live built site. A page passes when the
reader can do the task inside the time box without scrolling past things that do not serve it, and without losing the
audit path (counts, n, date, source line, official report link).

Snapshot used: data fetched 18.11.2026 kl. 14.17 (58.909 units, 958 postcodes, 297 chains, 502 recent remarks,
1.125 canteens). Times are for a first-time reader who knows the postcode but not this site.

| # | Who lands, where | What they must decide or understand | Time box | Executive path (what answers it) | Audit path (must stay reachable) |
|---|---|---|---|---|---|
| T1 | Resident on a phone, from a search engine or a link, on `/` | Is food control in my postcode normal, and which places got a remark lately? | Answer sentence within 15 s; names of the recent remarks within 30 s | Search "2200" -> postcode page: one sentence with the share without remarks and its n, the remark count split by code, then the recent remarks by name | Table with counts and shares per code, "no result" count, source line with fetch date, report link per unit |
| T2 | Resident before dinner, phone, knows the street or a bit of the name, not the exact name | What did "that pizza place on Jagtvej" get, and when? Should I read the report? | Result block (official wording + date) and report link within 30 s from `/` | Postcode -> filter field -> one row: official result text, "Kontrol dd.mm.åååå", "Kontrolrapport på findsmiley.dk" | "Tidligere (n)" earlier results, industry, address |
| T3 | Same resident, but types the place name on `/` (the findsmiley.dk habit: its one field takes names) | Not stranded: told how to get to the place | Recover within 20 s | A message under the field that says the search takes postcodes and towns, and how to find a place by name (postcode first, then filter) | - |
| T4 | Office worker or facility manager, desktop, on `/kantiner` | What is our canteen's latest result, and how do canteens do in our part of the country? | 45 s | Filter "Alle kantiner" by company or address; area share rows with n | National canteen distribution, rule note (name contains "kantine"), source line |
| T5 | Local journalist, desktop, on `/kaeder` then `/kaede/<cvr>` | Which large chains have the lowest share without remarks, and how does one chain compare to all units nationwide? | 60 s | Sort by "Andel", read "x % af n" right-aligned on one scale, open a chain, compare its sentence to the national 97,9 % | Remarks split 2/3/4, no-result count, industries, every unit with its report link, "no ranking of single units" note |
| T6 | Journalist or resident, `/seneste` | What got a remark (and which code) in my area in the last 30 days? | 45 s | Area select with counts -> day groups -> rows with official text | Window from-to, count per code, appeal note, source line |
| T7 | Sceptic (business owner, journalist) on any page | Where is this from, how old is it, what does "Resultatkode 2" mean, can it be appealed? | 30 s | Source line under the block: publisher, dataset link, "Data hentet"; code note linking to `/metode` | `/metode`: manifest, Last-Modified, result meanings, appeal, refusals, own choices |
| T8 | Resident on the postcode page | Is my postcode better or worse than the country as a whole? | 20 s, without opening a second page | Postcode share and national share on one scale, both with n | Both distributions with counts |

## Scoring

For each key page and task the critic records:

1. **First viewport:** does it show the decision for the task (not only the title)? Pass / partial / fail.
2. **Time-to-answer:** estimated seconds and the number of scrolls, taps and typed characters on the executive path.
3. **Audit path:** exact counts, n, date, source line and the official report link still reachable without dominating the first read.
4. **Language:** can a non-specialist say the answer from headings, the sentence and captions, with the qualifiers kept (share of units *with a result*, latest inspection, official wording)?
5. **Composition:** one dominant object per screen; comparisons on one basis and scale.
6. **Restraint and trust:** nothing removable without loss; contrast, labels, focus, no overflow at 375, no layout shift when typing or tapping.

Each task gets a 0-3 score (0 = fails, 1 = possible but slow or hidden, 2 = works, 3 = works inside the time box from the
first viewport). A page is not a pass while any of T1, T2 or T3 scores below 2. There is no beauty gate.
