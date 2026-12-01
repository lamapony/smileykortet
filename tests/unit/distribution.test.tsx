import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { Distribution } from "@/components/Distribution";
import { RESULT_TEXT, RETAIL_SMILEY_TEXT } from "@/lib/constants";

const html = (counts: { 1: number; 2: number; 3: number; 4: number }, none: number, wholesaleOnly = false) => {
  const rated = counts[1] + counts[2] + counts[3] + counts[4];
  return renderToStaticMarkup(
    createElement(Distribution, {
      dist: { total: rated + none, rated, none, counts },
      caption: "Testfordeling",
      wholesaleOnly,
    }),
  );
};

describe("Distribution plain-language smiley meanings", () => {
  it("renders three official smiley rows for mixed/retail populations and puts codes 2 and 3 in the footnote", () => {
    const out = html({ 1: 100, 2: 7, 3: 2, 4: 1 }, 5, false);
    expect(out).toContain(RESULT_TEXT[1]);
    expect(out).toContain(RETAIL_SMILEY_TEXT[1]);
    expect(out).toContain(RESULT_TEXT[4]);
    expect(out).not.toContain("Resultatkode");
    expect(out).toContain('data-figure="count-23">9<');
    expect(out).toContain('data-testid="codes-footnote"');
    expect(out).toContain("kode 2 (7) og 3 (2)");
    expect(out).toContain('href="/metode#betyder"');
  });

  it("omits zero parentheticals in the footnote when there are no middle-tier remarks", () => {
    const out = html({ 1: 20, 2: 0, 3: 0, 4: 0 }, 1, false);
    expect(out).toContain("Mellemtrinnet samler datasættets kode 2 og 3.");
    expect(out).not.toContain("kode 2 (0)");
  });

  it("keeps all four numbered wholesale labels without a code footnote for wholesale-only populations", () => {
    const out = html({ 1: 50, 2: 4, 3: 1, 4: 2 }, 3, true);
    for (const c of [1, 2, 3, 4] as const) {
      expect(out).toContain(`data-figure="label-${c}">${RESULT_TEXT[c]}<`);
    }
    expect(out).not.toContain("codes-footnote");
    expect(out).not.toContain("codes-link");
  });
});
