// Small postcodes (at most 5 units, 236 of 958 pages in the 18.11.2026 data) list their units on the first screen,
// before the distribution, without a name filter. From 6 units the filter and the "Find en enhed" link stay.
import { expect, test } from "@playwright/test";
import { committedUnits, expectedResultText, readData } from "./helpers";

type Pc = { postcode: string; city: string; units: number; rated: number };
const postcodes = readData<Pc[]>("postcodes.json");
const units = committedUnits();
const one = postcodes.find((p) => p.units === 1 && p.rated === 1)!;
const five = postcodes.find((p) => p.units === 5)!;
const six = postcodes.find((p) => p.units === 6)!;

test("a one-unit postcode shows its unit on the first phone screen, above the distribution, in the singular", async ({ page }) => {
  const u = units.find((x) => x.postcode === one.postcode)!;
  await page.goto(`/postnummer/${one.postcode}`);
  await expect(page.locator("header p.text-lead")).toHaveText("1 fødevarevirksomhed i Fødevarestyrelsens smileydata.");
  await expect(page.getByRole("heading", { level: 2, name: `Enheden i ${one.postcode}` })).toBeVisible();
  await expect(page.getByRole("searchbox")).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Find en enhed/ })).toHaveCount(0);

  const row = page.locator(`[data-unit-id="${u.id}"]`);
  await expect(row).toHaveCount(1);
  await expect(row.locator('[data-figure="result"]')).toHaveText(expectedResultText(u.r1, u.type));
  await expect(row.getByTestId("report-link")).toHaveAttribute("href", u.url);
  const rowBox = (await row.boundingBox())!;
  const distBox = (await page.locator("figure").first().boundingBox())!;
  expect(rowBox.y).toBeLessThan(distBox.y);
  expect(rowBox.y + rowBox.height).toBeLessThanOrEqual(page.viewportSize()!.height);

  await expect(page.locator("figure p").first()).toHaveText("Andelen er af den 1 enhed med et offentliggjort resultat (n). I alt 1 enhed.");
  await expect(page.getByTestId("small-list").getByTestId("source")).toContainText("Data hentet");
});

test("a five-unit postcode lists all five without a filter; a six-unit postcode keeps the filter", async ({ page }) => {
  await page.goto(`/postnummer/${five.postcode}`);
  await expect(page.getByRole("heading", { level: 2, name: `Alle 5 enheder i ${five.postcode}` })).toBeVisible();
  const ids = units.filter((x) => x.postcode === five.postcode).map((x) => x.id).sort();
  const shown = await page.getByTestId("small-list").getByTestId("unit").evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect([...shown].sort()).toEqual(ids);
  await expect(page.getByRole("searchbox")).toHaveCount(0);

  await page.goto(`/postnummer/${six.postcode}`);
  await expect(page.getByTestId("small-list")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Find en enhed blandt de 6" })).toBeVisible();
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toBeEnabled();
});
