import { describe, expect, it } from "vitest";
import { EXPECTED_TAGS, fromRow, isCanteen, latest, missingDumpTags, normaliseRow, parseDumpDate, parseResult, reportUrl, toRow } from "@/lib/smiley-core.mjs";
import { FIXTURE, loadFixture } from "./fixture";

describe("dump-level tag check", () => {
  it("requires the result and date tags of all four positions", () => {
    for (const p of ["Seneste", "Næstseneste", "Tredjeseneste", "Fjerdeseneste"])
      for (const k of ["resultat", "dato"]) expect(EXPECTED_TAGS).toContain(`${p}_kontrol_${k}`);
  });
  it("passes on the fixture and fails when a history tag is renamed upstream", async () => {
    const { parseXml } = await import("../../scripts/fetch-smiley.mjs");
    const { tags } = (await parseXml(FIXTURE)) as { tags: Set<string> };
    expect(missingDumpTags(tags)).toEqual([]);
    const renamed = new Set([...tags].filter((t) => t !== "Tredjeseneste_kontrol_dato"));
    renamed.add("Tredjeseneste_kontroldato");
    expect(missingDumpTags(renamed)).toEqual(["Tredjeseneste_kontrol_dato"]);
  });
});

describe("parseDumpDate", () => {
  it("reads the dump's month/day/year format", () => {
    expect(parseDumpDate("08/30/2023")).toBe("2023-08-30");
    expect(parseDumpDate("12/31/2025")).toBe("2025-12-31");
  });
  it("keeps an empty cell as null", () => {
    expect(parseDumpDate("")).toBeNull();
    expect(parseDumpDate(undefined)).toBeNull();
  });
  it("throws on another format or an impossible date instead of guessing", () => {
    expect(() => parseDumpDate("2023-08-30")).toThrow();
    expect(() => parseDumpDate("30/08/2023")).toThrow();
    expect(() => parseDumpDate("02/30/2024")).toThrow();
  });
});

describe("parseResult", () => {
  it("accepts only the published codes 1-4", () => {
    expect([1, 2, 3, 4].map((n) => parseResult(String(n)))).toEqual([1, 2, 3, 4]);
    expect(parseResult("")).toBeNull();
    expect(() => parseResult("5")).toThrow();
    expect(() => parseResult("0")).toThrow();
  });
});

describe("normaliseRow on real rows", async () => {
  const { rows, units } = await loadFixture();

  it("parses all 43 fixture rows", () => {
    expect(rows).toHaveLength(43);
    expect(units.every((u) => /^\d+$/.test(u.id))).toBe(true);
  });

  it("keeps the published report URL and it follows https://findsmiley.dk/<id>", () => {
    for (const u of units) expect(u.url).toBe(reportUrl(u.id));
  });

  it("drops P-number and reklamebeskyttelse; no contact fields exist", () => {
    for (const u of units) {
      expect(Object.keys(u)).not.toContain("pNumber");
      expect(JSON.stringify(u)).not.toMatch(/Reklamebeskyttelse|P_nummer/);
    }
  });

  it("keeps a date without a result as published (unit 1252015)", () => {
    const u = units.find((x) => x.id === "1252015")!;
    expect(u.inspections[0]).toEqual({ result: null, date: "2025-12-31" });
    expect(latest(u)).toBeNull();
  });

  it("units without any inspection have no latest result, not result 1", () => {
    const none = units.filter((u) => u.inspections.length === 0);
    expect(none.length).toBeGreaterThan(0);
    for (const u of none) expect(latest(u)).toBeNull();
  });

  it("maps the four positions in order, latest first", () => {
    const row = rows.find((r) => r.Fjerdeseneste_kontrol_dato)!;
    const u = normaliseRow(row);
    expect(u.inspections).toHaveLength(4);
    expect(u.inspections[0].date).toBe(parseDumpDate(row.Seneste_kontrol_dato));
    expect(u.inspections[3].date).toBe(parseDumpDate(row.Fjerdeseneste_kontrol_dato));
    expect(u.inspections[0].date! >= u.inspections[3].date!).toBe(true);
  });

  it("round-trips through the compact row format", () => {
    for (const u of units) {
      expect(fromRow(toRow(u), u.postcode, { [u.industryCode]: { industry: u.industry, text: u.industryText, type: u.type } })).toEqual(u);
      expect(fromRow(toRow(u, { compactUrl: true }), u.postcode, { [u.industryCode]: { industry: u.industry, text: u.industryText, type: u.type } }).url).toBe(u.url);
    }
  });
});

describe("isCanteen", () => {
  it("flags names containing kantine, case-insensitive", () => {
    expect(isCanteen("Welcon A/S kantine", "DD.56.10.99")).toBe(true);
    expect(isCanteen("Kantinen \"Boden\"", "DD.56.29.00")).toBe(true);
    expect(isCanteen("Netto Vesterbro", "DD.47.10.99")).toBe(false);
  });
  it("does not count a head office registration", () => {
    expect(isCanteen("Cheval Blanc Kantiner A/S Hovedkontor", "EE.46.17.00")).toBe(false);
  });
});
