// Pure functions shared by the data scripts (Node) and the site (TypeScript via allowJs).
// Nothing here estimates or fills in a value: a missing cell stays null.

/** Result codes Fødevarestyrelsen publishes in the dump. Anything else is a data error. */
export const RESULT_CODES = /** @type {const} */ ([1, 2, 3, 4]);

/** Position names in the dump, latest first. */
export const POSITIONS = /** @type {const} */ (["Seneste", "Næstseneste", "Tredjeseneste", "Fjerdeseneste"]);

/**
 * @typedef {{ result: 1 | 2 | 3 | 4 | null, date: string | null }} Inspection
 * @typedef {{
 *   id: string, name: string, address: string, postcode: string, city: string,
 *   cvr: string | null, industry: string, industryCode: string, industryText: string,
 *   type: string, inspections: Inspection[], url: string, canteen: boolean
 * }} Unit
 */

/**
 * "08/30/2023" (the dump's US-style month/day/year) -> "2023-08-30". Empty -> null.
 * Throws on anything else so a format change is caught at fetch time, not shown as a wrong date.
 * @param {string | undefined | null} raw
 * @returns {string | null}
 */
export function parseDumpDate(raw) {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s);
  if (!m) throw new Error(`Unexpected date format: "${s}"`);
  const [, mm, dd, yyyy] = m;
  const iso = `${yyyy}-${mm}-${dd}`;
  const d = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) throw new Error(`Invalid date: "${s}"`);
  return iso;
}

/**
 * "1" -> 1. Empty -> null. Throws on a code outside 1..4.
 * @param {string | undefined | null} raw
 * @returns {1 | 2 | 3 | 4 | null}
 */
export function parseResult(raw) {
  const s = (raw ?? "").trim();
  if (!s) return null;
  const n = Number(s);
  if (!RESULT_CODES.includes(/** @type {1|2|3|4} */ (n))) throw new Error(`Unexpected result code: "${s}"`);
  return /** @type {1 | 2 | 3 | 4} */ (n);
}

const clean = (/** @type {string | undefined | null} */ s) => (s ?? "").replace(/\s+/g, " ").trim();

/**
 * Canteen rule (see src/lib/constants.ts, CANTEEN_RULE): the dump has no canteen industry code, so a unit counts
 * as a canteen when its published name contains "kantine" (kantine, kantinen, kantiner, ...), case-insensitive,
 * and it is not an office/head office registration.
 * @param {string} name
 * @param {string} industryCode
 */
export function isCanteen(name, industryCode) {
  if (/^EE\.46\.17/.test(industryCode)) return false; // "Kontorvirksomhed ... uden lager": a head office, not a kitchen
  return /kantine/i.test(name);
}

/**
 * Tags the whole dump must contain (checked across all rows, so a single row may still omit a value). Includes the
 * result and date tags for all four positions: an upstream rename must fail the fetch, not silently erase history.
 */
export const EXPECTED_TAGS = [
  "ID_nummer", "CVR_nummer", "P_nummer", "Smileybranche", "FVST_branchenummer", "FVST_branche", "Virksomhedstype",
  "Virksomhed", "Adresse", "Postnummer", "By", "URL", "Reklamebeskyttelse",
  ...POSITIONS.flatMap((p) => [`${p}_kontrol_resultat`, `${p}_kontrol_dato`]),
];

/**
 * Expected tags absent from the set of tags seen anywhere in the dump.
 * @param {Set<string>} seen
 */
export const missingDumpTags = (seen) => EXPECTED_TAGS.filter((t) => !seen.has(t));

/**
 * One raw <Row> (tag name -> text) from Smileydata.xml -> a normalised unit.
 * Only fields the site needs for the lookup purpose are kept: no P-number, no reklamebeskyttelse flag.
 * @param {Record<string, string>} row
 * @returns {Unit}
 */
