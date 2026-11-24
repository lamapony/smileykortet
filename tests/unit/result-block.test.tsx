// ResultBlock: a unit without a published result says why, in findsmiley.dk's words (NO_RESULT_REASON), and only when
// the row has no inspection date either (otherwise "not yet inspected" could contradict the row).
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ResultBlock } from "@/components/ResultBlock";
import { NO_RESULT_REASON, NO_RESULT_TEXT } from "@/lib/constants";

const html = (inspection: { result: 1 | 2 | 3 | 4 | null; date: string | null } | undefined, type = "Detail") =>
  renderToStaticMarkup(createElement(ResultBlock, { inspection, type }));

describe("ResultBlock no-result reason", () => {
  it("shows the official reason for a unit with no result and no date", () => {
    const out = html({ result: null, date: null });
    expect(out).toContain(NO_RESULT_TEXT);
    expect(out).toContain('data-testid="no-result-reason"');
    expect(out).toContain(NO_RESULT_REASON);
  });

  it("shows it when the unit has no inspection at all", () => {
    expect(html(undefined)).toContain('data-testid="no-result-reason"');
  });

  it("leaves it out when the row has an inspection date", () => {
    const out = html({ result: null, date: "2025-12-31" });
    expect(out).toContain(NO_RESULT_TEXT);
    expect(out).not.toContain("no-result-reason");
  });

  it("leaves it out for every published result", () => {
    for (const result of [1, 2, 3, 4] as const) {
      for (const type of ["Detail", "Engros"]) expect(html({ result, date: "2026-11-01" }, type)).not.toContain("no-result-reason");
    }
  });

  it("quotes findsmiley.dk's sentence for the registered icon", () => {
    expect(NO_RESULT_REASON).toBe("Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav");
  });
});
