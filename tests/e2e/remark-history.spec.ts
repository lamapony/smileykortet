import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { expectedResultText, isoToDk, readData } from "./helpers";

// The 30-day remarks on a postcode page used to hide every unit's earlier results, so a reader could not tell a first
// remark from a repeat. Each row now carries the same "Tidligere (n)" toggle as the full list, checked against data/units.

type Shard = { fields: string[]; rows: (string | number | null)[][] };
type Earlier = { r: number | null; d: string | null };
const industries = readData<Record<string, { type: string }>>("industries.json");

function committed(postcode: string) {
  const shard = readData<Shard>(`units/${postcode}.json`);
  const at = (k: string) => shard.fields.indexOf(k);
  const out = new Map<string, { earlier: Earlier[]; type: string }>();
  for (const row of shard.rows) {
    const earlier = [2, 3, 4]
      .map((n) => ({ r: row[at(`r${n}`)] as number | null, d: row[at(`d${n}`)] as string | null }))
      .filter((e) => e.r != null || e.d != null);
    out.set(String(row[at("id")]), { earlier, type: industries[String(row[at("industryCode")])]?.type ?? "" });
  }
  return out;
}

const recent = readData<{ units: { id: string; postcode: string }[] }>("recent.json").units;
const shardFiles = new Set(readdirSync(path.resolve(__dirname, "../../data/units")));
// The postcode with the most 30-day remarks, so the test covers many rows (8000 in the 18.11.2026 snapshot).
const counts = new Map<string, number>();
for (const u of recent) counts.set(u.postcode, (counts.get(u.postcode) ?? 0) + 1);
const busiest = [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0];

test("postcode page: every 30-day remark row shows its earlier results as published", async ({ page }) => {
  expect(shardFiles.has(`${busiest}.json`)).toBe(true);
  const records = committed(busiest);
  await page.goto(`/postnummer/${busiest}`);
  const rows = page.locator("section[aria-labelledby=seneste] [data-testid=unit]");
  await expect(rows).toHaveCount(counts.get(busiest)!);

  let withToggle = 0;
  for (const row of await rows.all()) {
    const rec = records.get((await row.getAttribute("data-unit-id"))!)!;
    const toggle = row.locator("details.more > summary");
    if (rec.earlier.length === 0) {
      await expect(toggle).toHaveCount(0);
      continue;
    }
    withToggle++;
    await expect(toggle).toHaveText(`Tidligere kontroller (${rec.earlier.length})`);
    // Position inside the row (the page may scroll on click): opening the list must never move the toggle.
    const offset = () => toggle.evaluate((el) => {
      const t = el.getBoundingClientRect(), r = el.closest("li.row")!.getBoundingClientRect();
      return [t.left - r.left, t.top - r.top];
    });
    const before = await offset();
    await toggle.click();
    const items = row.getByRole("list", { name: "Tidligere kontroller" }).locator("li");
    await expect(items).toHaveText(rec.earlier.map((e) => `${e.d ? isoToDk(e.d) : "Ingen dato"}: ${expectedResultText(e.r, rec.type)}`));
    expect(await offset()).toEqual(before);
  }
  expect(withToggle).toBeGreaterThan(0);
});

test("latest remarks feed: every row shows its earlier results as published, and opening them never moves the toggle", async ({ page }) => {
  // /seneste rows used to show only the latest result (454 of 502 rows hid their earlier inspections in the 18.11.2026 snapshot).
  const all = new Map<string, { earlier: Earlier[]; type: string }>();
  for (const f of shardFiles) if (/^\d{4}\.json$/.test(f)) for (const [id, rec] of committed(f.slice(0, 4))) all.set(id, rec);
  await page.goto("/seneste");
  const rows = page.getByTestId("recent-unit");
  await expect(rows.first()).toBeVisible();
  const first = (await rows.all()).slice(0, 60);
  expect(first.length).toBe(Math.min(60, recent.length));

  let withToggle = 0;
  for (const row of first) {
    const rec = all.get((await row.getAttribute("data-unit-id"))!)!;
    const toggle = row.locator("details.more > summary");
    await expect(row.getByTestId("report-link")).toHaveCount(1);
    if (rec.earlier.length === 0) {
      await expect(toggle).toHaveCount(0);
      continue;
    }
    withToggle++;
    await expect(toggle).toHaveText(`Tidligere kontroller (${rec.earlier.length})`);
    const offset = () => toggle.evaluate((el) => {
      const t = el.getBoundingClientRect(), r = el.closest("li.row")!.getBoundingClientRect();
      return [t.left - r.left, t.top - r.top];
    });
    const before = await offset();
    await toggle.click();
    const items = row.getByRole("list", { name: "Tidligere kontroller" }).locator("li");
    await expect(items).toHaveText(rec.earlier.map((e) => `${e.d ? isoToDk(e.d) : "Ingen dato"}: ${expectedResultText(e.r, rec.type)}`));
    expect(await offset()).toEqual(before);
  }
  expect(withToggle).toBeGreaterThan(0);
});

test("latest remarks feed: a cached recent.json from before the earlier field still renders, without Tidligere", async ({ page }) => {
  // /data/* is cached for an hour under the same snapshot path, so the new page can meet the old row shape.
  await page.route(/\/data\/\d{14}\/recent\.json$/, async (route) => {
    const res = await route.fetch();
    const body = (await res.json()) as { rows: unknown[][] };
    body.rows = body.rows.map((r) => r.slice(0, 9));
    await route.fulfill({ response: res, json: body });
  });
  await page.goto("/seneste");
  const rows = page.getByTestId("recent-unit");
  await expect(rows.first()).toBeVisible();
  await expect(rows.first().getByTestId("report-link")).toBeVisible();
  await expect(page.locator("[data-testid=recent-unit] details.more")).toHaveCount(0);
  await expect(page.getByTestId("load-error")).toHaveCount(0);
});
