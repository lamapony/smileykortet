// /seneste renders the first step of the feed into the static HTML. Before, the page shipped with no rows, and 60 rows
// arriving from recent.json pushed the source line about 12,000 px down (Lighthouse mobile CLS 0.173).
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const recent = readData<{ units: { id: string; postcode: string }[] }>("recent.json");
const STEP = 60;
const first = recent.units.slice(0, STEP).map((u) => u.id);
const dk = (n: number) => n.toLocaleString("da-DK");

test("/seneste: the static HTML already lists the first step of the published feed, in feed order", async ({ request }) => {
  const html = await (await request.get("/seneste")).text();
  const ids = [...html.matchAll(/data-testid="recent-unit"[^>]*data-unit-id="([^"]+)"|data-unit-id="([^"]+)"[^>]*data-testid="recent-unit"/g)].map((m) => m[1] ?? m[2]);
  expect(ids).toEqual(first);
  expect(html).toContain(`${dk(recent.units.length)} kontroller med anmærkninger.`);
});

test("/seneste: rows are readable without JavaScript", async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit")).toHaveCount(Math.min(STEP, recent.units.length));
  await ctx.close();
});

test("/seneste: loading the feed moves nothing (no layout shift, source line stays put)", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route(/\/data\/\d{14}\/recent\.json$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit")).toHaveCount(Math.min(STEP, recent.units.length));
  const source = page.getByTestId("source").last();
  const before = (await source.boundingBox())!.y;
  const loaded = page.waitForResponse(/recent\.json$/);
  release();
  await loaded;
  // Let React apply the file, then read every layout shift since navigation (no user input happened, so all count).
  await page.waitForTimeout(500);
  const cls = await page.evaluate(
    () =>
      new Promise<number>((resolve) => {
        let sum = 0;
        new PerformanceObserver((list) => {
          for (const e of list.getEntries() as (PerformanceEntry & { value: number })[]) sum += e.value;
        }).observe({ type: "layout-shift", buffered: true });
        setTimeout(() => resolve(sum), 100);
      }),
  );
  expect(cls).toBeLessThan(0.01);
  expect((await source.boundingBox())!.y).toBe(before);
  expect(await page.getByTestId("recent-unit").evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")))).toEqual(first);
});

test("/seneste: an area filter chosen before the feed arrives waits for it instead of filtering only the first rows", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route(/\/data\/\d{14}\/recent\.json$/, async (route) => {
    await held;
    await route.continue();
  });
  await page.goto("/seneste");
  await page.getByRole("button", { name: "2000-2999" }).click();
  await expect(page.getByRole("status").first()).toHaveText("Henter seneste anmærkninger ...");
  await expect(page.getByTestId("recent-unit")).toHaveCount(0);
  release();
  const n = recent.units.filter((u) => u.postcode.startsWith("2")).length;
  await expect(page.getByRole("status").first()).toContainText(`${dk(n)} kontroller med anmærkninger`);
});
