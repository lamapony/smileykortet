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

test("a real postcode without units offers its neighbours in number order instead of the largest postcodes", async ({ page }) => {
  // 1308 København K is in DAR's postcode register but has no units in the data.
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("1308");
  await expect(page.getByTestId("pc-notfound")).toContainText("ingen fødevarevirksomheder med postnummer 1308");
  const near = page.getByTestId("pc-near");
  await expect(near.getByRole("button")).toHaveText([/^1304 København K/, /^1306 København K/, /^1307 København K/, /^1309 København K/, /^1310 København K/, /^1313 København K\s*1 enhed$/]);
  await expect(page.getByText("Postnumre med flest enheder:")).toBeHidden();
  await near.getByRole("button", { name: /1307 København K/ }).click();
  const title = page.getByTestId("pc-result").getByRole("heading", { name: "1307 København K" });
  await expect(title).toBeFocused();
  await expect(page).toHaveURL(/#postnummer=1307$/);
  await expect(near).toBeHidden();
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
