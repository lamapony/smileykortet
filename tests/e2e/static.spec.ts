import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const postcodes = readData<{ postcode: string; city: string }[]>("postcodes.json");
const chains = readData<{ cvr: string }[]>("chains.json");

test("static pages exist (200) and unknown routes are 404", async ({ request }) => {
  const paths = ["/", "/kaeder", "/kantiner", "/seneste", "/metode", "/sitemap.xml", "/robots.txt", "/og.png",
    ...postcodes.filter((_, i) => i % 97 === 0).map((p) => `/postnummer/${p.postcode}`), ...chains.filter((_, i) => i % 31 === 0).map((c) => `/kaede/${c.cvr}`)];
  for (const p of paths) expect((await request.get(p)).status(), p).toBe(200);
  expect((await request.get("/postnummer/0999")).status()).toBe(404);
  expect((await request.get("/kaede/12345678")).status()).toBe(404);
});

test("favicons, apple-touch-icon and header mark use the approved logo", async ({ page, request }) => {
  await page.goto("/");
  const icons = await page.locator('link[rel="icon"], link[rel="apple-touch-icon"]').evaluateAll((els) =>
    els.map((e) => `${e.getAttribute("rel")} ${e.getAttribute("sizes")} ${e.getAttribute("href")?.split("?")[0]}`));
  expect(icons).toEqual(["icon any /icon.svg", "icon 32x32 /icon1.png", "icon 64x64 /icon2.png", "apple-touch-icon 180x180 /apple-icon.png"]);
  for (const href of ["/icon.svg", "/icon1.png", "/icon2.png", "/apple-icon.png"]) expect((await request.get(href)).status(), href).toBe(200);
  // Linked tiles: two filled paths (ink + accent), no 2x2 grid of rects any more.
  const mark = page.locator('header [data-testid="mark"]');
  await expect(mark.locator("path")).toHaveCount(2);
  await expect(mark.locator("rect")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Smileykortet, forside" })).toContainText("Smileykortet");
});

test("CSP allows only 'self' and robots stay noindex without a real domain", async ({ request }) => {
  const res = await request.get("/");
  const csp = res.headers()["content-security-policy"];
  expect(csp).toContain("default-src 'self'");
  expect(csp).not.toMatch(/https?:\/\//);
  expect(await (await request.get("/robots.txt")).text()).toContain("Disallow: /");
  expect(await res.text()).toContain('name="robots" content="noindex, nofollow"');
});

test("sitemap lists every postcode and chain page", async ({ request }) => {
  const xml = await (await request.get("/sitemap.xml")).text();
  expect(xml.match(/<url>/g)?.length).toBe(5 + postcodes.length + chains.length);
});

test("postcode and chain pages have unique Danish titles, canonical URL and lang=da", async ({ page }) => {
  const titles = new Set<string>();
  for (const p of [postcodes[10], postcodes[200], postcodes[500]]) {
    await page.goto(`/postnummer/${p.postcode}`);
    const title = await page.title();
    expect(title).toContain(`${p.postcode} ${p.city}`);
    titles.add(title);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/postnummer/${p.postcode}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "da");
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", /og\.png$/);
  }
  for (const c of chains.slice(0, 3)) {
    await page.goto(`/kaede/${c.cvr}`);
    titles.add(await page.title());
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`/kaede/${c.cvr}$`));
  }
  expect(titles.size).toBe(6);
});

test("every page with results shows 'Data hentet', a source line, the footer note, and no phone or email", async ({ page }) => {
  for (const path of ["/", "/postnummer/2200", `/kaede/${chains[0].cvr}`, "/kaeder", "/kantiner", "/seneste", "/metode"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await expect(page.getByTestId("source").first(), path).toContainText("Data hentet");
    await expect(page.locator("footer"), path).toContainText(
      "Uafhængigt værktøj baseret på Fødevarestyrelsens åbne data. Den officielle kilde er findsmiley.dk.",
    );
    const text = await page.locator("body").innerText();
    expect(text, path).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
    expect(text, path).not.toMatch(/(\+45\s?)?\b\d{2} \d{2} \d{2} \d{2}\b/);
    expect(await page.locator('a[href^="tel:"], a[href^="mailto:"]').count(), path).toBe(0);
    // Every rendered figure sits in a block with a source line.
    const orphan = await page.locator("[data-figure]").evaluateAll((els) =>
      els.filter((el) => !el.closest("section, main")?.querySelector('[data-testid="source"]')).length,
    );
    expect(orphan, path).toBe(0);
  }
});