export function normaliseRow(row) {
  const id = clean(row.ID_nummer);
  if (!/^\d+$/.test(id)) throw new Error(`Row without a numeric ID_nummer: ${JSON.stringify(row).slice(0, 200)}`);
  const inspections = POSITIONS.map((p) => ({
    result: parseResult(row[`${p}_kontrol_resultat`]),
    date: parseDumpDate(row[`${p}_kontrol_dato`]),
  }));
  // Drop trailing empty positions (a unit with two inspections has two entries), keep inner gaps as published.
  while (inspections.length && inspections.at(-1)?.result == null && inspections.at(-1)?.date == null) inspections.pop();
  const cvr = clean(row.CVR_nummer);
  const name = clean(row.Virksomhed);
  const industryCode = clean(row.FVST_branchenummer);
  return {
    id,
    name,
    address: clean(row.Adresse),
    postcode: clean(row.Postnummer),
    city: clean(row.By),
    cvr: cvr || null,
    industry: clean(row.Smileybranche),
    industryCode,
    industryText: clean(row.FVST_branche),
    type: clean(row.Virksomhedstype),
    inspections,
    url: clean(row.URL),
    canteen: isCanteen(name, industryCode),
  };
}

/**
 * The unit's current published result, or null when the dump has none (no inspection yet, or a date without a code).
 * @param {Pick<Unit, "inspections">} u
 */
export function latest(u) {
  const first = u.inspections[0];
  return first && first.result != null ? /** @type {{ result: 1|2|3|4, date: string | null }} */ (first) : null;
}

/**
 * Counts of the latest result over a set of units. `none` = units without a published latest result.
 * @param {Iterable<Pick<Unit, "inspections">>} units
 */
export function distribution(units) {
  const counts = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let none = 0;
  let total = 0;
  for (const u of units) {
    total++;
    const l = latest(u);
    if (l) counts[l.result]++;
    else none++;
  }
  const rated = counts[1] + counts[2] + counts[3] + counts[4];
  return { total, rated, none, counts };
}

/**
 * Share as a percentage of `n`, one decimal, or null when n is 0 (never shown as 0 %).
 * @param {number} count
 * @param {number} n
 */
export function share(count, n) {
  if (!n) return null;
  return Math.round((count / n) * 1000) / 10;
}

