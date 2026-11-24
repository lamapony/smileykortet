// "Resultatkode 2/3" is shown without wording for retail units (FVST does not publish the mapping). The reader must be
// one tap away from the explanation: every neutral label links to /metode#betyder.
import { expect, test } from "@playwright/test";
import { committedUnits } from "./helpers";

test("a retail unit with code 2 links to the explanation of the codes, and the link lands on it", async ({ page }) => {
  const u = committedUnits().find((x) => x.type === "Detail" && x.r1 === 2 && x.postcode === "2200")!;
  expect(u, "a retail unit with code 2 in 2200").toBeTruthy();
  await page.goto("/postnummer/2200");
  const filter = page.getByLabel("Filtrer på navn eller adresse");
  await expect(filter).toBeEnabled();
  await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
  const row = page.locator(`[data-unit-id="${u.id}"]`).last();
  const link = row.getByTestId("codes-link");
  await expect(link).toHaveText("Hvad betyder kode 2?");
  await expect(link).toHaveAttribute("href", "/metode#betyder");
  await link.click();
  await expect(page).toHaveURL(/\/metode#betyder$/);
  await expect(page.getByRole("heading", { name: "Hvad resultaterne betyder" })).toBeInViewport();
});

test("rows with a worded result (code 1, or wholesale) carry no codes link", async ({ page }) => {
  const all = committedUnits();
  for (const u of [all.find((x) => x.type === "Detail" && x.r1 === 1 && x.postcode === "2200")!, all.find((x) => x.type === "Engros" && x.r1 === 2)!]) {
    await page.goto(`/postnummer/${u.postcode}`);
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.locator(`[data-unit-id="${u.id}"]`).last();
    await expect(row.locator('[data-figure="result"]')).toBeVisible();
    await expect(row.getByTestId("codes-link")).toHaveCount(0);
  }
});

test("distributions with neutral code labels link to the explanation; wholesale-only ones do not need it", async ({ page }) => {
  for (const path of ["/", "/postnummer/2200", "/kantiner", "/kaede/35954716"]) {
    await page.goto(path);
    const link = page.locator("figure").first().getByTestId("codes-link");
    await expect(link, path).toHaveText("Hvad betyder resultatkoderne?");
    await expect(link, path).toHaveAttribute("href", "/metode#betyder");
  }
  // 1409 is wholesale-only in the committed data (asserted in regressions.spec.ts): labels carry the full wording.
  await page.goto("/postnummer/1409");
  await expect(page.locator("figure").first().getByTestId("codes-link")).toHaveCount(0);
});
