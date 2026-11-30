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

/**
 * Why a registered unit has no published result, in findsmiley.dk's own words (RESULT_TEXT_SOURCE, the "registered"
 * icon). Checked live 30.11.2026:
 * - Detailvirksomheder: "Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav"
 * - Engrosvirksomheder: "Virksomheden har endnu ikke fået kontrol" (risk group "ultralav" applies to retail only).
 */
export const NO_RESULT_REASON = "Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav";
export const NO_RESULT_REASON_WHOLESALE = "Virksomheden har endnu ikke fået kontrol";

export const CHAIN_MIN_UNITS = 10;
export const RECENT_DAYS = 30;
export const PAGE_SIZE = 25;
/** The refresh runs weekly (Mondays); older than this means a refresh was missed, so the source line says how old the data are. */
export const STALE_AFTER_DAYS = 8;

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
    name: "Tekst for enheder uden kontrolresultat",
    value: `Detailvirksomheder: ${NO_RESULT_REASON}. Engrosvirksomheder: ${NO_RESULT_REASON_WHOLESALE}`,
    source: "findsmiley.dk, Det betyder ikonerne",
    sourceUrl: RESULT_TEXT_SOURCE,
    verifiedOn: "2026-11-30",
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
    name: "Kantine",
    value: "Navnet indeholder “kantine” (fx Kantinen, Kantiner); hovedkontorer (branchekode EE.46.17) tælles ikke med",
    source: "Smileykortets eget valg: datasættet har ingen branchekode for kantiner",
    verifiedOn: "2026-11-18",
  },
  {
    name: "Gamle data",
    value: `Når data er mere end ${STALE_AFTER_DAYS} dage gamle (dage efter hentedatoen, dansk tid), står alderen ved kildelinjen`,
    source: "Smileykortets eget valg: data hentes ugentligt, så ældre data betyder en manglende opdatering",
    verifiedOn: "2026-11-23",
  },
  {
    name: "Postnummerområde",
    value: "Første ciffer i postnummeret (fx 2000-2999)",
    source: "Smileykortets eget valg",
    verifiedOn: "2026-11-18",
  },
];
