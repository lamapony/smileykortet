# Smileykortet

Static Danish explorer of Fødevarestyrelsen's open smiley data. Next.js 15 static export, see README.md,
PRODUCT.md, DESIGN.md, docs/DATA.md, docs/STATUS.md.

Rules that are part of the product: show results exactly as published with date and official report link; no
ranking of individual named units (only chains with 10+ units and aggregates); no phone/email/contact features; no
official logo or smiley artwork; no third-party requests; a missing value is shown as missing.

## taste
- Cool report-paper background (#f4f6f5), not cream; petrol accent (#0b5563), deliberately not Lønspænd cobalt and
  not the official smiley green.
- One typeface: Public Sans, 400/700. Max 6 sizes (DESIGN.md). Rejected Atkinson Hyperlegible: slashed zero reads as Ø in Danish.
- Home offers the six postcodes with most units as quick picks (a factual criterion, not "popular").
- Search field is the hero on `/`. No marketing hero, no stats tiles, no gradient.
- Lists are rows with hairlines, not card grids. The result block (outlined field, not a thick side rule) is the one expressive element.
- Distribution bar: no stripes for "no result"; a pale fill with a hairline outline.
- Text blocks capped near 70ch (source lines, footer).
- Result 1 is quiet (no alarm for "no remarks"); 2-4 get warm tones, always with glyph + official text.
- Sentence case everywhere; no all-caps eyebrows, no monospace, no arrows appended to links.
- Every number sits in a block with a visible source line (`data-testid="source"`) and "Data hentet ...".
- Percentages always with n next to them ("97,9 % af 1.007").
- Danish number and date formats: 1.234 and 18.11.2026.
- Logo: the approved Recraft direction A mark (two linked map tiles, one petrol) is the mark everywhere: header, favicons, OG. Live text beside it, never the outlined lockup.
