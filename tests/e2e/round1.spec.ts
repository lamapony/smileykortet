import { expect, test } from "@playwright/test";
import { readData, listLoaded } from "./helpers";

// Redesign round 1 (21.11.2026): empty states, no-JS paths, SEO basics and freshness cues found in the audit.
const manifest = readData<{ fetchDate: string }>("manifest.json");

test("a town that matches nothing says so instead of doing nothing", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Postnummer eller by");
  await input.fill("Qwxyz");
  await expect(page.getByTestId("pc-nomatch")).toContainText("Ingen postnumre eller byer begynder med");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await input.fill("Odense");
  await expect(page.getByTestId("pc-nomatch")).toHaveCount(0);
});

test("quick picks are links to the postcode page", async ({ page }) => {
  await page.goto("/");
  const pick = page.getByRole("link", { name: /^2200 København N$/ });
  await expect(pick).toHaveAttribute("href", "/postnummer/2200");
  await pick.click();
  await expect(page).toHaveURL(/\/postnummer\/2200$/);
  await expect(page.getByRole("heading", { level: 1, name: "2200 København N" })).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("quick picks still reach the postcode page with its static rows", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("link", { name: /^2200 København N$/ }).click();
    await expect(page).toHaveURL(/\/postnummer\/2200$/);
    await expect(page.getByTestId("unit").first()).toBeVisible();
  });
});

test("404 has its own title, no canonical and noindex", async ({ page }) => {
  const res = await page.goto("/findes-ikke");
  expect(res?.status()).toBe(404);
  await expect(page).toHaveTitle(/^Siden findes ikke/);
  await expect(page.locator('link[rel="canonical"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]').first()).toHaveAttribute("content", /noindex/);
});

test("Twitter card title and description follow the page, not the home page", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.locator('meta[name="twitter:title"]')).toHaveAttribute("content", "Smiley og fødevarekontrol i 2200 København N");
  await expect(page.locator('meta[name="twitter:description"]')).toHaveAttribute("content", /2200 København N/);
});

test("sitemap entries carry the data fetch date as lastmod", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml).toContain(`<lastmod>${manifest.fetchDate}`);
});

test("freshness: the full source line shows the data age; the footer carries the fetch time on every page", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByTestId("data-age").first()).toHaveText(/\((i dag|i går|for \d+ dage siden)\)/);
  await page.goto("/findes-ikke");
  await expect(page.getByTestId("footer-stamp")).toContainText("Data hentet fra Fødevarestyrelsen");
});

test("header marks the current section; a chain page belongs to Kæder", async ({ page }) => {
  await page.goto("/kaede/35954716");
  const nav = page.getByRole("navigation", { name: "Hovedmenu" });
  await expect(nav.getByRole("link", { name: "Kæder" })).toHaveAttribute("aria-current", "page");
  await expect(nav.locator('[aria-current="page"]')).toHaveCount(1);
});

test("latest remarks: area select shows counts and the empty and status lines agree", async ({ page }) => {
  await page.goto("/seneste");
  await listLoaded(page);
  const select = page.getByLabel("Postnummerområde", { exact: true });
  await expect(select.locator("option").first()).toHaveText(/^Hele landet \(\d/);
  await select.selectOption("8");
  const n = Number((await select.locator("option:checked").textContent())!.match(/\(([\d.]+)\)/)![1].replace(/\./g, ""));
  await expect(page.getByTestId("feed-status")).toContainText(`af ${n.toLocaleString("da-DK")} enheder`);
});

test("chain rows: the bar has the same base as the share (units with a result), no-result units only in the text", async ({ page }) => {
  await page.goto("/kaeder");
  const row = page.locator('[data-cvr="35954716"]'); // 65 units without a result
  await expect(row).toContainText("Uden resultat: 65");
  await expect(row.locator(".bar-none")).toHaveCount(0);
  await expect(row.locator(".bar-r1")).toHaveCount(1);
});

// Round 2: the postcode page and the national block state the answer in words; same base and counts as the table.
test("distribution summary sentence matches the data (postcode page and home)", async ({ page }) => {
  type Pc = { postcode: string; rated: number; counts: Record<string, number> };
  const p = readData<Pc[]>("postcodes.json").find((x) => x.postcode === "2200")!;
  const fmt = (n: number) => n.toLocaleString("da-DK");
  const pctOf = (a: number, b: number) => `${((a / b) * 100).toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`;
  await page.goto("/postnummer/2200");
  const s = page.getByTestId("dist-summary");
  await expect(s.locator('[data-figure="sum-rated"]')).toHaveText(fmt(p.rated));
  await expect(s.locator('[data-figure="sum-share1"]')).toHaveText(pctOf(p.counts["1"], p.rated));
  await expect(s.locator('[data-figure="sum-remarks"]')).toHaveText(fmt(p.counts["2"] + p.counts["3"] + p.counts["4"]));
  await expect(s.locator('[data-figure="sum-none"]')).toHaveText(fmt((p as Pc & { none: number }).none));
  await expect(page.locator('figure [data-figure="count-1"]')).toHaveText(fmt(p.counts["1"]));
  // The national block on home is always there now (no inline postcode list replaces it).
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Hele landet" })).toBeVisible();
  await expect(page.getByTestId("dist-summary")).toContainText("havde ingen anmærkninger ved seneste kontrol");
});
