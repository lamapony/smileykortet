// Regression tests for the second-opinion review of PR #1 (postcode totals, retail wording, snapshot URLs, chain sort).
import { expect, test } from "@playwright/test";
import { committedUnits, expectedResultText, readData, RESULT_TEXT } from "./helpers";

type Pc = { postcode: string; units: number; rated: number };
const postcodes = readData<Pc[]>("postcodes.json");
const manifest = readData<{ fetchedAt: string }>("manifest.json");
const dk = (n: number) => n.toLocaleString("da-DK");

test("postcode page: the distribution total equals the header count and the bar widths are valid", async ({ page }) => {
  for (const pc of ["2200", "1051"]) {
    const p = postcodes.find((x) => x.postcode === pc)!;
    await page.goto(`/postnummer/${pc}`);
    await expect(page.locator('header [data-figure="units"]')).toHaveText(dk(p.units));
    await expect(page.locator('[data-figure="total"]')).toHaveText(dk(p.units));
    await expect(page.locator('[data-figure="rated"]')).toHaveText(dk(p.rated));
    const widths = await page.locator('figure [class^="bar-"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.width));
    expect(widths.length).toBeGreaterThan(0);
    for (const w of widths) expect(w).toMatch(/^\d+(\.\d+)?%$/);
    expect(widths.reduce((a, w) => a + parseFloat(w), 0)).toBeCloseTo(100, 3);
  }
});

test("retail codes 2 and 3 show the published number; wholesale shows the numbered wording", async ({ page }) => {
  const all = committedUnits();
  const pick = (type: string, r: number) => all.find((u) => u.type === type && u.r1 === r && u.postcode === "2200") ?? all.find((u) => u.type === type && u.r1 === r)!;
  const cases = [pick("Detail", 2), pick("Detail", 1), pick("Engros", 2)];
  expect(expectedResultText(2, "Detail")).toBe("Resultatkode 2");
  for (const u of cases) {
    await page.goto(`/postnummer/${u.postcode}`);
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.locator(`[data-unit-id="${u.id}"]`).last();
    await expect(row.locator('[data-figure="result"]'), `${u.type} ${u.id}`).toHaveText(u.type === "Engros" || u.r1 === 1 ? RESULT_TEXT[u.r1!] : `Resultatkode ${u.r1}`);
    await expect(row.getByTestId("wording-note")).toHaveCount(u.type === "Detail" && u.r1 === 2 ? 1 : 0);
    await expect(row.getByTestId("report-link")).toHaveAttribute("href", u.url);
  }
});

test("every client data request carries the snapshot id of this build", async ({ page }) => {
  const v = manifest.fetchedAt.replace(/\D/g, "").slice(0, 14);
  const urls: string[] = [];
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/data/")) urls.push(r.url());
  });
  await page.goto("/#postnummer=2200");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  expect(urls.length).toBeGreaterThanOrEqual(3);
  for (const u of urls) expect(new URL(u).searchParams.get("v"), u).toBe(v);
});

test("chain sort by name: first click A-Z as announced, second click Z-A", async ({ page }) => {
  await page.goto("/kaeder");
  const button = page.getByRole("button", { name: /^Navn/ });
  const labels = () => page.locator("[data-cvr] > a").allTextContents();
  const isSorted = (xs: string[], dir: 1 | -1) => xs.every((x, i) => i === 0 || dir * xs[i - 1].localeCompare(x, "da") <= 0);

  await button.click();
  await expect(button).toContainText("stigende");
  const asc = await labels();
  expect(isSorted(asc, 1)).toBe(true);

  await button.click();
  await expect(button).toContainText("faldende");
  const desc = await labels();
  expect(isSorted(desc, -1)).toBe(true);
  expect(desc[0]).toBe(asc.at(-1));
});
