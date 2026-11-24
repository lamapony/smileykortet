// Remarks audit: the 30-day remark lists name units with a remark, so they must equal what the committed data says.
// The expected set is computed here from data/units and data/manifest.json, independently of src/lib (no recentRemarks):
// latest result 2, 3 or 4, inspection date after fetchDate - 30 days and on or before fetchDate. The weekly data refresh
// runs e2e on the new data, so every new snapshot is checked before its PR opens.
import { expect, test, type Page } from "@playwright/test";
import { committedUnits, expectedResultText, isoToDk, readData, type RawUnit } from "./helpers";

const DAYS = 30;
const { fetchDate } = readData<{ fetchDate: string }>("manifest.json");
const daysBefore = (iso: string, n: number) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
};
/** First day of the window is fetchDate - 29; fetchDate - 30 is day 31 and must not be listed. */
const dayOutside = daysBefore(fetchDate, DAYS);
const inWindow = (d: string | null) => d != null && d > dayOutside && d <= fetchDate;
const isRemark = (r: number | null) => r === 2 || r === 3 || r === 4;

const all = committedUnits();
const expected = all.filter((u) => isRemark(u.r1) && inWindow(u.d1));
const byId = new Map(all.map((u) => [u.id, u]));
const dk = (n: number) => n.toLocaleString("da-DK");

type Shown = { id: string; code: string; text: string; date: string };
const rowsOf = (page: Page, selector: string) =>
  page.locator(selector).evaluateAll((els) =>
    els.map((e) => ({
      id: e.getAttribute("data-unit-id") ?? "",
      code: e.querySelector('[data-figure="result"]')?.getAttribute("data-code") ?? "",
      text: e.querySelector('[data-figure="result"]')?.textContent ?? "",
      date: e.querySelector('[data-figure="date"]')?.textContent ?? "",
    })),
  );

/** Every shown row equals its committed record, rows run newest first, and the set of ids equals `want`. */
function expectSameRows(shown: Shown[], want: RawUnit[], label: string) {
  for (const s of shown) {
    const u = byId.get(s.id);
    expect(u, `${label}: unit ${s.id} is not in data/units`).toBeDefined();
    const who = `${label}: ${s.id} ${u!.name}`;
    expect(s.code, who).toBe(String(u!.r1));
    expect(s.text, who).toBe(expectedResultText(u!.r1, u!.type));
    expect(s.date, who).toBe(isoToDk(u!.d1!));
  }
  const dates = shown.map((s) => byId.get(s.id)!.d1!);
  expect(dates, `${label}: newest first`).toEqual([...dates].sort().reverse());
  expect(shown.map((s) => s.id).sort(), `${label}: units listed`).toEqual(want.map((u) => u.id).sort());
}

test("/seneste lists exactly the units whose latest result is 2, 3 or 4 within 30 days, as published", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/seneste");
  await expect(page.locator('[data-figure="recent"]')).toHaveText(dk(expected.length));
  const rows = page.getByTestId("recent-unit");
  if (expected.length) await expect(rows.first()).toBeVisible();
  const more = page.getByRole("button", { name: /^Vis [\d.]+ flere$/ });
  while (await more.count()) {
    const before = await rows.count();
    await more.click();
    await expect.poll(() => rows.count()).toBeGreaterThan(before);
  }
  expectSameRows(await rowsOf(page, '[data-testid="recent-unit"]'), expected, "/seneste");
  console.log(`Remarks audit: /seneste shows the ${expected.length} expected units (window ${daysBefore(fetchDate, DAYS - 1)} to ${fetchDate}).`);
});

// Postcode pages: the three busiest, every postcode holding a unit on the excluded day 31 or a unit whose latest result is 1
// after a remark inside the window (latest only: the earlier remark must not list it), and two postcodes with no remarks.
const remarksIn = (pc: string) => expected.filter((u) => u.postcode === pc);
const counts = new Map<string, number>();
for (const u of expected) counts.set(u.postcode, (counts.get(u.postcode) ?? 0) + 1);
const busiest = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3).map(([pc]) => pc);
const onDay31 = all.filter((u) => isRemark(u.r1) && u.d1 === dayOutside);
const clearedSince = all.filter((u) => u.r1 === 1 && inWindow(u.d1) && isRemark(u.r2) && inWindow(u.d2));
const quiet = [...new Set(all.map((u) => u.postcode))].filter((pc) => !counts.has(pc)).sort().slice(0, 2);
const picks = [...new Set([...busiest, ...onDay31.map((u) => u.postcode), ...clearedSince.map((u) => u.postcode), ...quiet])];

test(`postcode pages: the 30-day remarks equal the committed data on ${picks.length} pages`, async ({ page }) => {
  test.setTimeout(120_000);
  for (const pc of picks) {
    const label = `/postnummer/${pc}`;
    await page.goto(label);
    const section = 'section[aria-labelledby="seneste"]';
    const shown = await rowsOf(page, `${section} [data-testid="unit"]`);
    const want = remarksIn(pc);
    if (!want.length) await expect(page.locator(section).getByTestId("no-recent"), label).toBeVisible();
    expectSameRows(shown, want, label);
    for (const u of [...onDay31, ...clearedSince].filter((x) => x.postcode === pc))
      expect(shown.map((s) => s.id), `${label}: ${u.id} ${u.name} must not be listed`).not.toContain(u.id);
  }
  console.log(
    `Remarks audit: ${picks.length} postcode pages match; ${onDay31.length} units on the excluded day 31 and ${clearedSince.length} cleared since a remark are not listed.`,
  );
});
