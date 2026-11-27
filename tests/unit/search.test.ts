import { describe, expect, it } from "vitest";
import { filterUnits, fold, matches, matchTowns } from "@/lib/search";
import { loadFixture } from "./fixture";

const u = (name: string, address = "Nørrebrogade 1") => ({ name, address });

describe("fold", () => {
  it("lower-cases, folds accents and Danish letters", () => {
    expect(fold("Café ÆBLE Søstrene Å")).toBe("cafe aeble soestrene aa");
  });
});

describe("matches", () => {
  it("is case-insensitive", () => expect(matches(u("PIZZA HUT"), "pizza")).toBe(true));
  it("finds é without the accent", () => expect(matches(u("Café Hvepsereden"), "cafe")).toBe(true));
  it("finds ø typed as oe or o", () => {
    expect(matches(u("Kiosk"), "noerrebro")).toBe(true);
    expect(matches(u("Kiosk"), "norrebro")).toBe(true);
    expect(matches(u("Kiosk"), "nørrebro")).toBe(true);
  });
  it("finds å typed as aa or a", () => {
    expect(matches(u("Bager", "Åboulevard 3"), "aaboulevard")).toBe(true);
    expect(matches(u("Bager", "Åboulevard 3"), "aboulevard")).toBe(true);
  });
  it("requires every word, in name or address", () => {
    expect(matches(u("Netto", "Jagtvej 12"), "netto jagtvej")).toBe(true);
    expect(matches(u("Netto", "Jagtvej 12"), "netto amager")).toBe(false);
  });
  it("an empty query matches everything", () => expect(filterUnits([u("a"), u("b")], "  ")).toHaveLength(2));
  it("reads og and and as &, and & as og", () => {
    expect(matches(u("JOE & THE JUICE"), "joe and the juice")).toBe(true);
    expect(matches(u("Grejs Pizza & Grill"), "pizza og grill")).toBe(true);
    expect(matches(u("KN2 Pizza&Grill"), "pizza og grill")).toBe(true);
    expect(matches(u("Frugt og Grønt"), "frugt & grønt")).toBe(true);
    expect(matches(u("Frugt og Grønt"), "frugt and grønt")).toBe(true);
  });
  it("og and and still need a joined name and the other words", () => {
    expect(matches(u("Grejs Pizza Grill", "Vejlevej 1"), "pizza og grill")).toBe(false);
    expect(matches(u("JOE & THE JUICE"), "joe and the coffee")).toBe(false);
  });
  it("a lone and is a plain word, so typing Andersen narrows", () => {
    expect(matches(u("JEM & FIX", "Vejlevej 1"), "and")).toBe(false);
    expect(matches(u("Bager Andersen", "Vejlevej 1"), "and")).toBe(true);
  });
});

describe("og, and and & over the published data", () => {
  it("every unit with & in its name is found with & typed as og or as and", async () => {
    const { readdirSync, readFileSync } = await import("node:fs");
    const amp: { name: string; address: string }[] = [];
    for (const f of readdirSync("data/units")) {
      const d = JSON.parse(readFileSync(`data/units/${f}`, "utf8")) as { rows: (string | null)[][] };
      for (const r of d.rows) if (String(r[2]).includes("&")) amp.push({ name: String(r[2]), address: String(r[3]) });
    }
    expect(amp.length).toBeGreaterThan(2000);
    for (const w of ["og", "and"]) {
      const missed = amp.filter((x) => !matches(x, x.name.replace(/\s*&\s*/g, ` ${w} `)));
      expect(missed.map((x) => x.name)).toEqual([]);
    }
    // Reads all 959 shards: about 0.4 s alone, slower on a busy machine (see #55).
  }, 30_000);
});

describe("search over a loaded shard (fixture)", async () => {
  const { units } = await loadFixture();
  it("finds every fixture unit by its own name", () => {
    for (const x of units) expect(filterUnits(units, x.name)).toContain(x);
  });
  it("finds names with Danish letters without them", () => {
    const withAe = units.filter((x) => /[æøå]/i.test(x.name));
    expect(withAe.length).toBeGreaterThan(0);
    for (const x of withAe) {
      const ascii = x.name.toLowerCase().replace(/æ/g, "ae").replace(/ø/g, "oe").replace(/å/g, "aa");
      expect(filterUnits(units, ascii)).toContain(x);
    }
  });
});

describe("matchTowns", () => {
  const towns = ["København K", "Køge", "Aarhus C", "Kolding", "Ærøskøbing", "Åbyhøj"];
  const m = (q: string) => matchTowns(towns, (t) => t, q);
  it("matches the official spelling", () => expect(m("København")).toEqual(["København K"]));
  it("matches Danish letters typed as plain ones", () => {
    expect(m("Kobenhavn")).toEqual(["København K"]);
    expect(m("koebenhavn")).toEqual(["København K"]);
    expect(m("Koge")).toEqual(["Køge"]);
    expect(m("Arhus")).toEqual(["Aarhus C"]);
    expect(m("Aroskobing")).toEqual(["Ærøskøbing"]);
    expect(m("Abyhoj")).toEqual(["Åbyhøj"]);
  });
  it("lists exact spellings before plain-letter matches", () =>
    expect(matchTowns(["Køge", "Kogle"], (t) => t, "Kog")).toEqual(["Kogle", "Køge"]));
  it("is a prefix match and ignores an empty query", () => {
    expect(m("benhavn")).toEqual([]);
    expect(m("  ")).toEqual([]);
  });
  it("caps the list", () => expect(matchTowns(towns, (t) => t, "a", 2)).toHaveLength(2));
});
