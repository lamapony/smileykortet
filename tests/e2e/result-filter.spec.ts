import { expect, test } from "@playwright/test";
import { committedUnits } from "./helpers";

test.use({ viewport: { width: 375, height: 812 } });

const byName = (a: { name: string; id: string }, b: { name: string; id: string }) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id);

test("postcode list: 'Med anmærkning' keeps exactly the units whose latest result is 2, 3 or 4, still by name", async ({ page }) => {
  const all = committedUnits().filter((u) => u.postcode === "2200");
  const expected = all.filter((u) => u.r1 != null && u.r1 >= 2).sort(byName);
  expect(expected.length).toBeGreaterThan(0);
  expect(expected.length).toBeLessThanOrEqual(25);

  await page.goto("/postnummer/2200");
  const list = page.locator("#alle");
  const filter = list.getByLabel("Seneste resultat");
  await expect(filter).toBeEnabled();
  await expect(filter.locator("option:checked")).toHaveText(`Alle resultater (${all.length.toLocaleString("da-DK")})`);
  await expect(filter.locator('option[value="anm"]')).toHaveText(`Med anmærkning (${expected.length})`);

  await filter.selectOption("anm");
  await expect(list.getByTestId("list-status")).toContainText(`Viser ${expected.length} af ${expected.length} enheder med anmærkning i seneste kontrol (resultat 2, 3 eller 4), sorteret efter navn`);
  const rows = list.getByTestId("unit");
  await expect(rows).toHaveCount(expected.length);
  expect(await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")))).toEqual(expected.map((u) => u.id));
  for (const code of await list.locator('[data-figure="result"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-code"))))
    expect(["2", "3", "4"]).toContain(code);
  await expect(list.getByRole("button", { name: /Vis \d+ flere/ })).toHaveCount(0);

  // Combined with the name filter; an empty result names the filter and the way back.
  await list.getByLabel("Filtrer på navn eller adresse").fill("zzqqxx");
  await expect(list.getByTestId("empty")).toContainText("Ingen enheder matcher");
  await list.getByLabel("Filtrer på navn eller adresse").fill("");
  await filter.selectOption("uden");
  const none = all.filter((u) => u.r1 == null).length;
  await expect(list.getByTestId("list-status")).toContainText(`af ${none.toLocaleString("da-DK")} enheder uden offentliggjort kontrolresultat`);
  await filter.selectOption("alle");
  await expect(list.getByTestId("list-status")).toContainText(`Viser 25 af ${all.length.toLocaleString("da-DK")} enheder, sorteret efter navn`);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("chain list: the result filter keeps the postcode grouping and only shows matching units", async ({ page }) => {
  await page.goto("/kaeder");
  const href = await page.locator('a[href^="/kaede/"]').first().getAttribute("href");
  await page.goto(href!);
  const filter = page.getByLabel("Seneste resultat");
  await expect(filter).toBeEnabled();
  await filter.selectOption("ingen");
  await expect(page.getByTestId("list-status")).toContainText("uden anmærkninger i seneste kontrol, sorteret efter postnummer og navn");
  for (const code of await page.getByTestId("unit-list").locator('[data-figure="result"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-code"))))
    expect(code).toBe("1");
});
