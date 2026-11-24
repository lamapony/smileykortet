// Data honesty audit: for 30 pseudo-random units, the rendered result text, inspection date and report link must equal
// the committed record in data/units (not the built client files), an old date must carry its age as of the fetch date,
// and the source line must show "Data hentet".
import { expect, test } from "@playwright/test";
import { committedUnits, expectedAgeNote, expectedResultText, isoToDk, readData } from "./helpers";

const all = committedUnits();
const { fetchDate } = readData<{ fetchDate: string }>("manifest.json");
let seed = 20261118;
const rnd = () => (seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32;
const picks = Array.from({ length: 30 }, () => all[Math.floor(rnd() * all.length)]);

test("30 random units: rendered result, date and report link equal the committed record", async ({ page }) => {
  test.setTimeout(240_000);
  let checked = 0;
  let aged = 0;
  for (const u of picks) {
    const label = `${u.id} ${u.name} (${u.postcode})`;
    await page.goto(`/postnummer/${u.postcode}`);
    await expect(page.getByTestId("source").first(), label).toContainText("Data hentet");
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.locator(`[data-unit-id="${u.id}"]`).last();
    await expect(row, label).toBeVisible();
    const result = row.locator('[data-figure="result"]');
    await expect(result, label).toHaveText(expectedResultText(u.r1, u.type));
    const date = row.locator('[data-figure="date"]');
    if (u.d1) await expect(date, label).toHaveText(isoToDk(u.d1));
    else await expect(date, label).toHaveCount(0);
    const age = expectedAgeNote(u.d1, fetchDate);
    if (age) {
      await expect(row.locator('[data-figure="age"]'), label).toHaveText(age);
      aged++;
    } else await expect(row.locator('[data-figure="age"]'), label).toHaveCount(0);
    await expect(row.getByTestId("report-link"), label).toHaveAttribute("href", u.url);
    checked++;
  }
  console.log(`Audit: ${checked} units matched data/units (result, date, age note on ${aged}, report URL), 0 mismatches.`);
  expect(checked).toBe(30);
});
