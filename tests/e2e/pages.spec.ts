import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Chain = { cvr: string; units: number; rated: number; share1: number | null };
const chains = readData<Chain[]>("chains.json");
const manifest = readData<{ rows: { canteens: number } }>("manifest.json");

test("/kaeder lists only CVRs with >= 10 units, n next to every percentage, sortable", async ({ page }) => {
  await page.goto("/kaeder");
  const items = page.locator("[data-cvr]");
  await expect(items).toHaveCount(chains.length);
  expect(chains.every((c) => c.units >= 10)).toBe(true);
  for (const li of (await items.all()).slice(0, 60)) {
    const cvr = await li.getAttribute("data-cvr");
    const c = chains.find((x) => x.cvr === cvr)!;
    await expect(li.locator("[data-n]")).toContainText(`n = ${c.rated.toLocaleString("da-DK")}`);
  }
  await page.getByRole("button", { name: /Andel uden anmærkninger/ }).click();
  await expect(page.getByRole("button", { name: /Andel uden anmærkninger/ })).toHaveAttribute("aria-pressed", "true");
});

test("chain page: distribution with n and units grouped by postcode", async ({ page }) => {
  const c = chains[0];
  await page.goto(`/kaede/${c.cvr}`);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator('[data-figure="rated"]').first()).toHaveText(c.rated.toLocaleString("da-DK"));
  await expect(page.locator('[data-figure="total"]').first()).toHaveText(c.units.toLocaleString("da-DK"));
  await expect(page.getByTestId("list-status")).toContainText(`af ${c.units.toLocaleString("da-DK")} enheder`);
  await expect(page.getByTestId("unit-list").getByRole("heading", { level: 3 }).first()).toHaveText(/^\d{4} /);
  await expect(page.getByTestId("source").first()).toContainText("Data hentet");
});

test("chain page: the filter finds units by postcode and town, not only by name or street", async ({ page }) => {
  await page.goto("/kaede/35954716");
  const filter = page.getByLabel("Filtrer på navn, adresse, postnummer eller by");
  await expect(filter).toBeEnabled();
  const groups = page.getByTestId("unit-list").getByRole("heading", { level: 3 });

  await filter.fill("8000");
  await expect(page.getByTestId("list-status")).toContainText("der matcher");
  await expect(groups).toHaveText(["8000 Aarhus C"]);

  await filter.fill("aarhus");
  await expect(page.getByTestId("list-status")).toContainText("der matcher");
  expect(await groups.count()).toBeGreaterThan(1);
  for (const t of await groups.allTextContents()) expect(t).toContain("Aarhus");

  await filter.fill("zzqqxx");
  await expect(page.getByTestId("empty")).toContainText("vejnavnet eller byen");
});

test("canteen page: national distribution, areas and search within canteens", async ({ page }) => {
  await page.goto("/kantiner");
  await expect(page.locator('[data-figure="canteens"]')).toHaveText(manifest.rows.canteens.toLocaleString("da-DK"));
  await expect(page.getByTestId("area").first()).toContainText("Postnr.");
  const input = page.getByLabel("Søg på navn, firma, adresse, postnummer eller by");
  await expect(input).toBeEnabled();
  await input.fill("kantine");
  await expect(page.getByTestId("list-status")).toContainText("der matcher");
  for (const t of (await page.getByTestId("unit").locator("h3").allTextContents()).slice(0, 25)) expect(t.toLowerCase()).toContain("kantine");
});

test("latest remarks: grouped by date, filter by postcode area", async ({ page }) => {
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await page.getByRole("button", { name: "2000-2999" }).click();
  for (const t of (await page.getByTestId("recent-unit").locator(".meta").allTextContents()).slice(0, 30)) expect(t).toMatch(/, 2\d{3} /);
  for (const code of await page.locator('[data-figure="result"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-code"))))
    expect(["2", "3", "4"]).toContain(code);
});

test("method page carries the appeal note, findsmiley.dk link and the manifest", async ({ page }) => {
  await page.goto("/metode");
  await expect(page.getByRole("heading", { name: "Resultater kan påklages og ændres" })).toBeVisible();
  await expect(page.locator('a[href="https://www.findsmiley.dk"]').first()).toBeVisible();
  await expect(page.getByTestId("manifest")).toContainText("Fødevarestyrelsen");
  await expect(page.getByTestId("constants")).toContainText("Mindste antal enheder for en kæde");
});
