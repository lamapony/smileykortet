import { expect, test } from "@playwright/test";

// The home chain finder: a brand that is not the first name of its chain ("føtex" under "Netto, føtex, Bilka") and a
// CVR number typed in must both reach the chain page. A native select could do neither.

test("typing a second brand name lists its chain and Enter opens it", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill("fotex");
  const hits = page.getByTestId("chain-hits").getByRole("link");
  await expect(hits.first()).toContainText("Netto, føtex, Bilka");
  await expect(hits.first()).toHaveAttribute("href", "/kaede/35954716");
  for (const box of await hits.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(box).toBeGreaterThanOrEqual(44);
  await field.press("Enter");
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  expect(page.url()).not.toContain("fotex");
});

test("a CVR number opens the chain; an unknown one says why and where to look", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill("99999999");
  await expect(page.getByTestId("chain-msg")).toContainText("CVR-nummer 99999999 er ikke en kæde i datasættet");
  await expect(page.getByTestId("chain-hits")).toHaveCount(0);
  await field.fill("");
  await page.getByRole("button", { name: "Åbn", exact: true }).click();
  await expect(page.getByTestId("chain-msg")).toContainText("Skriv navnet på en kæde eller et CVR-nummer");
  await field.fill("35 95 47 16");
  await page.getByRole("button", { name: "Åbn", exact: true }).click();
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Netto");
});

test("an unmatched name says so instead of an empty list", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("zzqqxx");
  await expect(page.getByTestId("chain-msg")).toContainText("Ingen kæde med mindst 10 enheder har et navn, der begynder med “zzqqxx”");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

// A brand that is one of several names of its chain opens the chain page with the unit list filtered on that brand
// (Bilka: 105 of 1.072 rows). Handed over in memory only: the URL never carries it and a reload shows the full list.
test("a brand picked in the chain finder filters the chain page's unit list on that brand", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill("bilka");
  await field.press("Enter");
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  const filter = page.getByLabel("Filtrer på navn eller adresse");
  await expect(filter).toHaveValue("Bilka");
  await expect(page.getByTestId("list-status")).toContainText("af 105 enheder der matcher");
  for (const name of await page.getByTestId("unit-list").getByTestId("unit").locator("h3").allTextContents()) expect(name.toLowerCase()).toContain("bilka");
  expect(page.url().toLowerCase()).not.toContain("bilka");

  await page.reload();
  await expect(filter).toHaveValue("");
  await expect(page.getByTestId("list-status")).toContainText("af 1.072 enheder");
});

test("a tapped chain suggestion hands over its brand; a CVR number does not", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill("føtex");
  await page.getByTestId("chain-hits").getByRole("link").first().click();
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toHaveValue("føtex");
  await expect(page.getByTestId("list-status")).toContainText("af 313 enheder der matcher");

  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("35954716");
  await page.getByLabel("Kæde eller CVR-nummer").press("Enter");
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  await expect(page.getByTestId("list-status")).toContainText("af 1.072 enheder");
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toHaveValue("");
});
