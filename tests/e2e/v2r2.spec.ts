// v2 round 2 (review and fix round): fixes from the five checkers. Honest chain labels, home search order and messages,
// /seneste with the area in the address and rows without JavaScript, no dead controls, focus after paging and toggles.
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Chain = { cvr: string; names: { name: string; count: number }[]; units: number; rated: number; share1: number | null };
const chains = readData<Chain[]>("chains.json");
const postcodes = readData<{ postcode: string; city: string; units: number }[]>("postcodes.json");
const top = (page: import("@playwright/test").Page, sel: string) =>
  page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

test("chain label: a CVR whose first words name nobody in particular is headed by its CVR, with the names in the note", async ({ page }) => {
  // The CVR with the lowest share for its most common first word (ISS units were headed "ISS, Nordea, The").
  const weak = [...chains].sort((a, b) => a.names[0].count / a.units - b.names[0].count / b.units)[0];
  await page.goto(`/kaede/${weak.cvr}`);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(`CVR ${weak.cvr}`);
  await expect(page.locator("#navn")).toContainText(`${weak.names[0].name} (`);
  await expect(page).toHaveTitle(new RegExp(`^CVR ${weak.cvr}`));
});

test("chain label: a dominant name stays the label (Netto, føtex, Bilka)", async ({ page }) => {
  await page.goto("/kaede/35954716");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Netto, føtex, Bilka");
});

test("home: a town opens its postcode with most units; postcode plus town takes the postcode", async ({ page }) => {
  const frb = postcodes.filter((p) => p.city.startsWith("Frederiksberg")).sort((a, b) => b.units - a.units)[0];
  await page.goto("/");
  const field = page.getByLabel("Postnummer eller by");
  await field.fill("Frederiksberg");
  await expect(page.getByTestId("pc-suggestions").locator("li").first()).toContainText(frb.postcode);
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/postnummer/${frb.postcode}$`));

  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("8000 Aarhus");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(/\/postnummer\/8000$/);
});

test("home: a generic word does not route to a chain whose label merely contains it", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("pizza");
  await expect(page.getByTestId("pc-nomatch")).toBeVisible();
  await expect(page.getByTestId("pc-chains")).toHaveCount(0);
});

test("home: an empty Vis opens its message in the panel, nothing below moves", async ({ page }) => {
  await page.goto("/");
  const before = await top(page, "#andre");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByTestId("pc-empty")).toBeVisible();
  await expect(page.getByTestId("pc-empty")).toHaveAttribute("role", "alert");
  expect(await top(page, "#andre")).toBe(before);
});

test("home: a failed postcode index does not cover the quick picks until the reader types, and offers a retry", async ({ page }) => {
  await page.route(/\/data\/\d{14}\/postcodes\.json$/, (r) => r.fulfill({ status: 500, body: "" }));
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").focus();
  await page.waitForTimeout(300);
  await expect(page.getByTestId("pc-panel")).toHaveCount(0);
  await page.getByLabel("Postnummer eller by").fill("22");
  await expect(page.getByTestId("load-error")).toBeVisible();
  await expect(page.getByRole("button", { name: "Prøv igen" })).toBeVisible();
});

test("/seneste: the area is kept in the address and read back on load", async ({ page }) => {
  await page.goto("/seneste");
  const select = page.getByLabel("Postnummerområde", { exact: true });
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await select.selectOption("8");
  await expect(page).toHaveURL(/\?omraade=8$/);
  await page.reload();
  await expect(select).toHaveValue("8");
  await expect(page.getByTestId("feed-status")).toContainText("postnumre 8000–8999");
});

test.describe("without JavaScript", () => {
  test.use({ javaScriptEnabled: false });

  test("/seneste shows the first rows, no endless loading line", async ({ page }) => {
    await page.goto("/seneste");
    await expect(page.getByTestId("recent-unit")).toHaveCount(25);
    await expect(page.getByTestId("feed-status")).not.toContainText("Henter");
  });

  test("postcode page: no dead pager or disabled filter, and a note on what needs JavaScript", async ({ page }) => {
    await page.goto("/postnummer/2200");
    await expect(page.getByTestId("unit-list").getByTestId("unit")).toHaveCount(25);
    await expect(page.getByRole("button", { name: /^Vis 25 flere/ })).toHaveCount(0);
    await expect(page.getByRole("searchbox", { name: /^Find et sted i 2200/ })).toBeEnabled();
    await expect(page.getByTestId("list-status")).toContainText("Viser 25 af 888");
  });
});

test("postcode page: 'Vis 25 flere' moves focus to the first new row", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.getByTestId("list-status")).toContainText("efter navn");
  await page.getByRole("button", { name: /^Vis 25 flere/ }).click();
  const row26 = page.locator('[data-testid="unit-list"] > li.row').nth(25);
  await expect(row26.locator(":focus")).toHaveCount(1);
});

test("postcode page: opening 'Vis alle' keeps the toggle, and focus on it", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const toggle = page.locator(".more-list > summary");
  test.skip((await toggle.count()) === 0, "no long recent list in this snapshot");
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("recent-rest")).toBeVisible();
  await expect(toggle).toBeFocused();
  await expect(toggle).toContainText("Skjul");
});

test("/kaeder: the country row sits above the list; sorting by share puts chains with under 10 rated units last", async ({ page }) => {
  await page.goto("/kaeder");
  await expect(page.getByTestId("chain-national")).toContainText("Hele landet");
  await page.getByRole("button", { name: /^Andel/ }).click();
  await expect(page.getByTestId("chain-status")).toContainText("laveste andel");
  const rated = new Map(chains.map((c) => [c.cvr, c.rated]));
  const order = await page.locator("[data-cvr]").evaluateAll((els) => els.map((e) => e.getAttribute("data-cvr")!));
  const firstLow = order.findIndex((c) => rated.get(c)! < 10);
  expect(firstLow).toBeGreaterThan(0);
  expect(order.slice(firstLow).every((c) => rated.get(c)! < 10 || chains.find((x) => x.cvr === c)!.share1 == null)).toBe(true);
});

test("/kantiner: the filter finds a canteen by its postcode", async ({ page }) => {
  await page.goto("/kantiner");
  const box = page.getByRole("searchbox", { name: "Find en kantine" });
  await expect(page.getByTestId("list-status")).toContainText("efter navn");
  await box.fill("2650");
  await expect(page.getByTestId("unit").first()).toContainText("2650");
});

test("every H1 has the same size at 1440", async ({ browser }) => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const sizes = new Set<string>();
  for (const p of ["/", "/kaeder", "/seneste", "/kantiner", "/metode", "/postnummer/2200"]) {
    await page.goto(p);
    sizes.add(await page.locator("h1").evaluate((e) => getComputedStyle(e).fontSize));
  }
  expect([...sizes]).toEqual(["40px"]);
  await page.close();
});

test("postcode page without recent remarks says so in the header, not via a jump", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.getByTestId("recent-jump")).toHaveAttribute("href", "#seneste");
  const quiet = postcodes.find((p) => p.units >= 5 && p.postcode === "1050") ?? postcodes[0];
  await page.goto(`/postnummer/${quiet.postcode}`);
  const line = page.getByTestId("recent-jump");
  if ((await page.getByTestId("no-recent").count()) > 0) {
    await expect(line).not.toHaveAttribute("href", /.*/);
    await expect(line).toContainText(/^Ingen/);
  }
});
