import { expect, test } from "@playwright/test";
import { committedUnits } from "./helpers";

test.use({ viewport: { width: 375, height: 812 } });

// 8000 Aarhus C spells one square two ways in the published data: "Skt. Clemens Torv" and "Sct.Clemens Torv". Typing
// either spelling, or the full "Sankt", must list every unit on the square. The expected set is read from the committed
// data by street name alone, independent of the app's matcher.
test("an abbreviated street name finds the units written with the other spelling", async ({ page }) => {
  const square = committedUnits()
    .filter((u) => u.postcode === "8000" && /clemens\s*torv/i.test(u.address))
    .map((u) => u.id)
    .sort();
  expect(square.length).toBeGreaterThan(1);

  await page.goto("/postnummer/8000");
  const list = page.locator("#alle");
  const filter = list.getByLabel("Filtrer på navn eller adresse");
  await expect(filter).toBeEnabled();
  for (const typed of ["Skt. Clemens Torv", "Sct. Clemens Torv", "Sankt Clemens Torv"]) {
    await filter.fill(typed);
    await expect(list.getByTestId("list-status")).toContainText(`Viser ${square.length} af ${square.length} enheder der matcher`);
    const ids = await list.getByTestId("unit").evaluateAll((rows) => rows.map((r) => r.getAttribute("data-unit-id")));
    expect(ids.sort(), typed).toEqual(square);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
