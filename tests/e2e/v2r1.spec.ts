// v2 round 1 (task-first structure): T3 (a typed place name is not a dead end), T8 (the country on the same basis), no
// layout shift while typing on home, and the per-area split on /seneste.
import { expect, test } from "@playwright/test";
import { readData, listLoaded } from "./helpers";

type Manifest = { rows: { withResult: number; latestCounts: Record<string, number> } };
const m = readData<Manifest>("manifest.json");
const chains = readData<{ cvr: string; names: { name: string }[] }[]>("chains.json");
const dk = (n: number) => n.toLocaleString("da-DK");
const pct = (a: number, b: number) => `${((a / b) * 100).toLocaleString("da-DK", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} %`;
const top = (page: import("@playwright/test").Page, sel: string) =>
  page.locator(sel).first().evaluate((e) => e.getBoundingClientRect().top + window.scrollY);

test("home: typing never moves the content below the search", async ({ page }) => {
  await page.goto("/");
  const before = await top(page, "#andre");
  const field = page.getByLabel("Postnummer eller by");
  for (const q of ["A", "Aa", "Aarhus", "Lagkagehuset", "9999"]) {
    await field.fill(q);
    await expect(page.getByTestId("pc-panel")).toBeVisible();
    expect(await top(page, "#andre"), q).toBe(before);
  }
  await field.press("Escape");
  await expect(page.getByTestId("pc-panel")).toHaveCount(0);
  await expect(field).toHaveValue("");
});

test("home: a chain name typed in the postcode field links to the chain, and Vis opens it", async ({ page }) => {
  const lagkage = chains.find((c) => c.names.some((n) => n.name === "Lagkagehuset"))!;
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("Lagkagehuset");
  const nomatch = page.getByTestId("pc-nomatch");
  await expect(nomatch).toContainText("Feltet tager postnumre og bynavne");
  await expect(page.getByTestId("pc-chains").getByRole("link", { name: /Lagkagehuset/ })).toHaveAttribute("href", `/kaede/${lagkage.cvr}`);
  await expect(page.getByTestId("pc-announce")).toContainText("1 kæde matcher");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page).toHaveURL(new RegExp(`/kaede/${lagkage.cvr}$`));
});

test("result pages show the country on the same basis in the header, with a source line", async ({ page }) => {
  const share = pct(m.rows.latestCounts["1"], m.rows.withResult);
  for (const path of ["/postnummer/2200", `/kaede/${chains[0].cvr}`, "/kantiner"]) {
    await page.goto(path);
    const line = page.getByTestId("country-line");
    await expect(line.locator('[data-figure="dk-share1"]'), path).toHaveText(share);
    await expect(line.locator('[data-figure="dk-rated"]'), path).toHaveText(dk(m.rows.withResult));
    await expect(page.locator("main header").getByTestId("source"), path).toBeVisible();
    await expect(page.getByTestId("compare-row"), path).toHaveCount(2);
  }
});

test("/seneste: with an area chosen, the status line splits that area by code", async ({ page }) => {
  await page.goto("/seneste");
  await expect(page.getByTestId("recent-unit").first()).toBeVisible();
  await listLoaded(page);
  await page.getByLabel("Postnummerområde", { exact: true }).selectOption("8");
  await expect(page.getByTestId("feed-status")).toContainText(/\(kode \d: [\d.]+/);
});

test("home: an empty Vis says what is missing", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByTestId("pc-empty")).toBeVisible();
  await expect(page.getByLabel("Postnummer eller by")).toBeFocused();
});

test("/kaeder: lowest share first starts with a chain that has a share", async ({ page }) => {
  await page.goto("/kaeder");
  const andel = page.getByRole("button", { name: /^Andel/ });
  await andel.click(); // v2 r2: one press gives lowest share first
  await expect(page.getByTestId("chain-status")).toContainText("laveste andel");
  await expect(page.locator('[data-cvr] [data-figure="share1"]').first()).not.toHaveText("Ikke beregnet");
});
