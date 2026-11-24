// Links must not prefetch other pages: before, every page view fetched the 4-8 linked pages (about 50-100 KB
// gzipped) and scrolling /kaeder to the end fetched all 297 chain pages (about 3.6 MB). A tap must still navigate.
import { expect, test, type Page } from "@playwright/test";

function watchPrefetch(page: Page) {
  const hits: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("_rsc=")) hits.push(r.url());
  });
  return hits;
}

test("no page prefetches the pages its links point to", async ({ page }) => {
  const hits = watchPrefetch(page);
  for (const path of ["/", "/postnummer/2200", "/kaede/35954716", "/kantiner", "/seneste", "/metode"]) {
    await page.goto(path, { waitUntil: "networkidle" });
    await page.waitForTimeout(300);
  }
  expect(hits).toEqual([]);
});

test("scrolling all chains fetches no chain page, and a tap still opens one", async ({ page }) => {
  const hits = watchPrefetch(page);
  await page.goto("/kaeder", { waitUntil: "networkidle" });
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  for (let y = 0; y < height; y += 800) await page.evaluate((top) => window.scrollTo(0, top), y);
  await page.waitForLoadState("networkidle");
  await page.waitForTimeout(300);
  expect(await page.locator('[data-testid="chain-list"] a').count()).toBe(297);
  expect(hits).toEqual([]);

  const last = page.locator('[data-testid="chain-list"] li').last();
  const cvr = await last.getAttribute("data-cvr");
  await last.locator("a").click();
  await expect(page).toHaveURL(new RegExp(`/kaede/${cvr}$`));
  await expect(page.locator("h1")).toBeVisible();
  expect(hits).toHaveLength(1); // the one page that was tapped, loaded on demand
});
