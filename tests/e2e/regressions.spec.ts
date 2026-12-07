// Regression tests for the second-opinion reviews of PR #1 and PR #2 (postcode totals, retail wording, snapshot-pinned
// data paths, aggregate labels, chain sort).
import { expect, test } from "@playwright/test";
import { committedUnits, expectedResultText, readData, RESULT_TEXT, RETAIL_MIDDLE_TEXT } from "./helpers";

type Pc = { postcode: string; units: number; rated: number };
const postcodes = readData<Pc[]>("postcodes.json");
const manifest = readData<{ fetchedAt: string }>("manifest.json");
const dk = (n: number) => n.toLocaleString("da-DK");

test("postcode page: the distribution total equals the header count and the bar widths are valid", async ({ page }) => {
  for (const pc of ["2200", "1051"]) {
    const p = postcodes.find((x) => x.postcode === pc)!;
    await page.goto(`/postnummer/${pc}`);
    await expect(page.locator('header [data-figure="units"]')).toHaveText(dk(p.units));
    await expect(page.locator('[data-figure="total"]')).toHaveText(dk(p.units));
    await expect(page.locator('[data-figure="rated"]')).toHaveText(dk(p.rated));
    const widths = await page.locator('figure [class^="bar-"]').evaluateAll((els) => els.map((e) => (e as HTMLElement).style.width));
    expect(widths.length).toBeGreaterThan(0);
    for (const w of widths) expect(w).toMatch(/^\d+(\.\d+)?%$/);
    expect(widths.reduce((a, w) => a + parseFloat(w), 0)).toBeCloseTo(100, 3);
  }
});

test("retail codes 2 and 3 show the official retail smiley wording with the report note; wholesale shows the numbered wording", async ({ page }) => {
  const all = committedUnits();
  const pick = (type: string, r: number) => all.find((u) => u.type === type && u.r1 === r && u.postcode === "2200") ?? all.find((u) => u.type === type && u.r1 === r)!;
  const cases = [pick("Detail", 2), pick("Detail", 3), pick("Detail", 1), pick("Engros", 2)];
  expect(expectedResultText(2, "Detail")).toBe(RETAIL_MIDDLE_TEXT);
  expect(expectedResultText(3, "Detail")).toBe(RETAIL_MIDDLE_TEXT);
  for (const u of cases) {
    const retail23 = u.type === "Detail" && (u.r1 === 2 || u.r1 === 3);
    await page.goto(`/postnummer/${u.postcode}`);
    const filter = page.getByLabel("Filtrer på navn eller adresse");
    await expect(filter).toBeEnabled();
    await filter.fill(`${u.name} ${u.address}`.slice(0, 80));
    const row = page.locator(`[data-unit-id="${u.id}"]`).last();
    await expect(row.locator('[data-figure="result"]'), `${u.type} ${u.id}`).toHaveText(retail23 ? RETAIL_MIDDLE_TEXT : RESULT_TEXT[u.r1!]);
    if (retail23) {
      await expect(row.getByTestId("wording-note")).toBeVisible();
      await expect(row.getByTestId("wording-note")).toContainText(`(kode ${u.r1})`);
    } else {
      await expect(row.getByTestId("wording-note")).toHaveCount(0);
    }
    await expect(row.getByTestId("report-link")).toHaveAttribute("href", u.url);
  }
});

const SNAPSHOT = manifest.fetchedAt.replace(/\D/g, "").slice(0, 14);

test("every client data request is pinned to this build's snapshot folder", async ({ page }) => {
  const paths: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith("/data/")) paths.push(u.pathname + u.search);
  });
  await page.goto("/#postnummer=2200");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  expect(paths.length).toBeGreaterThanOrEqual(3);
  for (const p of paths) expect(p, p).toMatch(new RegExp(`^/data/${SNAPSHOT}/[\\w/]+\\.json$`));
});

