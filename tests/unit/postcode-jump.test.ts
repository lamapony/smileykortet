import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { resolveJump, type Pc } from "@/lib/postcode-jump";

// The committed postcode index, in the [postcode, city, units] shape of public/data/postcodes.json.
const index: Pc[] = (
  JSON.parse(readFileSync(path.resolve(__dirname, "../../data/postcodes.json"), "utf8")) as { postcode: string; city: string; units: number }[]
).map((p) => [p.postcode, p.city, p.units]);

describe("resolveJump", () => {
  it("opens a typed postcode", () => expect(resolveJump(index, " 2100 ")).toEqual({ kind: "go", postcode: "2100" }));
  it("opens a picked datalist option", () => expect(resolveJump(index, "8200 Aarhus N")).toEqual({ kind: "go", postcode: "8200" }));
  it("says a 4-digit postcode is not in the data", () => expect(resolveJump(index, "0999")).toEqual({ kind: "unknown-postcode", postcode: "0999" }));
  it("opens a town with one postcode", () => expect(resolveJump(index, "roskilde")).toEqual({ kind: "go", postcode: "4000" }));
  it("prefers the exact town over longer names", () => expect(resolveJump(index, "Aarhus C")).toEqual({ kind: "go", postcode: "8000" }));
  it("lists every postcode of a town spread over several", () => {
    const r = resolveJump(index, "Aarhus");
    expect(r.kind).toBe("choose");
    if (r.kind === "choose") expect(r.matches.map((p) => p[0])).toEqual(["8000", "8200", "8210"]);
  });
  it("finds a town typed without æ, ø, å", () => {
    const r = resolveJump(index, "Kobenhavn K");
    expect(r.kind).toBe("choose");
    if (r.kind === "choose") expect(r.matches.length).toBe(index.filter((p) => p[1] === "København K").length);
  });
  it("returns none for text that matches nothing, a partial number or blanks", () => {
    expect(resolveJump(index, "zzqq")).toEqual({ kind: "none" });
    expect(resolveJump(index, "22")).toEqual({ kind: "none" });
    expect(resolveJump(index, "   ")).toEqual({ kind: "none" });
  });
});
