// A stuck weekly refresh (run 45118104058 on 23.11.2026 could not open its PR) leaves old results on a static site. Once
// the data are more than STALE_AFTER_DAYS old, the full source line says how many days ago they were fetched.
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const { fetchDate } = readData<{ fetchDate: string }>("manifest.json");
/** Noon in Copenhagen, `days` calendar days after the fetch date. */
const after = (days: number) => {
  const d = new Date(`${fetchDate}T11:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
};

test("the source line stays quiet while the data are within a weekly refresh", async ({ page }) => {
  for (const days of [0, 8]) {
    await page.clock.setFixedTime(after(days));
    await page.goto("/postnummer/2200");
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("source").first()).toContainText("Data hentet");
    await expect(page.getByTestId("data-age"), `${days} days`).toHaveCount(0);
  }
});

test("older data: the full source line on each page says how many days ago they were fetched", async ({ page }) => {
  await page.clock.setFixedTime(after(9));
  for (const path of ["/", "/postnummer/2200", "/kaeder", "/seneste", "/metode"]) {
    await page.goto(path);
    const age = page.getByTestId("data-age");
    await expect(age.first(), path).toHaveText("Data hentet for 9 dage siden.");
    // It sits in the source line, before the note that results may have changed.
    await expect(page.getByTestId("source").filter({ has: age }).first(), path).toContainText(
      "Data hentet for 9 dage siden. Resultater kan være ændret siden",
    );
  }
  await page.clock.setFixedTime(after(40));
  await page.goto("/");
  await expect(page.getByTestId("data-age")).toHaveText("Data hentet for 40 dage siden.");
});
