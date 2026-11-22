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

test("a town spread over many postcodes is one suggestion that opens all its units", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("København");
  const list = page.getByRole("list", { name: "Forslag" });
  // København K (189 postcodes) and V are one row each, so N, Ø and S are no longer pushed out of the list.
  await expect(list.getByRole("button", { name: /^København K, alle [\d.]+ postnumre/ })).toBeVisible();
  await expect(list.getByRole("button", { name: /^København V, alle [\d.]+ postnumre/ })).toBeVisible();
  await expect(list.getByRole("button", { name: /^2200 København N/ })).toBeVisible();
  await expect(list.getByRole("button", { name: /^2100 København Ø/ })).toBeVisible();

  await list.getByRole("button", { name: /^København K, alle/ }).click();
  await expect(page).toHaveURL(/#by=koebenhavn-k$/);
  const result = page.getByTestId("pc-result");
  await expect(result.getByRole("heading", { name: "København K", level: 2 })).toBeVisible();
  await expect(result.getByTestId("list-status")).toContainText(/Viser 25 af 1\.\d{3} enheder, sorteret efter postnummer og navn/);
  await page.getByLabel("Filtrer på navn eller adresse").fill("nyhavn");
  await expect(result.getByTestId("list-status")).toContainText("der matcher");
  const rows = result.getByTestId("unit");
  expect(await rows.count()).toBeGreaterThan(1);
  for (const t of await rows.allTextContents()) expect(t.toLowerCase()).toContain("nyhavn");
  // Postcode group headers say where each unit is.
  await expect(result.locator("li.grp").first()).toContainText(/^1\d{3} København K/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  await page.goto("/#by=koebenhavn-k");
  await expect(page.getByTestId("pc-result").getByRole("heading", { name: "København K", level: 2 })).toBeVisible();
  await expect(page.getByTestId("unit").first()).toBeVisible();
});
