import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

// Redesign round 1 (21.11.2026): empty states, no-JS paths, SEO basics and freshness cues found in the audit.
const manifest = readData<{ fetchDate: string }>("manifest.json");

test("a town that matches nothing says so instead of doing nothing", async ({ page }) => {
  await page.goto("/");
  const input = page.getByLabel("Postnummer eller by");
  await input.fill("Qwxyz");
  await expect(page.getByTestId("pc-nomatch")).toContainText("Ingen postnumre eller byer begynder med");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByTestId("pc-result")).toHaveCount(0);
  await input.fill("Odense");
  await expect(page.getByTestId("pc-nomatch")).toHaveCount(0);
});

test("quick picks are links to the postcode page and open the list inline with JS", async ({ page }) => {
  await page.goto("/");
  const pick = page.getByRole("link", { name: /^2200 København N$/ });
  await expect(pick).toHaveAttribute("href", "/postnummer/2200");
  await pick.click();
  await expect(page).toHaveURL(/\/#postnummer=2200$/);
  await expect(page.getByTestId("pc-result").getByRole("heading", { name: "2200 København N" })).toBeVisible();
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
  const select = page.getByLabel("Postnummerområde");
  await expect(select.locator("option").first()).toHaveText(/^Hele landet \(\d/);
  await select.selectOption("8");
  const n = Number((await select.locator("option:checked").textContent())!.match(/\(([\d.]+)\)/)![1].replace(/\./g, ""));
  await expect(page.getByTestId("feed-status")).toContainText(`af ${n.toLocaleString("da-DK")} enheder`);
});
