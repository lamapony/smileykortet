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

test("typing a brand beyond a chain's top three names finds its chain, says why, and opens it", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill("Starbucks");
  const hits = page.getByTestId("chain-hits").getByRole("link");
  await expect(hits).toHaveCount(1);
  await expect(hits.first()).toContainText("Netto, føtex, Bilka");
  await expect(hits.first().getByTestId("chain-extra")).toHaveText("Herunder: Starbucks (16)");
  await expect(hits.first()).toHaveAttribute("href", "/kaede/35954716");
  expect((await hits.first().boundingBox())!.height).toBeGreaterThanOrEqual(44);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  await field.press("Enter");
  await expect(page).toHaveURL(/\/kaede\/35954716$/);
  await expect(page.getByTestId("chain-extra-names")).toContainText("Salling (25), Starbucks (16), Carl's Jr. (16)");
});

test("an unmatched name says so instead of an empty list", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("zzqqxx");
  await expect(page.getByTestId("chain-msg")).toContainText("Ingen kæde med mindst 10 enheder har et navn, der begynder med “zzqqxx”");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
