// Every value the site uses that is NOT in the fetched dump lives here, with a source and a "verified on" date.
// The method page (/metode) prints this list.

/** Canonical origin. Set NEXT_PUBLIC_SITE_URL to the real domain when there is one; until then robots stay noindex. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://smileykortet.pages.dev").replace(/\/$/, "");
/** Only a real domain (not *.pages.dev, not localhost) may be indexed. */
export const INDEXABLE = !!process.env.NEXT_PUBLIC_SITE_URL && !/pages\.dev|localhost|127\.0\.0\.1/.test(SITE_URL);

export type ResultCode = 1 | 2 | 3 | 4;

export type Constant = { name: string; value: string; source: string; sourceUrl?: string; verifiedOn: string };

/** Official Danish wording per result code, verbatim from findsmiley.dk "Det betyder ikonerne" (numbered list). */
export const RESULT_TEXT: Record<ResultCode, string> = {
  1: "Ingen anmærkninger",
  2: "Indskærpelse",
  3: "Påbud, forbud eller tvangsbøder",
  4: "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget",
};
export const RESULT_TEXT_SOURCE = "https://www.findsmiley.dk/om-smiley/det-betyder-ikonerne";

/** Retail (detail) units: findsmiley.dk shows three smileys; their official wording. */
export const RETAIL_SMILEY_TEXT = [
  "Ingen anmærkninger",
  "Indskærpelse, påbud, forbud eller tvangsbøder",
  "Bødeforlæg, politianmeldelse, karantæne, autorisation eller registrering frataget",
] as const;

/** Wording for units the dump lists without a published result (new units, risk group "ultralav"). */
export const NO_RESULT_TEXT = "Intet kontrolresultat offentliggjort";

export const CHAIN_MIN_UNITS = 10;
export const RECENT_DAYS = 30;
export const PAGE_SIZE = 25;
/** A latest result at least this many whole years before the fetch date gets "for over N år siden" beside its date. */
export const OLD_RESULT_YEARS = 2;

export const SOURCE = {
  publisher: "Fødevarestyrelsen",
  dataset: "Smileydata",
  page: "https://www.findsmiley.dk/om-smiley/statistik-og-data/hent-smileydata",
  official: "https://www.findsmiley.dk",
  appeal: "https://www.foedevarestyrelsen.dk/om-os/kontakt-foedevarestyrelsen/klage-og-whistleblower/klage-som-virksomhed/klage-over-foedevarestyrelsens-afgoerelser",
};

export const CONSTANTS: Constant[] = [
  {
    name: "Resultattekster 1 til 4",
    value: Object.entries(RESULT_TEXT).map(([k, v]) => `${k}: ${v}`).join("; "),
    source: "findsmiley.dk, Det betyder ikonerne",
    sourceUrl: RESULT_TEXT_SOURCE,
    verifiedOn: "2026-11-18",
  },
  {
    name: "Mindste antal enheder for en kæde",
    value: `${CHAIN_MIN_UNITS} enheder med samme CVR-nummer`,
    source: "Smileykortets eget valg: under 10 enheder bliver en kæde-rangering til en rangering af enkelte virksomheder",
    verifiedOn: "2026-11-18",
  },
  {
    name: "Seneste anmærkninger",
    value: `Seneste kontrol inden for ${RECENT_DAYS} dage til og med hentedatoen, resultat 2, 3 eller 4`,
    source: "Smileykortets eget valg",
    verifiedOn: "2026-11-18",
  },
  {
    name: "Gammelt resultat",
    value: `Ligger den seneste kontrol mindst ${OLD_RESULT_YEARS} hele år før hentedatoen, står alderen ved datoen (fx “for over 12 år siden”)`,
    source: "Smileykortets eget valg: en dato alene siger ikke, hvor gammelt resultatet er",
    verifiedOn: "2026-11-24",
  },
  {
    name: "Kantine",
    value: "Navnet indeholder “kantine” (fx Kantinen, Kantiner); hovedkontorer (branchekode EE.46.17) tælles ikke med",
    source: "Smileykortets eget valg: datasættet har ingen branchekode for kantiner",
    verifiedOn: "2026-11-18",
  },
  {
    name: "Postnummerområde",
    value: "Første ciffer i postnummeret (fx 2000-2999)",
    source: "Smileykortets eget valg",
    verifiedOn: "2026-11-18",
  },
];
