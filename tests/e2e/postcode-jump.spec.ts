import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test("postcode page: type another postcode and land on its page without going home", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const field = page.getByLabel("Andet postnummer eller by");
  await expect(field).toBeVisible();
  // The field sits in the first screen on a phone.
  const box = await field.boundingBox();
  expect(box!.y + box!.height).toBeLessThanOrEqual(812);
  await field.fill("2100");
  await page.getByRole("button", { name: "Gå til", exact: true }).click();
  await expect(page).toHaveURL(/\/postnummer\/2100$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("2100 København Ø");
});

test("postcode page: a town with one postcode opens it; a split town lists its postcodes; unknown says so", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const field = page.getByLabel("Andet postnummer eller by");
  const status = page.getByTestId("pc-jump-status");
  const top = await page.getByRole("heading", { level: 2 }).first().boundingBox();

  await field.fill("Aarhus");
  // Typing never moves the page below the field.
  expect((await page.getByRole("heading", { level: 2 }).first().boundingBox())!.y).toBe(top!.y);
  await page.getByRole("button", { name: "Gå til", exact: true }).click();
  await expect(status).toContainText("3 postnumre matcher");
  await status.getByRole("link", { name: /8200 Aarhus N/ }).click();
  await expect(page).toHaveURL(/\/postnummer\/8200$/);

  await page.getByLabel("Andet postnummer eller by").fill("0999");
  await page.getByRole("button", { name: "Gå til", exact: true }).click();
  await expect(page.getByTestId("pc-jump-status")).toContainText("ingen fødevarevirksomheder med postnummer 0999");

  await page.getByLabel("Andet postnummer eller by").fill("roskilde");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/postnummer\/4000$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
