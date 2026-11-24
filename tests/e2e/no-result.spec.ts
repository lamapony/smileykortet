// A unit without a published result (6.930 of 58.909 in the 18.11.2026 snapshot) says why at the result itself, in
// findsmiley.dk's words, instead of a bare "Intet kontrolresultat offentliggjort". Rows with a result never get the line.
import { expect, test } from "@playwright/test";
import { committedUnits } from "./helpers";

const REASON = "Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav";

test("a unit without a result explains why; units with a result do not", async ({ page }) => {
  // The first postcode (by number) whose alphabetical first page holds both kinds of row.
  const byPc = new Map<string, ReturnType<typeof committedUnits>>();
  for (const u of committedUnits()) byPc.set(u.postcode, [...(byPc.get(u.postcode) ?? []), u]);
  const pc = [...byPc.keys()]
    .filter((p) => /^\d{4}$/.test(p))
    .sort()
    .find((p) => {
      const first = byPc
        .get(p)!
        .sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id))
        .slice(0, 25);
      return first.some((u) => u.r1 == null && u.d1 == null) && first.some((u) => u.r1 != null);
    });
  expect(pc, "a postcode with both kinds of row on its first page").toBeTruthy();

  await page.goto(`/postnummer/${pc}`);
  const rows = page.locator('#alle [data-testid="unit"]');
  await expect(rows.first()).toBeVisible();
  const none = rows.filter({ has: page.locator('[data-figure="result"][data-code=""]') });
  const rated = rows.filter({ has: page.locator('[data-figure="result"]:not([data-code=""])') });
  expect(await none.count()).toBeGreaterThan(0);
  expect(await rated.count()).toBeGreaterThan(0);
  await expect(none.first().getByTestId("no-result-reason")).toHaveText(`${REASON} (findsmiley.dk).`);
  await expect(rated.getByTestId("no-result-reason")).toHaveCount(0);
});
