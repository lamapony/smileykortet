import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { CanteenRecent } from "@/components/CanteenRecent";
import type { Unit } from "@/lib/types";

function unit(id: string, name: string, type = "Detail"): Unit {
  return {
    id,
    name,
    address: "Kantinevej 1",
    postcode: "8000",
    city: "Aarhus C",
    cvr: "12345678",
    industry: "Restauranter, kantiner, takeaway, værtshuse m.fl.",
    industryCode: "DD.56.10.99",
    industryText: "",
    type,
    inspections: [
      { result: 2, date: "2026-11-12" },
      { result: 1, date: "2026-04-10" },
    ],
    url: `https://findsmiley.dk/${id}`,
    canteen: true,
  };
}

describe("CanteenRecent", () => {
  it("renders the explicit quiet state when no canteen had a 30-day remark", () => {
    const html = renderToStaticMarkup(<CanteenRecent recent={[]} total={1125} fetchDate="2026-11-18" />);
    expect(html).toContain('data-testid="no-recent"');
    expect(html).toContain("Ingen af de 1.125 kantiner har som seneste resultat en anmærkning fra de seneste 30 dage (til og med 18. november 2026).");
    expect(html).not.toContain('data-testid="unit"');
    expect(html).toContain('data-testid="source"');
  });

  it("uses singular grammar for 1 canteen and links its postcode and report", () => {
    const html = renderToStaticMarkup(<CanteenRecent recent={[unit("101", "Kantinen A")]} total={1125} fetchDate="2026-11-18" />);
    expect(html).toContain('<span data-figure="recent">1</span> kantine har som seneste resultat 2, 3 eller 4');
    expect(html).toContain('href="/postnummer/8000"');
    expect(html).toContain('href="https://findsmiley.dk/101"');
    expect(html).toContain("Tidligere");
  });

  it("uses plural grammar for multiple canteens", () => {
    const html = renderToStaticMarkup(
      <CanteenRecent recent={[unit("101", "Kantinen A"), unit("102", "Kantinen B", "Engros")]} total={1125} fetchDate="2026-11-18" />,
    );
    expect(html).toContain('<span data-figure="recent">2</span> kantiner har som seneste resultat 2, 3 eller 4');
    expect(html).toContain("Resultatkode 2");
    expect(html).toContain("Indskærpelse");
  });
});
