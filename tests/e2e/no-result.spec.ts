// A unit without a published result (6.929 without result or date in the 18.11.2026 snapshot: 4.564 Detail and 2.365
// Engros) says why at the result itself, in findsmiley.dk's words for that unit type: retail mentions risk group
// "ultralav", wholesale says only "Virksomheden har endnu ikke fået kontrol". Rows with a result never get the line.
import { expect, test } from "@playwright/test";
import { committedUnits } from "./helpers";

const REASON_DETAIL = "Virksomheden har enten endnu ikke fået kontrol, eller også er virksomheden indplaceret i risikogruppe ultralav";
const REASON_ENGROS = "Virksomheden har endnu ikke fået kontrol";

test("units without a result show findsmiley.dk's wording for Detail vs Engros; rated units do not", async ({ page }) => {
  // The first postcode (by number) whose alphabetical first page holds a Detail unrated row, an Engros unrated row and a rated row.
  const byPc = new Map<string, ReturnType<typeof committedUnits>>();
  for (const u of committedUnits()) byPc.set(u.postcode, [...(byPc.get(u.postcode) ?? []), u]);
  let detailId = "";
  let engrosId = "";
  const pc = [...byPc.keys()]
    .filter((p) => /^\d{4}$/.test(p))
    .sort()
    .find((p) => {
      const first = byPc
        .get(p)!
        .sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id))
        .slice(0, 25);
      const d = first.find((u) => u.r1 == null && u.d1 == null && u.type === "Detail");
      const e = first.find((u) => u.r1 == null && u.d1 == null && u.type === "Engros");
      if (!d || !e || !first.some((u) => u.r1 != null)) return false;
      detailId = d.id;
      engrosId = e.id;
      return true;
    });
  expect(pc, "a postcode with Detail unrated, Engros unrated and rated rows on its first page").toBeTruthy();

  await page.goto(`/postnummer/${pc}`);
  const rows = page.locator('#alle [data-testid="unit"]');
  await expect(rows.first()).toBeVisible();
  await expect(page.getByTestId("list-status")).toContainText("Viser ");
  const detailRow = page.locator(`#alle [data-unit-id="${detailId}"]`);
  const engrosRow = page.locator(`#alle [data-unit-id="${engrosId}"]`);
  const rated = rows.filter({ has: page.locator('[data-figure="result"]:not([data-code=""])') });

  await expect(detailRow.getByTestId("no-result-reason")).toHaveText(`${REASON_DETAIL} (findsmiley.dk).`);
  await expect(engrosRow.getByTestId("no-result-reason")).toHaveText(`${REASON_ENGROS} (findsmiley.dk).`);
  expect(await rated.count()).toBeGreaterThan(0);
  await expect(rated.getByTestId("no-result-reason")).toHaveCount(0);
});

test("method page states both the retail and wholesale wording for units without a result", async ({ page }) => {
  await page.goto("/metode");
  const meaning = page.locator('section[aria-labelledby="betyder"]');
  await expect(meaning).toContainText("risikogruppe ultralav");
  await expect(meaning).toContainText("detailvirksomheder");
  await expect(meaning).toContainText("engrosvirksomheder");
  await expect(page.getByTestId("constants")).toContainText(REASON_ENGROS);
});
