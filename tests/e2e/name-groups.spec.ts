import { expect, test } from "@playwright/test";

// REMA 1000 has 444 units in the 18.11.2026 data, each shop under its own CVR number, so it is not a chain (one CVR with 10+ units).
// Both chain finders used to stop at "no chain"; they now say how many units carry the name and where to find one.

test("home chain finder: a franchise name says how many units carry it and the link focuses the postcode field", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("Rema 1000");
  await expect(page.getByTestId("chain-msg")).toContainText("Ingen kæde med mindst 10 enheder");
  const note = page.getByTestId("name-group");
  await expect(note).toContainText(/Uden for kæderne har [\d.]+ enheder et navn, der begynder med “Rema 1000”/);
  await expect(note).toContainText(/[\d.]+ CVR-numre med under 10 enheder hver/);
  const link = note.getByRole("link", { name: "Find en af dem via postnummer eller by" });
  expect((await link.boundingBox())!.height).toBeGreaterThan(0);
  await link.click();
  await expect(page.getByLabel("Postnummer eller by")).toBeFocused();
  expect(page.url()).not.toContain("rema");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("home chain finder: a brand split between chains and small companies lists the chains and the rest", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("superbrugsen");
  await expect(page.getByTestId("chain-hits").getByRole("link").first()).toBeVisible();
  await expect(page.getByTestId("name-group")).toContainText(/Uden for kæderne har [\d.]+ enheder/);
});

test("home chain finder: a name with no units outside the chains adds nothing", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("Netto");
  await expect(page.getByTestId("chain-hits").getByRole("link").first()).toBeVisible();
  await expect(page.getByTestId("name-group")).toHaveCount(0);
});

test("/kaeder: a franchise name keeps the field in place and points to the postcode search", async ({ page }) => {
  await page.goto("/kaeder");
  const field = page.getByRole("searchbox", { name: "Find en kæde" });
  const before = await field.boundingBox();
  await field.fill("min kobmand");
  await expect(page.getByTestId("chain-none")).toBeVisible();
  const note = page.getByTestId("name-group");
  await expect(note).toContainText(/Uden for kæderne har [\d.]+ enheder et navn, der begynder med “min kobmand”/);
  expect(await field.boundingBox()).toEqual(before);
  await note.getByRole("link", { name: /postnummer eller by på forsiden/ }).click();
  await expect(page).toHaveURL(/\/$/);
});
