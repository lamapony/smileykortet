import { expect, test } from "@playwright/test";
import { readdirSync } from "node:fs";
import path from "node:path";
import { readData } from "./helpers";

type Chain = { cvr: string; units: number; rated: number; share1: number | null; postcodes: number };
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

test("canteen page: the first screen links to the finder, which sits 2+ screens down on a phone", async ({ page }) => {
  await page.goto("/kantiner");
  const jump = page.getByTestId("jump-find");
  await expect(jump).toHaveText(`Find en kantine blandt de ${manifest.rows.canteens.toLocaleString("da-DK")}`);
  await expect(jump).toBeInViewport();
  // By position, not label: #19 rewords the field label.
  const input = page.locator("#find input[type=search]");
  await expect(input).not.toBeInViewport();
  await jump.click();
  await expect(page).toHaveURL(/#find$/);
  await expect(page.getByRole("heading", { name: "Find en kantine", level: 2 })).toBeInViewport();
  await expect(input).toBeInViewport();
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

/** Units under one CVR whose latest result (r1) is 2, 3 or 4 and dated within 30 days up to the fetch date, from data/units. */
function recentOfChain(cvr: string): string[] {
  const fetchDate = readData<{ fetchDate: string }>("manifest.json").fetchDate;
  const from = new Date(`${fetchDate}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 30);
  const fromIso = from.toISOString().slice(0, 10);
  const ids: string[] = [];
  for (const f of readdirSync(path.resolve(__dirname, "../../data/units")).filter((x) => /^\d{4}\.json$/.test(x))) {
    const shard = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    const at = (k: string) => shard.fields.indexOf(k);
    for (const r of shard.rows) {
      const r1 = r[at("r1")] as number | null;
      const d1 = r[at("d1")] as string | null;
      if (String(r[at("cvr")]) === cvr && r1 != null && r1 > 1 && d1 && d1 > fromIso && d1 <= fetchDate) ids.push(String(r[at("id")]));
    }
  }
  return ids.sort();
}

test("chain page: remarks of the last 30 days match the published data, and say so when there are none", async ({ page }) => {
  const withRecent = "35954716";
  const expected = recentOfChain(withRecent);
  expect(expected.length).toBeGreaterThan(0);
  await page.goto(`/kaede/${withRecent}`);
  const section = page.getByTestId("chain-recent");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Anmærkninger de seneste 30 dage");
  await expect(section.locator('[data-figure="recent"]')).toHaveText(expected.length.toLocaleString("da-DK"));
  const ids = await section.getByTestId("unit").evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect([...ids].sort()).toEqual(expected);
  for (const code of await section.locator('[data-figure="result"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-code"))))
    expect(["2", "3", "4"]).toContain(code);
  const dates = await section.locator('[data-figure="date"]').allTextContents();
  const iso = dates.map((d) => d.split(".").reverse().join("-"));
  expect(iso).toEqual([...iso].sort().reverse());
  await expect(section.getByTestId("unit").first().locator(".meta").first()).toContainText(/, \d{4} /);
  await expect(section.getByTestId("source")).toContainText(`CVR ${withRecent}`);

  const quiet = chains.find((c) => recentOfChain(c.cvr).length === 0)!;
  await page.goto(`/kaede/${quiet.cvr}`);
  await expect(page.getByTestId("chain-recent").getByTestId("no-recent")).toContainText(`Ingen af de ${quiet.units.toLocaleString("da-DK")} enheder under CVR ${quiet.cvr}`);
  await expect(page.getByTestId("chain-recent").getByTestId("unit")).toHaveCount(0);
});

test("chain in one postcode: names and links that postcode instead of \"i 1 postnumre\", list without postcode headers", async ({ page }) => {
  const single = chains.filter((c) => c.postcodes === 1);
  expect(single.length).toBeGreaterThan(0);
  const c = single[0];
  // The one postcode, straight from the committed shards (the CVR's units all sit in one data/units file).
  const shard = readdirSync(path.join(__dirname, "../../data/units")).filter((f) => /^\d{4}\.json$/.test(f)).find((f) => {
    const d = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    return d.rows.some((r) => r[d.fields.indexOf("cvr")] === c.cvr);
  })!;
  const expected = shard.slice(0, 4);
  await page.goto(`/kaede/${c.cvr}`);
  const lead = page.locator("header p.text-lead");
  await expect(lead).not.toContainText("postnumre");
  const link = lead.getByTestId("postcode-link");
  await expect(link).toHaveText(/^\d{4} \S/);
  const pc = (await link.textContent())!.slice(0, 4);
  expect(pc).toBe(expected);
  await expect(link).toHaveAttribute("href", `/postnummer/${pc}`);
  await expect(lead).toContainText(`${c.units.toLocaleString("da-DK")} enheder, alle i ${pc} `);
  await expect(page.getByRole("heading", { level: 2, name: `Alle enheder i ${pc}` })).toBeVisible();
  const list = page.getByTestId("unit-list");
  await expect(list.getByTestId("unit").first()).toBeVisible();
  await expect(list.locator("li.grp")).toHaveCount(0);
  await expect(page.getByTestId("list-status")).toContainText("sorteret efter navn");

  await page.goto("/kaeder");
  await expect(page.locator(`[data-cvr="${c.cvr}"] .meta`)).toHaveText(`CVR ${c.cvr}: ${c.units.toLocaleString("da-DK")} enheder i 1 postnummer.`);
  await expect(page.locator(".crow .meta", { hasText: /enheder i 1 postnumre/ })).toHaveCount(0);
});

test("chain in several postcodes keeps the count and the postcode groups", async ({ page }) => {
  const c = chains.find((x) => x.postcodes > 1)!;
  await page.goto(`/kaede/${c.cvr}`);
  await expect(page.locator('header [data-figure="postcodes"]')).toHaveText(c.postcodes.toLocaleString("da-DK"));
  await expect(page.getByTestId("unit-list").locator("li.grp").first()).toBeVisible();
});
