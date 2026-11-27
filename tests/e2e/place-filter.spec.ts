import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

// Chain and canteen lists span many postcodes and show the postcode on every row, but the filter only searched name and
// address: "2200" found 0 of the 14 Netto/føtex/Bilka units in 2200, and "Aarhus" found 2 of their 44 in Aarhus.
// The filter folds å to aa, so "aarhus" also matches Århus in a name or address; the expected counts below do too.

type Raw = { postcode: string; name: string; address: string; city: string; cvr: string | null; canteen: number };
function raw(): Raw[] {
  const out: Raw[] = [];
  const dir = path.resolve(__dirname, "../../data/units");
  for (const f of readdirSync(dir).filter((x) => x.endsWith(".json"))) {
    const s = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    for (const r of s.rows) out.push(Object.fromEntries(s.fields.map((k, i) => [k, r[i]])) as unknown as Raw);
  }
  return out;
}
const units = raw();
const CVR = "35954716";
const chain = units.filter((u) => u.cvr === CVR);

test.use({ viewport: { width: 375, height: 812 } });

test("chain list: a postcode finds the chain's units there, under that postcode's header", async ({ page }) => {
  const want = chain.filter((u) => u.postcode === "2200").length;
  expect(want).toBeGreaterThan(0);
  await page.goto(`/kaede/${CVR}`);
  const field = page.getByLabel("Filtrer på navn eller adresse, postnummer eller by");
  await expect(field).toBeEnabled();
  await field.fill("2200");
  await expect(page.getByTestId("list-status")).toContainText(`af ${want} enheder der matcher`);
  const list = page.getByTestId("unit-list");
  await expect(list.locator(".grp")).toHaveCount(1);
  await expect(list.locator(".grp")).toContainText("2200");
  await expect(list.getByTestId("unit")).toHaveCount(Math.min(want, 25));
});

test("chain list: a town finds every unit there, also typed without Danish letters", async ({ page }) => {
  const inAarhus = chain.filter((u) => /aarhus|århus/i.test(`${u.name} ${u.address} ${u.city}`)).length;
  expect(chain.filter((u) => u.city.startsWith("Aarhus")).length).toBeGreaterThan(2);
  await page.goto(`/kaede/${CVR}`);
  const field = page.getByLabel("Filtrer på navn eller adresse, postnummer eller by");
  await expect(field).toBeEnabled();
  await field.fill("Aarhus");
  await expect(page.getByTestId("list-status")).toContainText(`af ${inAarhus} enheder der matcher`);

  const koege = chain.filter((u) => /k(ø|oe|o)ge/i.test(`${u.name} ${u.address} ${u.city}`)).length;
  expect(koege).toBeGreaterThan(0);
  await field.fill("koge");
  await expect(page.getByTestId("list-status")).toContainText(`af ${koege} enheder der matcher`);

  await field.fill("zzqqxx");
  await expect(page.getByTestId("empty")).toContainText("et postnummer eller en by");
});

test("canteen list: a postcode finds the canteens there", async ({ page }) => {
  const want = units.filter((u) => u.canteen && u.postcode === "2300").length;
  expect(want).toBeGreaterThan(0);
  await page.goto("/kantiner");
  const field = page.getByLabel("Søg på navn, firma eller adresse, postnummer eller by");
  await expect(field).toBeEnabled();
  await field.fill("2300");
  await expect(page.getByTestId("list-status")).toContainText(`af ${want} enheder der matcher`);
});

test("postcode page: the town is not matched, so a town word still finds the units named after it", async ({ page }) => {
  const named = units.filter((u) => u.postcode === "8000" && /aarhus|århus/i.test(`${u.name} ${u.address}`)).length;
  const all = units.filter((u) => u.postcode === "8000").length;
  expect(named).toBeGreaterThan(0);
  expect(named).toBeLessThan(all);
  await page.goto("/postnummer/8000");
  const field = page.getByLabel("Filtrer på navn eller adresse", { exact: true });
  await expect(field).toBeEnabled();
  await field.fill("aarhus");
  await expect(page.getByTestId("list-status")).toContainText(`af ${named} enheder der matcher`);
  await field.fill("zzqqxx");
  await expect(page.getByTestId("empty")).toContainText("fx “pizza” eller “nørrebrogade”");
});