/** ISO date `days` days before `iso` (both YYYY-MM-DD, UTC arithmetic). */
export function minusDays(/** @type {string} */ iso, /** @type {number} */ days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

/**
 * Units whose latest inspection is within `days` days up to and including `today`, with result 2, 3 or 4.
 * Sorted newest first, then by postcode and name (a feed by date, not a ranking).
 * @template {Pick<Unit, "inspections" | "postcode" | "name">} T
 * @param {Iterable<T>} units
 * @param {string} today YYYY-MM-DD (fetch date, Copenhagen time)
 * @param {number} days
 * @returns {T[]}
 */
export function recentRemarks(units, today, days) {
  const from = minusDays(today, days);
  const out = [];
  for (const u of units) {
    const l = latest(u);
    if (!l || !l.date || l.result === 1) continue;
    if (l.date > from && l.date <= today) out.push(u);
  }
  return out.sort(
    (a, b) =>
      (latest(b)?.date ?? "").localeCompare(latest(a)?.date ?? "") ||
      a.postcode.localeCompare(b.postcode) ||
      a.name.localeCompare(b.name, "da"),
  );
}

/** YYYY-MM-DD of an instant in Europe/Copenhagen. */
export function copenhagenDate(/** @type {Date} */ d) {
  return new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Copenhagen", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
}

/** Words that end a brand phrase: company forms, country suffixes and branch words ("Harald Nyborg A/S", "7-Eleven Butik 69"). */
const PHRASE_STOP = new Set([
  "a/s", "aps", "i/s", "k/s", "p/s", "amba", "a.m.b.a.", "smba", "gmbh", "ltd", "dk", "danmark", "denmark", "v/", "hos", "butik", "afd", "afd.", "afdeling",
]);
/** Small words that never end a label ("Center for ..." is not a name). They do not count towards PHRASE_MAX_WORDS. */
const PHRASE_GLUE = /^(&|\+|og|and|for|i|på|ved|af|til|med)$/i;
/** A label grows past one word only when at least this share, and at least PHRASE_MIN names, of a first-word group start alike. */
const PHRASE_SHARE = 0.75;
const PHRASE_MIN = 10;
/** Longest label in words, not counting PHRASE_GLUE ("JOE & THE JUICE" is three). */
const PHRASE_MAX_WORDS = 4;

/** Leading words of one unit name up to a separator, a comma or a company form: "Burger King - Taastrup" -> ["Burger", "King"]. */
function phraseTokens(/** @type {string} */ name) {
  const out = [];
  let words = 0;
  for (const raw of name.trim().split(/\s+/)) {
    const t = raw.replace(/[,;:\-–]+$/, "");
    if (!t || /^[-–—|/(]/.test(t) || PHRASE_STOP.has(t.toLocaleLowerCase("da"))) break;
    out.push(t);
    if (!PHRASE_GLUE.test(t)) words++;
    if (t !== raw || words === PHRASE_MAX_WORDS) break;
  }
  while (out.length && PHRASE_GLUE.test(out[out.length - 1])) out.pop();
  return out;
}

/**
 * The words most names in one first-word group start with, so "Burger" reads "Burger King" and "Eleven" reads
 * "7-Eleven". Falls back to the single word when fewer than PHRASE_SHARE of the group share a longer start.
 * @param {string[]} names names of one group
 * @param {string} key the group's first word, lower case
 * @param {string} word the group's most common spelling of that word
 */
function leadingPhrase(names, key, word) {
  /** @type {Map<string, { count: number, forms: Map<string, number> }>} */
  const byPrefix = new Map();
  for (const n of names) {
    const tokens = phraseTokens(n);
    for (let p = 1; p <= tokens.length; p++) {
      if (PHRASE_GLUE.test(tokens[p - 1])) continue;
      const form = tokens.slice(0, p).join(" ");
      const k = form.toLocaleLowerCase("da");
      const e = byPrefix.get(k) ?? { count: 0, forms: new Map() };
      e.count++;
      e.forms.set(form, (e.forms.get(form) ?? 0) + 1);
      byPrefix.set(k, e);
    }
  }
  const need = Math.max(PHRASE_MIN, Math.ceil(names.length * PHRASE_SHARE));
  let best = null;
  for (const [k, e] of byPrefix) {
    if (e.count < need || !k.includes(key)) continue;
    if (!best || k.length > best.k.length) best = { k, e };
  }
  if (!best) return word;
  return [...best.e.forms.entries()].sort((a, b) => b[1] - a[1])[0][0];
}

/**
 * Most common leading names of units under one CVR, e.g. ["Netto", "føtex", "Bilka"] or ["Burger King"].
 * Units are grouped by their first word; the label is the words most of a group's names start with.
 * Purely a label aid: the dump has no chain or company name field.
 * @param {string[]} names
 * @param {number} [max]
 */
export function leadingNames(names, max = 3) {
  /** @type {Map<string, { count: number, forms: Map<string, number>, names: string[] }>} */
  const byKey = new Map();
  for (const n of names) {
    const word = n.split(/[\s,/-]+/).find((w) => w.length > 1) ?? n;
    const key = word.toLocaleLowerCase("da");
    const e = byKey.get(key) ?? { count: 0, forms: new Map(), names: [] };
    e.count++;
    e.forms.set(word, (e.forms.get(word) ?? 0) + 1);
    e.names.push(n);
    byKey.set(key, e);
  }
  return [...byKey.entries()]
    .sort((a, b) => b[1].count - a[1].count)
    .slice(0, max)
    .map(([key, e]) => ({ name: leadingPhrase(e.names, key, [...e.forms.entries()].sort((a, b) => b[1] - a[1])[0][0]), count: e.count }));
}

/**
 * Chain rollup: one entry per CVR with at least `minUnits` units. Percentages are derived from counts and always
 * travel with their n (the number of units with a published latest result).
 * @param {Iterable<Unit>} units
 * @param {number} minUnits
 */
export function chainRollup(units, minUnits) {
  /** @type {Map<string, Unit[]>} */
  const byCvr = new Map();
  for (const u of units) {
    if (!u.cvr) continue;
    const list = byCvr.get(u.cvr) ?? [];
    list.push(u);
    byCvr.set(u.cvr, list);
  }
  const chains = [];
  for (const [cvr, list] of byCvr) {
    if (list.length < minUnits) continue;
    const d = distribution(list);
    /** @type {Map<string, Unit[]>} */
    const byIndustry = new Map();
    for (const u of list) byIndustry.set(u.industry, [...(byIndustry.get(u.industry) ?? []), u]);
    chains.push({
      cvr,
      names: leadingNames(list.map((u) => u.name)),
      units: d.total,
      rated: d.rated,
      none: d.none,
      counts: d.counts,
      share1: share(d.counts[1], d.rated),
      postcodes: new Set(list.map((u) => u.postcode)).size,
      industries: [...byIndustry.entries()]
        .map(([industry, us]) => {
          const di = distribution(us);
          return { industry, units: di.total, rated: di.rated, none: di.none, counts: di.counts };
        })
        .sort((a, b) => b.units - a.units || a.industry.localeCompare(b.industry, "da")),
    });
  }
  return chains.sort((a, b) => b.units - a.units || a.cvr.localeCompare(b.cvr));
}

/** First digit of a 4-digit postcode ("2200" -> "2"), or null for an invalid postcode. */
export function postcodeArea(/** @type {string} */ pc) {
  return /^\d{4}$/.test(pc) ? pc[0] : null;
}

/** Column order of a unit row in data/units/*.json (committed) and public/data/pc/*.json (client). */
export const ROW_FIELDS = /** @type {const} */ ([
  "id", "name", "address", "city", "cvr", "industryCode", "canteen", "r1", "d1", "r2", "d2", "r3", "d3", "r4", "d4", "url",
]);

/**
 * @typedef {{ industry: string, text: string, type: string }} Industry
 * @typedef {(string | number | null)[]} UnitRow
 */

/**
 * Which public/data/cvr/<NN>.json file lists a CVR number's units: its first two digits ("35954716" -> "35").
 * @param {string} cvr
 */
export const cvrShard = (cvr) => cvr.slice(0, 2);

/**
 * Snapshot id for client data URLs (`?v=`): the fetch instant as digits, e.g. "20261118131728". A new fetch gives new
 * URLs, so a browser can never mix cached rows from an older snapshot into a page built from a newer one.
 * @param {{ fetchedAt: string }} manifest
 */
export const snapshotId = (manifest) => manifest.fetchedAt.replace(/\D/g, "").slice(0, 14);

/** The standard report URL for a unit id, as the dump publishes it today. */
export const reportUrl = (/** @type {string} */ id) => `https://findsmiley.dk/${id}`;

/**
 * Unit -> compact row. With `compactUrl`, a URL equal to the standard pattern is stored as null (client files only).
 * @param {Unit} u
 * @param {{ compactUrl?: boolean }} [opts]
 * @returns {UnitRow}
 */
export function toRow(u, opts = {}) {
  const ins = [0, 1, 2, 3].flatMap((i) => [u.inspections[i]?.result ?? null, u.inspections[i]?.date ?? null]);
  const url = opts.compactUrl && u.url === reportUrl(u.id) ? null : u.url;
  return [u.id, u.name, u.address, u.city, u.cvr, u.industryCode, u.canteen ? 1 : 0, ...ins, url];
}

/**
 * Compact row -> Unit.
 * @param {UnitRow} row
 * @param {string} postcode
 * @param {Record<string, Industry>} industries
 * @returns {Unit}
 */
export function fromRow(row, postcode, industries) {
  const [id, name, address, city, cvr, industryCode, canteen, ...rest] = row;
  const inspections = [];
  for (let i = 0; i < 4; i++) inspections.push({ result: /** @type {1|2|3|4|null} */ (rest[i * 2]), date: /** @type {string|null} */ (rest[i * 2 + 1]) });
  while (inspections.length && inspections.at(-1)?.result == null && inspections.at(-1)?.date == null) inspections.pop();
  const ind = industries[/** @type {string} */ (industryCode)];
  return {
    id: String(id),
    name: String(name),
    address: String(address),
    postcode,
    city: String(city),
    cvr: cvr == null ? null : String(cvr),
    industry: ind?.industry ?? "",
    industryCode: String(industryCode),
    industryText: ind?.text ?? "",
    type: ind?.type ?? "",
    inspections,
    url: rest[8] == null ? reportUrl(String(id)) : String(rest[8]),
    canteen: canteen === 1,
  };
}
