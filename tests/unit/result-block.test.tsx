// ResultBlock: a unit without a published result says why, in findsmiley.dk's words for its unit type (Detail vs
// Engros), and only when the row has no inspection date either (otherwise "not yet inspected" could contradict the row).
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultBlock } from "@/components/ResultBlock";
import { NO_RESULT_REASON, NO_RESULT_REASON_WHOLESALE, NO_RESULT_TEXT } from "@/lib/constants";

const html = (inspection: { result: 1 | 2 | 3 | 4 | null; date: string | null } | undefined, type = "Detail") =>
  renderToStaticMarkup(createElement(ResultBlock, { inspection, type }));

describe("ResultBlock no-result reason", () => {
  it("shows the retail reason for a Detail unit with no result and no date", () => {
    const out = html({ result: null, date: null }, "Detail");
    expect(out).toContain(NO_RESULT_TEXT);
    expect(out).toContain('data-testid="no-result-reason"');
    expect(out).toContain(NO_RESULT_REASON);
  });

  it("shows the wholesale reason (without risk group ultralav) for an Engros unit with no result and no date", () => {
    const out = html({ result: null, date: null }, "Engros");
    expect(out).toContain(NO_RESULT_TEXT);
    expect(out).toContain('data-testid="no-result-reason"');
    expect(out).toContain(NO_RESULT_REASON_WHOLESALE);
    expect(out).not.toContain("ultralav");
  });

  it("omits the reason when the unit type is unknown rather than guessing", () => {
    const out = html({ result: null, date: null }, "");
    expect(out).toContain(NO_RESULT_TEXT);
    expect(out).not.toContain("no-result-reason");
  });

  it("shows it when the unit has no inspection at all", () => {
    expect(html(undefined, "Detail")).toContain(NO_RESULT_REASON);
    expect(html(undefined, "Engros")).toContain(NO_RESULT_REASON_WHOLESALE);
  });

  it("leaves it out when the row has an inspection date", () => {
    for (const type of ["Detail", "Engros"]) {
      const out = html({ result: null, date: "2025-12-31" }, type);
      expect(out).toContain(NO_RESULT_TEXT);
      expect(out).not.toContain("no-result-reason");
    }
  });

  it("leaves it out for every published result", () => {
    for (const result of [1, 2, 3, 4] as const) {
      for (const type of ["Detail", "Engros"]) expect(html({ result, date: "2026-11-01" }, type)).not.toContain("no-result-reason");
    }
  });

  it("quotes findsmiley.dk's sentences for the registered icon (retail and wholesale)", () => {
    expect(NO_RESULT_REASON).toBe("Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav");
    expect(NO_RESULT_REASON_WHOLESALE).toBe("Virksomheden har endnu ikke fået kontrol");
  });
});
