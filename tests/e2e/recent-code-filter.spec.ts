import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type RecentUnit = { id: string; postcode: string; result: 2 | 3 | 4; date: string };
const recent = readData<{ units: RecentUnit[] }>("recent.json").units;
const dk = (n: number) => n.toLocaleString("da-DK");

test("/seneste: filter by result code shows exact counts and every matching row without paging", async ({ page }) => {
  const byCode = (code: 2 | 3 | 4, area = "") =>
    recent.filter((u) => u.result === code && (!area || u.postcode.startsWith(area)));
  const n2 = byCode(2).length;
  const n3 = byCode(3).length;
  const n4 = byCode(4).length;

  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();

  // Filter buttons show exact nationwide counts and meet the 44px tap target.
  const group = page.getByTestId("code-filter");
  await expect(group.getByTestId("code-filter-all")).toHaveText(`Alle (${dk(recent.length)})`);
  await expect(group.getByTestId("code-filter-2")).toHaveText(`Kode 2 (${dk(n2)})`);
  await expect(group.getByTestId("code-filter-3")).toHaveText(`Kode 3 (${dk(n3)})`);
  await expect(group.getByTestId("code-filter-4")).toHaveText(`Kode 4 (${dk(n4)})`);
  for (const h of await group.getByRole("button").evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height)))
    expect(h).toBeGreaterThanOrEqual(44);

  // Code 4: previously 1 of 54 sat in the first 60 rows; now every code-4 row is visible at once, newest first.
  await group.getByTestId("code-filter-4").click();
  await expect(group.getByTestId("code-filter-4")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("recent-status")).toHaveText(`${dk(n4)} kontroller med resultatkode 4.`);
  const rows4 = page.getByTestId("recent-unit");
  await expect(rows4).toHaveCount(Math.min(60, n4));
  const ids4 = await rows4.evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect(ids4).toEqual(byCode(4).slice(0, 60).map((u) => u.id));
  for (const c of await rows4.locator('[data-figure="result"]').evaluateAll((els) => els.map((e) => e.getAttribute("data-code"))))
    expect(c).toBe("4");

  // Code 3: previously 0 of 12 sat in the first 60 rows; now every code-3 row is visible immediately.
  await group.getByTestId("code-filter-3").click();
  await expect(group.getByTestId("code-filter-3")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("recent-status")).toHaveText(`${dk(n3)} kontroller med resultatkode 3.`);
  const ids3 = await page.getByTestId("recent-unit").evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect(ids3).toEqual(byCode(3).slice(0, 60).map((u) => u.id));

  // Combine with postcode area 2000-2999: button counts update to the selected area and keep the code filter.
  await group.getByTestId("code-filter-4").click();
  await page.getByRole("button", { name: "2000-2999" }).click();
  const area2Total = recent.filter((u) => u.postcode.startsWith("2")).length;
  const area2Code4 = byCode(4, "2");
  await expect(group.getByTestId("code-filter-all")).toHaveText(`Alle (${dk(area2Total)})`);
  await expect(group.getByTestId("code-filter-4")).toHaveText(`Kode 4 (${dk(area2Code4.length)})`);
  await expect(page.getByTestId("recent-status")).toHaveText(`${dk(area2Code4.length)} kontroller med resultatkode 4 i postnr. 2000-2999.`);
  const area2Ids = await page.getByTestId("recent-unit").evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect(area2Ids).toEqual(area2Code4.slice(0, 60).map((u) => u.id));

  // Area with 0 rows for the active code: explicit empty message plus a one-click reset to all remarks in that area.
  const emptyArea = ["1", "2", "3", "4", "5", "6", "7", "8", "9"].find((a) => byCode(4, a).length === 0 && recent.some((u) => u.postcode.startsWith(a)));
  if (emptyArea) {
    const emptyAreaTotal = recent.filter((u) => u.postcode.startsWith(emptyArea)).length;
    await page.getByRole("button", { name: `${emptyArea}000-${emptyArea}999` }).click();
    await expect(page.getByTestId("recent-unit")).toHaveCount(0);
    const empty = page.getByTestId("recent-empty");
    await expect(empty).toContainText(`Ingen kontroller med resultatkode 4 i postnr. ${emptyArea}000-${emptyArea}999 i perioden.`);
    await empty.getByRole("button", { name: new RegExp(`Vis alle ${dk(emptyAreaTotal)}`) }).click();
    await expect(group.getByTestId("code-filter-all")).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByTestId("recent-unit")).toHaveCount(Math.min(60, emptyAreaTotal));
  }
});

test("/seneste: codes help link reaches /metode#betyder, and active filter passes axe in light and dark mode at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await page.getByTestId("code-filter-4").click();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);

  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const res = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    const serious = res.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
    expect(serious.map((v) => v.id), scheme).toEqual([]);
  }

  const help = page.locator("main header").getByTestId("codes-link");
  await expect(help).toHaveAttribute("href", "/metode#betyder");
  await help.click();
  await expect(page).toHaveURL(/\/metode#betyder$/);
  await expect(page.getByRole("heading", { name: "Hvad resultaterne betyder" })).toBeInViewport();
});
