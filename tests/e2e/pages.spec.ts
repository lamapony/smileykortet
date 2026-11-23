import { expect, test } from "@playwright/test";
import { committedUnits, readData } from "./helpers";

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

test("canteen page: national distribution, areas and search within canteens", async ({ page }) => {
  await page.goto("/kantiner");
  await expect(page.locator('[data-figure="canteens"]')).toHaveText(manifest.rows.canteens.toLocaleString("da-DK"));
  await expect(page.getByTestId("area").first()).toContainText("Postnr.");
  const input = page.getByLabel("Søg på navn, firma eller adresse");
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

test("postcode page: the remarks section says how many units got a result in the 30 days, also when none had a remark", async ({ page }) => {
  // Expected counts written out from data/units, independently of src/lib/smiley-core.mjs.
  const m = readData<{ fetchDate: string; rows: { recent: number } }>("manifest.json");
  const from = new Date(`${m.fetchDate}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 30);
  const fromIso = from.toISOString().slice(0, 10);
  const byPc = new Map<string, { checked: number; remarks: number }>();
  for (const u of committedUnits()) {
    const s = byPc.get(u.postcode) ?? { checked: 0, remarks: 0 };
    byPc.set(u.postcode, s);
    if (u.r1 == null || !u.d1 || u.d1 <= fromIso || u.d1 > m.fetchDate) continue;
    s.checked++;
    if (u.r1 !== 1) s.remarks++;
  }
  const entries = [...byPc.entries()].sort(([a], [b]) => a.localeCompare(b));
  const withRemarks = entries.find(([, s]) => s.remarks > 0)!;
  const cleanChecks = entries.find(([, s]) => s.remarks === 0 && s.checked > 1)!;
  const noChecks = entries.find(([, s]) => s.checked === 0)!;
  const dk = (n: number) => n.toLocaleString("da-DK");

  await page.goto(`/postnummer/${withRemarks[0]}`);
  const sec = page.locator("section", { has: page.locator("#seneste") });
  await expect(sec.locator('[data-figure="recent"]')).toHaveText(dk(withRemarks[1].remarks));
  await expect(sec.locator('[data-figure="checked"]')).toHaveText(dk(withRemarks[1].checked));
  await expect(sec.getByTestId("unit")).toHaveCount(withRemarks[1].remarks);
  await expect(sec.getByTestId("no-recent")).toHaveCount(0);

  await page.goto(`/postnummer/${cleanChecks[0]}`);
  await expect(page.getByTestId("no-recent")).toContainText(`${dk(cleanChecks[1].checked)} enheder fik et resultat i perioden, alle “Ingen anmærkninger”`);
  await expect(page.locator('[data-figure="checked"]')).toHaveText(dk(cleanChecks[1].checked));

  await page.goto(`/postnummer/${noChecks[0]}`);
  await expect(page.getByTestId("no-recent")).toContainText(`Ingen enheder i ${noChecks[0]} har fået et offentliggjort kontrolresultat de seneste 30 dage`);
  await expect(page.locator('[data-figure="checked"]')).toHaveCount(0);
  const national = page.getByTestId("recent-national");
  await expect(national).toHaveText(`Seneste anmærkninger i hele landet (${dk(m.rows.recent)})`);
  await national.click();
  await expect(page).toHaveURL(/\/seneste\/?$/);
  await expect(page.locator('[data-figure="recent"]')).toHaveText(dk(m.rows.recent));
});
