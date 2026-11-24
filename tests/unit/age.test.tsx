// Age of the latest result: "for over N år siden" beside the date once it is OLD_RESULT_YEARS or more before the fetch
// date. Counted to the fetch date, so the note is a lower bound that stays true after the fetch.
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ageNote, wholeYears } from "@/lib/format";
import { OLD_RESULT_YEARS } from "@/lib/constants";
import { ResultBlock } from "@/components/ResultBlock";

describe("wholeYears", () => {
  it("counts whole calendar years and flags the anniversary", () => {
    expect(wholeYears("2014-05-03", "2026-11-18")).toEqual({ years: 12, exact: false });
    expect(wholeYears("2024-11-18", "2026-11-18")).toEqual({ years: 2, exact: true });
    expect(wholeYears("2024-11-19", "2026-11-18")).toEqual({ years: 1, exact: false });
    expect(wholeYears("2026-11-18", "2026-11-18")).toEqual({ years: 0, exact: true });
  });
  it("gives 29 February its anniversary only on 29 February", () => {
    expect(wholeYears("2016-02-29", "2026-02-28")).toEqual({ years: 9, exact: false });
    expect(wholeYears("2016-02-29", "2026-03-01")).toEqual({ years: 10, exact: false });
    expect(wholeYears("2016-02-29", "2024-02-29")).toEqual({ years: 8, exact: true });
  });
  it("returns null for a missing, malformed or later date", () => {
    expect(wholeYears(null, "2026-11-18")).toBeNull();
    expect(wholeYears("", "2026-11-18")).toBeNull();
    expect(wholeYears("18.11.2024", "2026-11-18")).toBeNull();
    expect(wholeYears("2026-11-19", "2026-11-18")).toBeNull();
    expect(wholeYears("2024-11-18", "")).toBeNull();
  });
});

describe("ageNote", () => {
  it("is silent below the threshold and says 'over' unless the fetch date is the anniversary", () => {
    expect(ageNote("2024-11-19", "2026-11-18", 2)).toBeNull();
    expect(ageNote("2024-11-18", "2026-11-18", 2)).toBe("for 2 år siden");
    expect(ageNote("2024-11-17", "2026-11-18", 2)).toBe("for over 2 år siden");
    expect(ageNote("2014-05-03", "2026-11-18", 2)).toBe("for over 12 år siden");
  });
  it("is silent without a fetch date (e.g. outside a build)", () => {
    expect(ageNote("2014-05-03", "", 2)).toBeNull();
  });
});

describe("ResultBlock", () => {
  const html = (date: string | null, result: number | null = 1) =>
    renderToStaticMarkup(createElement(ResultBlock, { inspection: { result, date } as never, type: "Detail", asOf: "2026-11-18" }));

  it("keeps the published date untouched and adds the age beside it", () => {
    const h = html("2014-05-03");
    expect(h).toContain('<span data-figure="date">03.05.2014</span>, <span data-figure="age" class="whitespace-nowrap">for over 12 år siden</span>');
  });
  it("adds nothing to a recent date or a missing date", () => {
    expect(html("2025-08-25")).not.toContain('data-figure="age"');
    expect(html(null, null)).not.toContain('data-figure="age"');
    expect(html(null, null)).not.toContain("Kontrol");
  });
});

describe("published data", () => {
  it("has latest results old enough to get the note (so the note is not dead code)", () => {
    const DATA = path.resolve(__dirname, "../../data");
    const { fetchDate } = JSON.parse(readFileSync(path.join(DATA, "manifest.json"), "utf8")) as { fetchDate: string };
    let total = 0;
    let old = 0;
    for (const f of readdirSync(path.join(DATA, "units")).filter((x) => /^\d{4}\.json$/.test(x))) {
      const shard = JSON.parse(readFileSync(path.join(DATA, "units", f), "utf8")) as { fields: string[]; rows: (string | number | null)[][] };
      const d1 = shard.fields.indexOf("d1");
      for (const r of shard.rows) {
        total++;
        if (ageNote(r[d1] as string | null, fetchDate, OLD_RESULT_YEARS)) old++;
      }
    }
    expect(total).toBeGreaterThan(0);
    expect(old).toBeGreaterThan(0);
    expect(old).toBeLessThan(total);
  });
});
