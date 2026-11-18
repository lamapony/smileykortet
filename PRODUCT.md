# Smileykortet: product brief

**Who it is for.** People in Denmark who eat out, shop for food or eat at work: residents checking their own
neighbourhood, office staff and facility managers checking a workplace canteen, local journalists looking at a
chain or a postcode as a whole.

**The one job.** Show Fødevarestyrelsen's published food inspection results for many units at once (a postcode,
a chain/CVR, the canteens), each with its current result, inspection date and a link to the official report.
findsmiley.dk is built for one unit at a time; Smileykortet adds the overview.

**Three views the official lookup does not have.**
1. Chain/CVR rollup: every CVR with 10 or more units, with result counts and n.
2. Latest remarks: units whose latest inspection in the last 30 days had a remark (result 2, 3 or 4), by date.
3. Canteens: units whose published name contains "kantine".

**What it refuses to do.**
- No ranking of individual named units ("worst places"). Rankings only for chains (10+ units) and aggregates.
- No editorial words about a named business. Results are shown in the publisher's own wording.
- No Fødevarestyrelsen logo, no official smiley artwork: own neutral icons plus the official text.
- No phone numbers, emails, contact or "claim this listing" features; the data is not for outreach.
- No tracking, cookies, accounts or third-party requests. What you type stays in the browser.
- No guesses: a missing result is shown as missing, never as 0 or as "ingen anmærkninger".

**Data.** Fødevarestyrelsen, Smileydata.xml (https://pub.fvst.dk/publikationer/Smileydata.xml), refreshed by
`npm run data`. The fetch date and the file's Last-Modified are shown wherever a result is shown, because a result
can change the next day. The official source is always findsmiley.dk.
