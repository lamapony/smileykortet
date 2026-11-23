import { expect, test, type Locator, type Page } from "@playwright/test";
import { readData } from "./helpers";

// "Vis flere" must hand focus to the first row it revealed. Before: focus stayed on the button, so Tab skipped all 25 new
// rows and landed on the source line; on the last page the button disappeared and focus fell back to the page top.
test.use({ viewport: { width: 375, height: 812 } });

type Entry = { postcode?: string; cvr?: string; units: number };
const postcodes = readData<Entry[]>("postcodes.json");
const chains = readData<Entry[]>("chains.json");
const big = postcodes.find((p) => p.postcode === "2200")!;
const lastPage = postcodes.find((p) => p.units > 25 && p.units <= 50)!;
const chain = chains.find((c) => c.units > 50)!;

async function ready(list: Locator) {
  await expect(list.getByTestId("list-status")).toContainText("Viser 25 af");
}
const focusedUnitId = (page: Page) =>
  page.evaluate(() => document.activeElement?.closest("[data-testid=unit]") === document.activeElement ? document.activeElement?.getAttribute("data-unit-id") : null);

test("keyboard: Enter on Vis flere focuses row 26, and Tab goes to that row's report link", async ({ page }) => {
  expect(big.units).toBeGreaterThan(50);
  await page.goto(`/postnummer/${big.postcode}`);
  const list = page.locator("#alle");
  await ready(list);
  await list.getByRole("button", { name: "Vis 25 flere" }).focus();
  await page.keyboard.press("Enter");
  const rows = list.getByTestId("unit");
  await expect(rows).toHaveCount(50);
  const id26 = await rows.nth(25).getAttribute("data-unit-id");
  await expect.poll(() => focusedUnitId(page)).toBe(id26);
  await expect(rows.nth(25)).toBeInViewport();
  await page.keyboard.press("Tab");
  expect(await page.evaluate(() => document.activeElement?.getAttribute("data-testid"))).toBe("report-link");
  await expect(rows.nth(25).getByTestId("report-link")).toBeFocused();
});

test("last page: the button disappears and focus lands on the first new row, not the page top", async ({ page }) => {
  await page.goto(`/postnummer/${lastPage.postcode}`);
  const list = page.locator("#alle");
  await ready(list);
  await list.getByRole("button", { name: `Vis ${lastPage.units - 25} flere` }).click();
  const rows = list.getByTestId("unit");
  await expect(rows).toHaveCount(lastPage.units);
  await expect(list.getByRole("button", { name: /flere$/ })).toHaveCount(0);
  await expect.poll(() => focusedUnitId(page)).toBe(await rows.nth(25).getAttribute("data-unit-id"));
});

test("chain list grouped by postcode: focus goes to a unit row, never a postcode header", async ({ page }) => {
  await page.goto(`/kaede/${chain.cvr}`);
  const list = page.locator("#enheder");
  await ready(list);
  await list.getByRole("button", { name: "Vis 25 flere" }).click();
  const rows = list.getByTestId("unit");
  await expect(rows).toHaveCount(50);
  await expect.poll(() => focusedUnitId(page)).toBe(await rows.nth(25).getAttribute("data-unit-id"));
});

test("filtered list: Vis flere focuses the first newly shown match", async ({ page }) => {
  await page.goto(`/postnummer/${big.postcode}`);
  const list = page.locator("#alle");
  await ready(list);
  await page.getByLabel("Filtrer på navn eller adresse").fill("nørrebrogade");
  await expect(list.getByTestId("list-status")).toContainText("der matcher");
  const more = list.getByRole("button", { name: /Vis \d+ flere/ });
  test.skip((await more.count()) === 0, "fewer than 26 matches in this snapshot");
  await more.click();
  const rows = list.getByTestId("unit");
  await expect.poll(() => focusedUnitId(page)).toBe(await rows.nth(25).getAttribute("data-unit-id"));
  await expect(rows.nth(25)).toContainText(/nørrebrogade/i);
});
