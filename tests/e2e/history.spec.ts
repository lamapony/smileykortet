// Earlier results ("Tidligere (n)"): for pseudo-random units, the opened history must equal inspections 2-4 in the
// committed record (data/units), and opening it must never move the toggle (CLAUDE.md taste rule).
import { expect, test } from "@playwright/test";
import { committedUnits, expectedResultText, isoToDk, type RawUnit } from "./helpers";

const all = committedUnits();
const withHistory = all.filter((u) => u.earlier.length > 0);
let seed = 20261123;
const rnd = () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
const picks: RawUnit[] = Array.from({ length: 15 }, () => withHistory[Math.floor(rnd() * withHistory.length)]);
// Always include an earlier inspection that has a date but no result (9 such rows in the 18.11.2026 snapshot).
const dateOnly = withHistory.find((u) => u.earlier.some((i) => i.r == null && i.d != null));
if (dateOnly) picks.push(dateOnly);

const expectedLine = (i: { r: number | null; d: string | null }, type: string) =>
  `${i.d ? isoToDk(i.d) : "Ingen dato"}: ${expectedResultText(i.r, type)}`;

// 375: phone layout; 1024: result block beside the name (>= 640px), where the actions line sits under both.
for (const width of [375, 1024]) test(`earlier results equal the committed record, and opening them never moves the toggle (${width}px)`, async ({ page }) => {
  test.setTimeout(240_000);
  await page.setViewportSize({ width, height: 812 });
  let checked = 0;
  for (const u of picks) {
    const label = `${u.id} ${u.name} (${u.postcode})`;
    await page.goto(`/postnummer/${u.postcode}`);
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.getByTestId("unit-list").locator(`[data-unit-id="${u.id}"]`);
    await expect(row, label).toBeVisible();

    const summary = row.locator(".more > summary");
    await expect(summary, label).toHaveText(`Tidligere kontroller (${u.earlier.length})`);
    const list = row.getByRole("list", { name: "Tidligere kontroller" });
    await expect(list, label).toBeHidden();

    // Position of the toggle inside its row (the click may scroll the page, so viewport coordinates would differ).
    await summary.scrollIntoViewIfNeeded();
    const place = () =>
      summary.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const row = el.closest("li.row")!.getBoundingClientRect();
        return { x: r.x - row.x, y: r.y - row.y, w: r.width, h: r.height };
      });
    const before = await place();
    await summary.click();
    await expect(list, label).toBeVisible();
    expect(await place(), label).toEqual(before);

    const items = list.getByRole("listitem");
    await expect(items, label).toHaveText(u.earlier.map((i) => expectedLine(i, u.type)));

    // Keyboard: Enter on the focused toggle closes it again.
    await summary.focus();
    await page.keyboard.press("Enter");
    await expect(list, label).toBeHidden();
    checked++;
  }
  console.log(`History audit at ${width}px: ${checked} units matched data/units (inspections 2-4), toggle never moved.`);
  expect(checked).toBe(picks.length);
});
