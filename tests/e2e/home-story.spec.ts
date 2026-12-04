import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Manifest = {
  rows: {
    units: number;
    withResult: number;
    withoutResult: number;
    latestCounts: { 1: number; 2: number; 3: number; 4: number };
    chains: number;
    recent: number;
    canteens: number;
  };
};
type Pc = { postcode: string; units: number; rated: number; none: number; counts: { 1: number; 2: number; 3: number; 4: number } };

const manifest = readData<Manifest>("manifest.json");
const postcodes = readData<Pc[]>("postcodes.json");
const dk = (n: number) => n.toLocaleString("da-DK");
const pct = (count: number, n: number) =>
  `${(Math.round((count / n) * 1000) / 10).toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}\u00a0%`;

test("home first screen at 375px shows the national finding and postcode search without scrolling", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  const h1 = page.getByRole("heading", { level: 1 });
  await expect(h1).toBeInViewport();
  const share1 = pct(manifest.rows.latestCounts[1], manifest.rows.withResult);
  const hero = page.locator("section").first();
  await expect(hero).toContainText(`${share1} af ${dk(manifest.rows.withResult)} kontrollerede virksomheder har ingen anmærkninger.`);
  await expect(hero).toContainText("Det du skriver, bliver i din browser.");

  const search = page.getByLabel("Postnummer eller by");
  const submit = page.getByRole("button", { name: "Vis", exact: true });
  await expect(search).toBeInViewport();
  await expect(submit).toBeInViewport();
});

test("home static HTML carries the national finding, both charts, and method/privacy/about closes without JS", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const share1 = pct(manifest.rows.latestCounts[1], manifest.rows.withResult);
  const remarks = manifest.rows.latestCounts[2] + manifest.rows.latestCounts[3] + manifest.rows.latestCounts[4];
  const remarkShare = pct(remarks, manifest.rows.withResult);

  expect(html).toContain(share1);
  expect(html).toContain(dk(manifest.rows.withResult));
  expect(html).toContain(dk(remarks));
  expect(html).toContain(remarkShare);
  expect(html).toContain('data-testid="national-story"');
  expect(html).toContain('data-testid="area-remarks-chart"');
  expect(html).toContain('data-testid="home-trust"');
  expect(html).toContain("Sådan har vi gjort");
  expect(html).toContain("Dine søgninger bliver hos dig");
  expect(html).toContain("Om Smileykortet");
  for (const area of ["1", "2", "3", "4", "5", "6", "7", "8", "9"]) {
    expect(html).toContain(`Postnr. ${area}000-${area}999`);
  }
});

test("home data story figures match committed postcodes and manifest, and trust links work", async ({ page }) => {
  await page.goto("/");

  const story = page.getByTestId("national-story");
  const remarks = manifest.rows.latestCounts[2] + manifest.rows.latestCounts[3] + manifest.rows.latestCounts[4];
  await expect(story.getByRole("heading", { level: 2 })).toHaveText(
    `${pct(manifest.rows.latestCounts[1], manifest.rows.withResult)} har ingen anmærkninger`,
  );
  await expect(story.locator('[data-figure="story-r1"]')).toHaveText(dk(manifest.rows.latestCounts[1]));
  await expect(story.locator('[data-figure="story-remarks"]')).toHaveText(dk(remarks));
  await expect(story.locator('[data-figure="story-none"]')).toHaveText(dk(manifest.rows.withoutResult));

  const chart = page.getByTestId("area-remarks-chart");
  await expect(chart.locator("li[data-area]")).toHaveCount(9);

  // Spot-check area 8000-8999 against postcodes.json directly.
  const area8 = postcodes.filter((p) => p.postcode.startsWith("8"));
  const area8Rated = area8.reduce((s, p) => s + p.rated, 0);
  const area8Remarks = area8.reduce((s, p) => s + p.counts[2] + p.counts[3] + p.counts[4], 0);
  const row8 = chart.locator('li[data-area="8"]');
  await expect(row8).toContainText(pct(area8Remarks, area8Rated));
  await expect(row8).toContainText(`(${dk(area8Remarks)} af ${dk(area8Rated)})`);

  // Method, privacy and about closes are present and link to /metode and findsmiley.dk.
  const trust = page.getByTestId("home-trust");
  await expect(trust.getByRole("heading", { name: "Sådan har vi gjort" })).toBeVisible();
  await expect(trust.getByRole("heading", { name: "Dine søgninger bliver hos dig" })).toBeVisible();
  await expect(trust.getByRole("heading", { name: "Om Smileykortet" })).toBeVisible();
  await expect(trust.getByRole("link", { name: "Læs hele metoden og koderne" })).toHaveAttribute("href", "/metode");
  await expect(trust.getByRole("link", { name: "findsmiley.dk" })).toHaveAttribute("href", "https://www.findsmiley.dk");
});
