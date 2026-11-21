import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Chain = { cvr: string; units: number; rated: number; industries: { industry: string; units: number; rated: number }[] };
const chains = readData<Chain[]>("chains.json");
const dk = (n: number) => n.toLocaleString("da-DK");

// Redesign round 3 (21.11.2026): secondary pages, consistency and accessibility.

test("/kaeder pages by 25 with a range, and the name/CVR filter narrows the list", async ({ page }) => {
  await page.goto("/kaeder");
  const status = page.getByTestId("chain-status");
  await expect(status).toContainText(`Viser 25 af ${dk(chains.length)} kæder`);
  await expect(page.locator("[data-cvr]:visible")).toHaveCount(25);
  // Every chain is still in the HTML (rows past the page are only hidden).
  await expect(page.locator("[data-cvr]")).toHaveCount(chains.length);
  const more = page.getByRole("button", { name: /^Vis 25 flere/ });
  await expect(more).toHaveText(new RegExp(`Vis 25 flere\\s*\\(26–50 af ${dk(chains.length)}\\)`));
  await more.click();
  await expect(page.locator("[data-cvr]:visible")).toHaveCount(50);
  const c = chains[0];
  await page.getByLabel("Filtrer på navn eller CVR-nummer").fill(c.cvr);
  await expect(page.locator("[data-cvr]:visible")).toHaveCount(1);
  await expect(page.locator(`[data-cvr="${c.cvr}"]`)).toBeVisible();
  await page.getByLabel("Filtrer på navn eller CVR-nummer").fill("zzzz-ingen");
  await expect(page.getByTestId("chain-empty")).toBeVisible();
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });
  test("/kaeder lists every chain", async ({ page }) => {
    await page.goto("/kaeder");
    await expect(page.locator("[data-cvr]:visible")).toHaveCount(chains.length);
  });
});

test("chain and canteen pages lead with the sentence; home keeps its table behind the toggle on phones", async ({ page }) => {
  for (const path of [`/kaede/${chains[0].cvr}`, "/kantiner"]) {
    await page.goto(path);
    const summary = page.getByTestId("dist-summary").first();
    await expect(summary, path).toBeVisible();
    expect(await summary.evaluate((e) => e.getBoundingClientRect().top), path).toBeLessThan(812);
    await expect(page.getByTestId("country-line"), path).toBeVisible();
    await expect(page.locator('[data-testid="dist-table"] [data-figure="count-1"]'), path).toBeAttached();
  }
  await page.goto("/");
  const more = page.getByTestId("dist-more").first();
  await expect(more.locator('[data-figure="count-1"]')).toBeHidden();
  await more.locator("summary").click();
  await expect(more.locator('[data-figure="count-1"]')).toBeVisible();
});

test("chain industries as share rows with units, share with n and remarks", async ({ page }) => {
  const c = chains.find((x) => x.industries.length > 1)!;
  await page.goto(`/kaede/${c.cvr}`);
  const rows = page.getByTestId("industry");
  await expect(rows).toHaveCount(c.industries.length);
  const first = c.industries[0];
  await expect(rows.first().locator('[data-figure="units"]')).toHaveText(dk(first.units));
  if (first.rated) await expect(rows.first()).toContainText(`af ${dk(first.rated)}`);
});

test("/seneste: day headings as weekday + 18.11.2026, 'Vis flere' with a range", async ({ page }) => {
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await expect(page.locator("h2.grp").first()).toHaveText(/^(Mandag|Tirsdag|Onsdag|Torsdag|Fredag|Lørdag|Søndag) \d{2}\.\d{2}\.\d{4}/);
  await expect(page.getByRole("button", { name: /^Vis 25 flere/ })).toHaveText(/Vis 25 flere\s*\(26–50 af [\d.]+\)/);
});

test("/metode has a contents list that links to every section", async ({ page }) => {
  await page.goto("/metode");
  const links = page.getByTestId("contents").getByRole("link");
  await expect(links).toHaveCount(5);
  for (const href of await links.evaluateAll((els) => els.map((e) => e.getAttribute("href")!)))
    await expect(page.locator(href)).toHaveCount(1);
});

test("forced colours: bars and the pressed sort button stay visible", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await page.goto("/kaeder");
  const seg = page.locator("[data-cvr]").first().locator(".bar-r1");
  const bg = await seg.evaluate((e) => getComputedStyle(e).backgroundColor);
  const track = await seg.evaluate((e) => getComputedStyle(e.parentElement!).backgroundColor);
  expect(bg).not.toBe(track);
  const pressed = page.getByRole("button", { name: /^Enheder/ });
  const pbg = await pressed.evaluate((e) => getComputedStyle(e).backgroundColor);
  const other = await page.getByRole("button", { name: /^Navn/ }).evaluate((e) => getComputedStyle(e).backgroundColor);
  expect(pbg).not.toBe(other);
});

test("reduced motion: no transitions run", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/postnummer/2200");
  const durations = await page.evaluate(() =>
    [...document.querySelectorAll("*")].flatMap((el) => {
      const cs = getComputedStyle(el);
      const ps = getComputedStyle(el, "::before");
      return [cs.transitionDuration, cs.animationDuration, ps.transitionDuration].filter((d) => d.split(",").some((x) => parseFloat(x) > 0));
    }),
  );
  expect(durations).toEqual([]);
});

test("home: 'Åbn' without a chain says what to do instead of being disabled", async ({ page }) => {
  await page.goto("/");
  const open = page.getByRole("button", { name: "Åbn" });
  await expect(open).toBeEnabled();
  await open.click();
  await expect(page.getByTestId("chain-error")).toHaveText("Vælg en kæde på listen først.");
  await expect(page.getByLabel("Vælg en kæde")).toBeFocused();
  await expect(page.getByLabel("Vælg en kæde")).toHaveAttribute("aria-invalid", "true");
});

test("links in running text and source lines are underlined, not marked by colour alone", async ({ page }) => {
  await page.goto("/kantiner");
  for (const a of await page.locator('[data-testid="source"] a, main p a').all())
    expect(await a.evaluate((e) => getComputedStyle(e).textDecorationLine)).toContain("underline");
});

test("/seneste counts per code add up to the total", async ({ page }) => {
  const r = readData<{ units: { result: number }[] }>("recent.json");
  await page.goto("/seneste");
  for (const c of [2, 3, 4])
    await expect(page.locator(`[data-figure="recent-${c}"]`)).toHaveText(dk(r.units.filter((u) => u.result === c).length));
});
