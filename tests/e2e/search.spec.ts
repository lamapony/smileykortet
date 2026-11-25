import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

test("search postcode 2200, see results with date and official report link, then filter by name", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("2200");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(/#postnummer=2200$/);
  const result = page.getByTestId("pc-result");
  await expect(result.getByRole("heading", { name: "2200 København N" })).toBeVisible();
  await expect(result.getByTestId("list-status")).toContainText(/Viser 25 af [\d.]+ enheder/);
  const rows = result.getByTestId("unit");
  await expect(rows).toHaveCount(25);
  const first = rows.first();
  await expect(first.getByTestId("result")).toContainText(/Kontrol \d{2}\.\d{2}\.\d{4}|Intet kontrolresultat offentliggjort/);
  const id = await first.getAttribute("data-unit-id");
  await expect(first.getByTestId("report-link")).toHaveAttribute("href", `https://findsmiley.dk/${id}`);
  await expect(first.getByTestId("report-link")).toContainText("Kontrolrapport på findsmiley.dk");

  await page.getByLabel("Filtrer på navn eller adresse").fill("noerrebrogade");
  await expect(result.getByTestId("list-status")).toContainText("der matcher");
  for (const t of await rows.allTextContents()) expect(t.toLowerCase()).toContain("nørrebrogade");

  await page.getByLabel("Filtrer på navn eller adresse").fill("zzqqxx");
  await expect(result.getByTestId("empty")).toContainText("Ingen enheder matcher");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("town name suggests postcodes; unknown postcode says so", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("Aarhus");
  await page.getByRole("button", { name: /8000 Aarhus C/ }).click();
  await expect(page.getByTestId("pc-result").getByRole("heading", { name: "8000 Aarhus C" })).toBeVisible();
  await page.getByLabel("Postnummer eller by").fill("0999");
  await expect(page.getByTestId("pc-notfound")).toContainText("ingen fødevarevirksomheder med postnummer 0999");
});

test("a town typed without Danish letters still suggests its postcodes", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Postnummer eller by");
  await field.fill("Koge");
  await page.getByRole("button", { name: /4600 Køge/ }).click();
  await expect(page.getByTestId("pc-result").getByRole("heading", { name: "4600 Køge" })).toBeVisible();
  await field.fill("Kobenhavn");
  await expect(page.getByRole("list", { name: "Forslag" }).getByRole("button", { name: /København/ }).first()).toBeVisible();
});

test("a postcode in the URL hash is restored on load", async ({ page }) => {
  await page.goto("/#postnummer=5000");
  await expect(page.getByTestId("pc-result").getByRole("heading", { name: "5000 Odense C" })).toBeVisible();
  await expect(page.getByTestId("unit").first()).toBeVisible();
});

test("shows an error with retry when the postcode file cannot load", async ({ page }) => {
  await page.route(/\/data\/\d{14}\/pc\/2100\.json$/, (r) => r.fulfill({ status: 500, body: "" }));
  await page.goto("/#postnummer=2100");
  await expect(page.getByRole("alert").filter({ hasText: "Listen" })).toContainText("Listen kunne ikke hentes");
  await expect(page.getByRole("button", { name: "Prøv igen" })).toBeVisible();
});

test("a house number lists that door and its published result, not every number that contains those digits", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const field = page.getByLabel("Filtrer på navn eller adresse");
  await expect(field).toBeEnabled();
  await field.fill("norrebrogade 1");
  const list = page.getByTestId("unit-list");
  await expect(page.getByTestId("list-status")).toHaveText(/Viser 2 af 2 enheder der matcher/);
  await expect(list.getByTestId("unit")).toHaveCount(2);
  // Both published rows are door 1, result 1. The old matcher also returned 155B, 16, 10 and the rest of the street.
  const shop = list.getByTestId("unit").filter({ hasText: "Nbro Shop" });
  await expect(shop.locator(".meta").first()).toHaveText("Nørrebrogade 1");
  await expect(shop.getByTestId("result")).toContainText("Ingen anmærkninger");
  await expect(shop.getByTestId("result")).toContainText("Kontrol 19.02.2026");
  const alefarm = list.getByTestId("unit").filter({ hasText: "ALEFARM NBRO ApS" });
  await expect(alefarm.locator(".meta").first()).toHaveText("Nørrebrogade 1");
  await expect(alefarm.getByTestId("result")).toContainText("Ingen anmærkninger");
  await expect(alefarm.getByTestId("result")).toContainText("Kontrol 03.06.2026");
  await expect(list).not.toContainText("155");
  await expect(list).not.toContainText("Butik 16");

  await field.fill("nørrebrogade 155");
  await expect(page.getByTestId("list-status")).toHaveText(/Viser 2 af 2 enheder der matcher/);
  const letter = list.getByTestId("unit").filter({ hasText: "Cismofytten" });
  await expect(letter.locator(".meta").first()).toHaveText("Nørrebrogade 155B");
  await expect(letter.getByTestId("result")).toContainText("Ingen anmærkninger");
  await expect(letter.getByTestId("result")).toContainText("Kontrol 09.01.2026");
  const seven = list.getByTestId("unit").filter({ hasText: "7-Eleven Butik 2" });
  await expect(seven.locator(".meta").first()).toHaveText("Nørrebrogade 155");
  await expect(seven.getByTestId("result")).toContainText("Kontrol 11.06.2025");

  // Door 2 does not exist. The one row is a store whose name is "Butik 2"; floors such as "51 2" stay out.
  await field.fill("nørrebrogade 2");
  await expect(page.getByTestId("list-status")).toHaveText(/Viser 1 af 1 enheder der matcher/);
  await expect(list.getByTestId("unit")).toHaveCount(1);
  await expect(list.getByTestId("unit").locator(".meta").first()).toHaveText("Nørrebrogade 155");
  await expect(list.getByTestId("unit")).toContainText("7-Eleven Butik 2");
  await expect(list).not.toContainText("Nørrebrogade 51");
});

test("Enter in the name filter goes to the matches: focus leaves the field and the match is on screen", async ({ page }) => {
  // iPhone SE height: before, Enter did nothing, focus (and a phone's keyboard) stayed, and the match began at y 371 of 568.
  await page.setViewportSize({ width: 375, height: 568 });
  await page.goto("/postnummer/2200");
  const field = page.getByLabel("Filtrer på navn eller adresse");
  await expect(field).toBeEnabled();
  await expect(field).toHaveAttribute("enterkeyhint", "search");
  await field.fill("pizza jagtvej");
  const list = page.getByTestId("unit-list");
  await expect(page.getByTestId("list-status")).toContainText("Viser 1 af 1 enheder der matcher");
  await field.press("Enter");
  await expect(list).toBeFocused();
  await expect(list).toHaveAccessibleName(/Viser 1 af 1 enheder der matcher/);
  const box = await list.getByTestId("unit").first().boundingBox();
  expect(box!.y).toBeGreaterThanOrEqual(0);
  expect(box!.y + box!.height).toBeLessThanOrEqual(568);
  // The field stays in view right above, and the next Tab lands on the first match's report link.
  const fieldBox = await field.boundingBox();
  expect(fieldBox!.y).toBeGreaterThanOrEqual(0);
  await page.keyboard.press("Tab");
  await expect(list.getByTestId("report-link").first()).toBeFocused();

  // No match: Enter keeps the cursor in the field so the reader can correct the text.
  await field.fill("zzqqxx");
  await expect(page.getByTestId("empty")).toBeVisible();
  await field.press("Enter");
  await expect(field).toBeFocused();
});
