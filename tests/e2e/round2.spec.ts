import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Pc = { postcode: string; units: number; counts: Record<string, number> };
const pc2200 = readData<Pc[]>("postcodes.json").find((x) => x.postcode === "2200")!;
const dk = (n: number) => n.toLocaleString("da-DK");

// Redesign round 2 (21.11.2026): core flow. The search opens the postcode page; the page leads with the answer in words,
// puts the unit list right after the distribution and adds an industry select.

test("postcode page: the industry select filters the list and its counts add up", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const list = page.locator("#alle");
  const select = list.getByLabel("Branche");
  await expect(select).toBeEnabled();
  const options = await select.locator("option").allTextContents();
  const n = (t: string) => Number(t.match(/\(([\d.]+)\)$/)![1].replace(/\./g, ""));
  expect(options[0]).toBe(`Alle brancher (${dk(pc2200.units)})`);
  expect(options.slice(1).reduce((a, t) => a + n(t), 0)).toBe(pc2200.units);
  const pick = options.slice(1).find((t) => /^Dagligvareforretninger \(/.test(t))!;
  await select.selectOption({ label: pick });
  await expect(list.getByTestId("list-status")).toContainText(`af ${n(pick).toLocaleString("da-DK")} enheder der matcher`);
  for (const row of await list.getByTestId("unit").all()) await expect(row).toContainText("Dagligvareforretninger");
});

test("'Vis 25 flere' says which rows come next", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.locator("#alle").getByLabel("Branche")).toBeEnabled();
  await expect(page.getByRole("button", { name: /^Vis 25 flere/ })).toHaveText(new RegExp(`Vis 25 flere\\s*\\(26–50 af ${dk(pc2200.units).replace(".", "\\.")}\\)`));
});

test("mixed populations explain 'Resultatkode 2 og 3'; wholesale-only ones do not need to", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.getByTestId("code-note")).toContainText("Resultatkode 2 og 3");
  await page.goto("/postnummer/1409");
  await expect(page.getByTestId("code-note")).toHaveCount(0);
});

test("'Søg et andet postnummer' returns to the search with the cursor in the field", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await page.getByRole("link", { name: "Søg et andet postnummer" }).click();
  await expect(page).toHaveURL(/\/#soeg$/);
  await expect(page.getByLabel("Postnummer eller by")).toBeFocused();
});

test("suggestions say how many postcodes match and which one 'Vis' opens", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("Aarhus");
  await expect(page.getByTestId("pc-match")).toContainText("3 postnumre har et bynavn der begynder med");
  await expect(page.getByTestId("pc-match")).toContainText("“Vis” åbner 8000\u00a0Aarhus C.");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(/\/postnummer\/8000$/);
});

// v2 round 1 (variant A, "finder first"): answer in the header, the finder right after it, the evidence column after the
// list on phones and down the right from the top at 1024px.
test("result page order: answer, finder, then evidence on phones; evidence beside from 1024px", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const top = (sel: string) => page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);
  const [answer, units, recent, table] = [await top('[data-testid="answer"]'), await top("#alle"), await top("#seneste"), await top("#tal")];
  expect(answer).toBeLessThan(units);
  expect(units).toBeLessThan(recent);
  expect(recent).toBeLessThan(table);
  // The filter field is inside the first phone viewport (812px), not after the distribution table.
  expect(await top("#alle input")).toBeLessThan(812);
  await page.setViewportSize({ width: 1440, height: 900 });
  // The evidence column starts level with the header; the filter is still in the first viewport.
  expect(Math.abs((await top("#seneste")) - (await top("main header")))).toBeLessThan(8);
  expect(await top("#alle input")).toBeLessThan(900);
});

test("postcode distribution table: every count in the evidence column, open at every width", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const count1 = page.locator('[data-testid="dist-table"] [data-figure="count-1"]');
  await expect(count1).toHaveText(dk(pc2200.counts["1"]));
  await expect(count1).toBeVisible();
  await expect(page.getByTestId("dist-summary")).toBeVisible();
  await expect(page.getByTestId("country-line")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 900 });
  await expect(count1).toBeVisible();
});
