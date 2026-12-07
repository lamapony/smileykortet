import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Recent = { units: { name: string; address: string; postcode: string; city: string }[] };
const recent = readData<Recent>("recent.json");
// Expected counts written out independently of src/lib/search.ts: the word in name, address, postcode or town (å spelled aa).
const hits = (word: string) => recent.units.filter((u) => `${u.name} ${u.address} ${u.postcode} ${u.city}`.toLowerCase().replace(/å/g, "aa").includes(word)).length;
const odense = hits("odense");
const band5 = recent.units.filter((u) => u.postcode.startsWith("5")).length;

test("the recent feed narrows to one town by typing it, without knowing its postcode band", async ({ page }) => {
  test.skip(odense === 0, "no recent remarks in Odense in this snapshot");
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await page.getByLabel("Filtrer på by, postnummer eller navn").fill("odense");
  await expect(page.getByTestId("recent-status")).toHaveText(`${odense} kontroller med anmærkninger der matcher.`);
  const rows = await page.getByTestId("recent-unit").allTextContents();
  expect(rows.length).toBe(Math.min(odense, 60));
  for (const t of rows) expect(t).toMatch(/odense/i);
  expect(odense).toBeLessThan(band5);
});

test("a query with no match in the chosen area offers the whole country instead of a dead end", async ({ page }) => {
  const aarhus = hits("aarhus");
  test.skip(aarhus === 0, "no recent remarks in Aarhus in this snapshot");
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await page.getByRole("button", { name: "2000-2999" }).click();
  await page.getByLabel("Filtrer på by, postnummer eller navn").fill("aarhus");
  await expect(page.getByTestId("recent-empty")).toContainText(`men ${aarhus} i hele landet`);
  await page.getByRole("button", { name: "Vis hele landet" }).click();
  await expect(page.getByRole("button", { name: "Hele landet" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("recent-status")).toHaveText(`${aarhus} kontroller med anmærkninger der matcher.`);
});

test("a query with no match anywhere says so and suggests a town or postcode", async ({ page }) => {
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await page.getByLabel("Filtrer på by, postnummer eller navn").fill("zzqx");
  await expect(page.getByTestId("recent-empty")).toContainText("Prøv byen eller postnummeret");
  await expect(page.getByTestId("recent-unit")).toHaveCount(0);
});
