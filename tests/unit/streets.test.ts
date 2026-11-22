import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { STREET_PARTS, streetFiles, streetOf } from "@/lib/street-core.mjs";
import { findStreets, prepareStreets, streetFilter, streetQuery, type StreetRow } from "@/lib/street-search";
import { filterUnits } from "@/lib/search";
import { snapshotId } from "@/lib/smiley-core.mjs";
import { allUnits, manifest } from "@/lib/data";

describe("streetOf", () => {
  it("cuts the published address at the house number, a comma or a slash", () => {
    expect(streetOf("Jagtvej 12 st")).toBe("Jagtvej");
    expect(streetOf("Kongens Nytorv 13 kld")).toBe("Kongens Nytorv");
    expect(streetOf("Amagertorv, Helligåndskirken")).toBe("Amagertorv");
    expect(streetOf("Kongens Nytorv/Charlottenborg")).toBe("Kongens Nytorv");
    expect(streetOf("Nyhavn")).toBe("Nyhavn");
    expect(streetOf("H.C. Andersens Boulevard 2")).toBe("H.C. Andersens Boulevard");
    expect(streetOf("12 Somewhere")).toBe("");
  });
});

describe("streetQuery", () => {
  it("reads the street and a house number of up to 3 digits", () => {
    expect(streetQuery("Jagtvej")).toEqual({ street: "Jagtvej", number: null });
    expect(streetQuery("  jægersborggade  41B ")).toEqual({ street: "jægersborggade", number: "41" });
    expect(streetQuery("Jagtvej 12, 2. th")).toEqual({ street: "Jagtvej", number: "12" });
    expect(streetQuery("Kongens  Nytorv 13")).toEqual({ street: "Kongens Nytorv", number: "13" });
  });
  it("never takes a postcode for a house number", () => {
    expect(streetQuery("Nyhavn, 1051 København K")).toEqual({ street: "Nyhavn", number: null });
  });
  it("is null for a postcode, a number first, or fewer than 3 letters", () => {
    expect(streetQuery("2200")).toBeNull();
    expect(streetQuery("2200 pizza")).toBeNull();
    expect(streetQuery("ab")).toBeNull();
    expect(streetQuery("a. b 4")).toBeNull();
  });
});

describe("findStreets", () => {
  const streets = prepareStreets([
    [
      ["Jagtvej", "2100", 9, "2200", 53],
      ["Jægersborggade", "2200", 18],
    ],
    [["Jagtvejen", "2000", 2]],
  ]);
  it("lists the typed street first, then longer street names, postcodes in number order", () => {
    expect(findStreets(streets, "jagtvej")).toEqual([
      { street: "Jagtvej", postcode: "2100", units: 9, exact: true },
      { street: "Jagtvej", postcode: "2200", units: 53, exact: true },
      { street: "Jagtvejen", postcode: "2000", units: 2, exact: false },
    ]);
  });
  it("finds æ/ø/å typed as ae/oe/aa or a/o", () => {
    for (const q of ["Jægersborggade", "jaegersborggade", "jagersborggade", "JÆGERS"]) {
      expect(findStreets(streets, q).map((h) => h.postcode), q).toEqual(["2200"]);
    }
  });
  it("finds nothing for a street that is not there", () => expect(findStreets(streets, "Strøget")).toEqual([]));
  it("builds the filter from the published street and the typed house number", () => {
    const [hit] = findStreets(streets, "jaegersborggade");
    expect(streetFilter(hit, "41")).toBe("Jægersborggade 41");
    expect(streetFilter(hit, null)).toBe("Jægersborggade");
  });
});

describe("street files (whole committed data)", () => {
  const units = allUnits().filter((u) => /^\d{4}$/.test(u.postcode));
  const pub = path.resolve(__dirname, "../../public/data", snapshotId(manifest()), "streets");

  it("public/data holds exactly what streetFiles builds, split into STREET_PARTS files", () => {
    const parts = streetFiles(units);
    expect(parts).toHaveLength(STREET_PARTS);
    parts.forEach((rows, i) => expect(JSON.parse(readFileSync(path.join(pub, `${i}.json`), "utf8"))).toEqual(rows));
  });

  it("every unit with a street is found from its own street, and the opened list holds it", () => {
    const streets = prepareStreets(streetFiles(units) as StreetRow[][]);
    const byPc = new Map<string, typeof units>();
    for (const u of units) {
      if (!byPc.has(u.postcode)) byPc.set(u.postcode, []);
      byPc.get(u.postcode)!.push(u);
    }
    const hitsFor = new Map<string, ReturnType<typeof findStreets>>();
    const listFor = new Map<string, Set<string>>();
    const missed: string[] = [];
    let withStreet = 0;
    for (const u of units) {
      const q = streetQuery(streetOf(u.address));
      if (!q) continue;
      withStreet++;
      if (!hitsFor.has(q.street)) hitsFor.set(q.street, findStreets(streets, q.street));
      const hit = hitsFor.get(q.street)!.find((h) => h.postcode === u.postcode && h.exact);
      const key = hit ? `${u.postcode}|${hit.street}` : "";
      if (hit && !listFor.has(key)) listFor.set(key, new Set(filterUnits(byPc.get(u.postcode)!, streetFilter(hit, null)).map((x) => x.id)));
      if (!hit || !listFor.get(key)!.has(u.id)) missed.push(`${u.address}, ${u.postcode}`);
    }
    expect(withStreet).toBeGreaterThan(units.length * 0.99);
    expect(missed).toEqual([]);
  }, 30_000);
});
