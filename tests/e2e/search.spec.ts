import { expect, test } from "@playwright/test";

test.use({ viewport: { width: 375, height: 812 } });

// Since round 2 the search opens the postcode page (distribution, recent remarks, every unit with a filter).
test("search postcode 2200, land on its page with results, date and official report link, then filter by name", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("2200");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(/\/postnummer\/2200$/);
  await expect(page.getByRole("heading", { level: 1, name: "2200 København N" })).toBeVisible();
  const result = page.locator("#alle");
  await expect(result.getByTestId("list-status")).toContainText(/Viser 25 af [\d.]+ enheder/);
  const rows = result.getByTestId("unit");
  await expect(rows).toHaveCount(25);
  const first = rows.first();
  await expect(first.getByTestId("result")).toContainText(/Kontrol \d{2}\.\d{2}\.\d{4}|Intet kontrolresultat offentliggjort/);
  const id = await first.getAttribute("data-unit-id");
  await expect(first.getByTestId("report-link")).toHaveAttribute("href", `https://findsmiley.dk/${id}`);
  await expect(first.getByTestId("report-link")).toContainText("Kontrolrapport på findsmiley.dk");

  await page.getByRole("searchbox", { name: /^Find et sted i \d{4}/ }).fill("noerrebrogade");
  await expect(result.getByTestId("list-status")).toContainText("der matcher");
  for (const t of await rows.allTextContents()) expect(t.toLowerCase()).toContain("nørrebrogade");

  await page.getByRole("searchbox", { name: /^Find et sted i \d{4}/ }).fill("zzqqxx");
  await expect(result.getByTestId("list-status")).toContainText("Ingen enheder matcher");
  await expect(result.getByTestId("empty")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  // Back returns to the search (a real history entry, not a replaced hash).
  await page.goBack();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByLabel("Postnummer eller by")).toBeVisible();
});

test("town name suggests postcodes as links; unknown postcode says so", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("Aarhus");
  const pick = page.getByTestId("pc-suggestions").getByRole("link", { name: /8000 Aarhus C/ });
  await expect(pick).toHaveAttribute("href", "/postnummer/8000");
  await pick.click();
  await expect(page.getByRole("heading", { level: 1, name: "8000 Aarhus C" })).toBeVisible();
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("0999");
  await expect(page.getByTestId("pc-notfound")).toContainText("ingen fødevarevirksomheder med postnummer 0999");
});

test("a postcode in an old URL hash (#postnummer=5000) opens its page", async ({ page }) => {
  await page.goto("/#postnummer=5000");
  await expect(page).toHaveURL(/\/postnummer\/5000$/);
  await expect(page.getByRole("heading", { level: 1, name: "5000 Odense C" })).toBeVisible();
  await expect(page.getByTestId("unit").first()).toBeVisible();
});

test("an old hash with an unknown postcode stays on the search and says so", async ({ page }) => {
  await page.goto("/#postnummer=0999");
  await expect(page.getByTestId("pc-notfound")).toContainText("postnummer 0999");
  await expect(page).toHaveURL(/\/#postnummer=0999$/);
});

test("shows an error with retry when the postcode file cannot load", async ({ page }) => {
  await page.route(/\/data\/\d{14}\/pc\/2100\.json$/, (r) => r.fulfill({ status: 500, body: "" }));
  await page.goto("/postnummer/2100");
  await expect(page.getByRole("alert").filter({ hasText: "Listen" })).toContainText("listen kunne ikke hentes");
  await expect(page.getByRole("button", { name: "Prøv igen" })).toBeVisible();
});
