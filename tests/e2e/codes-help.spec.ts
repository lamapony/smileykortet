// Plain-language smiley meanings (sm-plain-results): every first-screen summary (home, postcode, chain, canteen,
// latest remarks) uses official plain-language wording, never "Resultatkode N". Retail codes 2 and 3 and mixed
// distributions link to /metode#betyder for the full explanation.
import { expect, test } from "@playwright/test";
import { committedUnits, readData, RETAIL_MIDDLE_TEXT } from "./helpers";

const dk = (n: number) => n.toLocaleString("da-DK");

test("a retail unit with code 2 uses plain-language wording and links to /metode#betyder", async ({ page }) => {
  const u = committedUnits().find((x) => x.type === "Detail" && x.r1 === 2 && x.postcode === "2200")!;
  expect(u, "a retail unit with code 2 in 2200").toBeTruthy();
  await page.goto("/postnummer/2200");
  const filter = page.getByLabel("Filtrer på navn eller adresse");
  await expect(filter).toBeEnabled();
  await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
  const row = page.locator(`[data-unit-id="${u.id}"]`).last();
  await expect(row.locator('[data-figure="result"]')).toHaveText(RETAIL_MIDDLE_TEXT);
  await expect(row).not.toContainText("Resultatkode");
  const link = row.getByTestId("codes-link");
  await expect(link).toHaveText("Hvad betyder resultaterne?");
  await expect(link).toHaveAttribute("href", "/metode#betyder");
  await link.click();
  await expect(page).toHaveURL(/\/metode#betyder$/);
  await expect(page.getByRole("heading", { name: "Hvad resultaterne betyder" })).toBeInViewport();
});

test("rows with a single-scale worded result (code 1, or wholesale) carry no codes link", async ({ page }) => {
  const all = committedUnits();
  for (const u of [all.find((x) => x.type === "Detail" && x.r1 === 1 && x.postcode === "2200")!, all.find((x) => x.type === "Engros" && x.r1 === 2)!]) {
    await page.goto(`/postnummer/${u.postcode}`);
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.locator(`[data-unit-id="${u.id}"]`).last();
    await expect(row.locator('[data-figure="result"]')).toBeVisible();
    await expect(row.getByTestId("codes-link")).toHaveCount(0);
  }
});

test("every first-screen summary uses plain-language smiley meanings, not Resultatkode N, with exact combined counts", async ({ page }) => {
  const manifest = readData<{ rows: { latestCounts: { 1: number; 2: number; 3: number; 4: number } } }>("manifest.json");
  const midNational = manifest.rows.latestCounts[2] + manifest.rows.latestCounts[3];

  for (const path of ["/", "/postnummer/2200", "/kantiner", "/kaede/35954716"]) {
    await page.goto(path);
    const body = page.locator("main");
    await expect(body, path).not.toContainText(/Resultatkode \d/);
    const fig = page.locator("figure").first();
    await expect(fig.locator('[data-figure="label-23"]'), path).toHaveText(RETAIL_MIDDLE_TEXT);
    const link = fig.getByTestId("codes-link");
    await expect(link, path).toHaveText("Hvad betyder resultaterne?");
    await expect(link, path).toHaveAttribute("href", "/metode#betyder");
  }

  // National summary preserves exact counts: combined middle row = code 2 + code 3, with split in the footnote.
  await page.goto("/");
  const story = page.getByTestId("national-story");
  await expect(story.locator('[data-figure="count-23"]')).toHaveText(dk(midNational));
  await expect(story.getByTestId("codes-footnote")).toContainText(
    `kode 2 (${dk(manifest.rows.latestCounts[2])}) og 3 (${dk(manifest.rows.latestCounts[3])})`,
  );
  const areaChart = page.getByTestId("area-remarks-chart");
  await expect(areaChart).not.toContainText(/resultatkode|Kode 2|Kode 3|Kode 4/i);
  await expect(areaChart).toContainText(RETAIL_MIDDLE_TEXT);

  // Chains list and latest remarks also avoid unexplained code numbers in summaries.
  await page.goto("/kaeder");
  await expect(page.locator("main")).not.toContainText(/Resultatkode \d|\(2:/);
  await page.goto("/seneste");
  await expect(page.locator("main")).not.toContainText(/Resultatkode \d|resultat 2, 3 eller 4/);

  // 1409 is wholesale-only in the committed data (asserted in regressions.spec.ts): labels carry the 1-4 wording directly.
  await page.goto("/postnummer/1409");
  await expect(page.locator("figure").first().getByTestId("codes-link")).toHaveCount(0);
});
