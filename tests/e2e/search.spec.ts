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

test("text that starts no town says so and offers a matching chain instead of a silent dead end", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Postnummer eller by");
  const msg = page.getByTestId("pc-nomatch");
  // A town prefix keeps the message empty.
  await field.fill("Køb");
  await expect(page.getByRole("list", { name: "Forslag" })).toBeVisible();
  await expect(msg).toHaveText("");
  // A brand: no town starts with it, so the field says what it searches and links the chain.
  await field.fill("netto");
  await expect(msg).toContainText("Ingen by i datasættet begynder med “netto”");
  await expect(field).toHaveAttribute("aria-describedby", "pc-nomatch");
  const hit = page.getByTestId("pc-chain-hits").getByRole("link", { name: /Netto, føtex, Bilka/ });
  await expect(hit).toHaveAttribute("href", "/kaede/35954716");
  // A street matches no chain: the message stands alone.
  await field.fill("Nørrebrogade");
  await expect(msg).toContainText("“Nørrebrogade”");
  await expect(page.getByTestId("pc-chain-hits")).toHaveCount(0);
  // Digits stay on the postcode path, with its own note.
  await field.fill("0999");
  await expect(msg).toHaveText("");
  await expect(page.getByTestId("pc-notfound")).toBeVisible();
  // The chain link opens the chain page.
  await field.fill("netto");
  await hit.click();
  await expect(page).toHaveURL(/\/kaede\/35954716\/?$/);
});