test("a tab still open on an older snapshot fails explicitly for an uncached file, never shows another snapshot's rows", async ({ page }) => {
  const outside: string[] = [];
  page.on("request", (r) => {
    const u = new URL(r.url());
    if (u.pathname.startsWith("/data/") && !u.pathname.startsWith(`/data/${SNAPSHOT}/`)) outside.push(u.pathname);
  });
  // Snapshot A is open: index and 2200 load normally.
  await page.goto("/#postnummer=2200");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  // Snapshot B is deployed: data:build empties public/data, so A's folder is gone (404) and B lives in another folder.
  await page.route(new RegExp(`/data/${SNAPSHOT}/`), (r) => r.fulfill({ status: 404, body: "Not found" }));
  await page.getByLabel("Postnummer eller by").fill("1051");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  const result = page.getByTestId("pc-result");
  await expect(result.getByRole("heading", { name: /^1051 / })).toBeVisible();
  const error = result.getByTestId("load-error");
  await expect(error).toHaveAttribute("data-failure", "gone");
  await expect(error).toContainText("Data er blevet opdateret, siden du åbnede siden");
  await expect(error.getByRole("button", { name: "Genindlæs siden" })).toBeVisible();
  await expect(result.getByTestId("unit")).toHaveCount(0);
  expect(outside).toEqual([]);
});

test("distribution labels: mixed populations use plain-language three-smiley meanings with footnote codes; wholesale-only uses 1-4", async ({ page }) => {
  const label = (key: string | number) => page.locator(`figure [data-figure="label-${key}"]`).first();
  const threeSmiley = async () => {
    await expect(label(1)).toHaveText(RESULT_TEXT[1]);
    await expect(label("23")).toHaveText(RETAIL_MIDDLE_TEXT);
    await expect(label(4)).toHaveText(RESULT_TEXT[4]);
    await expect(page.locator("figure").first()).not.toContainText("Resultatkode");
    await expect(page.locator("figure").first().getByTestId("codes-footnote")).toContainText(/kode 2.*og 3/);
  };
  const numbered = async () => {
    for (const c of [1, 2, 3, 4]) await expect(label(c)).toHaveText(RESULT_TEXT[c]);
    await expect(page.locator("figure").first().getByTestId("codes-footnote")).toHaveCount(0);
  };
  const types = (pick: (u: ReturnType<typeof committedUnits>[number]) => boolean) => new Set(committedUnits().filter(pick).map((u) => u.type));

  for (const path of ["/", "/postnummer/2200", "/kantiner", "/kaede/35954716"]) {
    await page.goto(path);
    await threeSmiley();
  }
  // Wholesale-only populations in the committed data (checked here, so the test notices if that changes).
  expect([...types((u) => u.postcode === "1409")]).toEqual(["Engros"]);
  await page.goto("/postnummer/1409");
  await numbered();
  await page.goto("/kaede/24246930");
  await numbered();
});

test("chain sort by name: first click A-Z as announced, second click Z-A", async ({ page }) => {
  await page.goto("/kaeder");
  const button = page.getByRole("button", { name: /^Navn/ });
  const labels = () => page.locator("[data-cvr] > a").allTextContents();
  const isSorted = (xs: string[], dir: 1 | -1) => xs.every((x, i) => i === 0 || dir * xs[i - 1].localeCompare(x, "da") <= 0);

  await button.click();
  await expect(button).toContainText("stigende");
  const asc = await labels();
  expect(isSorted(asc, 1)).toBe(true);

  await button.click();
  await expect(button).toContainText("faldende");
  const desc = await labels();
  expect(isSorted(desc, -1)).toBe(true);
  expect(desc[0]).toBe(asc.at(-1));
});

// Cascade: element defaults live in @layer base. An unlayered `a { color }` used to beat `text-ink`, so the header
// wordmark and nav rendered in the accent colour. Body links must keep the accent.
for (const scheme of ["light", "dark"] as const) {
  test(`header links use ink, body links keep the accent (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await page.goto("/");
    const token = (name: string) =>
      page.evaluate((n) => {
        const probe = document.createElement("span");
        probe.style.color = `var(${n})`;
        document.body.append(probe);
        const c = getComputedStyle(probe).color;
        probe.remove();
        return c;
      }, name);
    const [ink, accent] = [await token("--ink"), await token("--accent")];
    expect(ink).not.toBe(accent);
    const header = page.locator("header a");
    await expect(header).toHaveCount(5);
    for (const color of await header.evaluateAll((els) => els.map((e) => getComputedStyle(e).color))) expect(color).toBe(ink);
    await expect(page.locator("footer a").first()).toHaveCSS("color", accent);
    await expect(page.getByTestId("source").first().locator("a").first()).toHaveCSS("color", accent);
  });
}
