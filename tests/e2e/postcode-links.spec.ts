import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

// Latest remarks, chain pages and canteens show a unit's postcode; it now opens that postcode's page.
type Chain = { cvr: string };
const chain = readData<Chain[]>("chains.json")[0];

test("latest remarks: every row's postcode links to its postcode page", async ({ page }) => {
  await page.goto("/seneste");
  const rows = page.getByTestId("recent-unit");
  await expect(rows.first()).toBeVisible();
  const n = await rows.count();
  await expect(rows.getByTestId("postcode-link")).toHaveCount(n);
  const link = rows.first().getByTestId("postcode-link");
  const pc = /^(\d{4}) /.exec((await link.textContent()) ?? "")![1];
  await expect(link).toHaveAttribute("href", `/postnummer/${pc}`);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/postnummer/${pc}$`));
  await expect(page.getByRole("heading", { level: 1 })).toContainText(pc);
});

test("chain page: each postcode group heading links to its postcode page", async ({ page }) => {
  await page.goto(`/kaede/${chain.cvr}`);
  const heads = page.getByTestId("unit-list").locator(".grp h3");
  await expect(heads.first()).toBeVisible();
  for (const h of (await heads.all()).slice(0, 10)) {
    const text = (await h.textContent()) ?? "";
    await expect(h.getByRole("link")).toHaveAttribute("href", `/postnummer/${text.slice(0, 4)}`);
  }
  await heads.first().getByRole("link").click();
  await expect(page).toHaveURL(/\/postnummer\/\d{4}$/);
});

test("canteens: the postcode in each address links to its postcode page", async ({ page }) => {
  await page.goto("/kantiner");
  const units = page.getByTestId("unit");
  await expect(units.first()).toBeVisible();
  const links = units.getByTestId("postcode-link");
  await expect(links).toHaveCount(await units.count());
  await expect(links.first()).toHaveAttribute("href", /^\/postnummer\/\d{4}$/);
});

test("postcode pages and the home list do not link a unit to the page it is already on", async ({ page }) => {
  await page.goto("/postnummer/8000");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await expect(page.getByTestId("postcode-link")).toHaveCount(0);
  await page.goto("/#postnummer=2200");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await expect(page.getByTestId("postcode-link")).toHaveCount(0);
});
