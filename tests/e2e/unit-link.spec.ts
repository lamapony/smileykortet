// A unit's own link (/postnummer/<nr>#enhed-<id>) opens its row in the full list, however many pages down it is.
import { expect, test } from "@playwright/test";
import { committedUnits, readData } from "./helpers";

type Pc = { postcode: string; units: number };
const largest = [...readData<Pc[]>("postcodes.json")].sort((a, b) => b.units - a.units)[0];
const dk = (n: number) => n.toLocaleString("da-DK");

test("a unit link to the last row of the largest postcode opens that row, marked and focused", async ({ page }) => {
  // Same order as the list: name (Danish collation), then id. The last row needs every "Vis flere" without the link.
  const units = committedUnits()
    .filter((u) => u.postcode === largest.postcode)
    .sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id));
  const last = units.at(-1)!;
  expect(units.length).toBe(largest.units);

  await page.goto(`/postnummer/${largest.postcode}#enhed-${last.id}`);
  const row = page.locator(`#enhed-${last.id}`);
  await expect(row).toHaveClass(/is-target/);
  await expect(row).toBeInViewport();
  await expect(row).toBeFocused();
  await expect(row).toHaveAttribute("aria-current", "true");
  await expect(row.getByRole("heading", { level: 3 })).toHaveText(last.name);
  await expect(page.getByTestId("list-status")).toContainText(`Viser ${dk(largest.units)} af ${dk(largest.units)} enheder`);
  await expect(page.locator(".is-target")).toHaveCount(1);
});

test("every unit name links to its own row; the id exists once per page", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const link = page.getByTestId("unit-list").getByTestId("unit-link").first();
  const href = await link.getAttribute("href");
  expect(href).toMatch(/^\/postnummer\/2200#enhed-\d+$/);
  const id = href!.split("#enhed-")[1];
  await expect(page.locator(`[id="enhed-${id}"]`)).toHaveCount(1);
  await link.click();
  await expect(page).toHaveURL(new RegExp(`#enhed-${id}$`));
  await expect(page.locator(`#enhed-${id}`)).toHaveClass(/is-target/);
});

test("a link from the latest remarks opens the unit's full row with its earlier results", async ({ page }) => {
  await page.goto("/seneste");
  const link = page.getByTestId("recent-unit").getByTestId("unit-link").first();
  const href = (await link.getAttribute("href"))!;
  const [, pc, id] = /^\/postnummer\/(\d{4})#enhed-(\d+)$/.exec(href)!;
  await link.click();
  await expect(page).toHaveURL(new RegExp(`/postnummer/${pc}#enhed-${id}$`));
  const row = page.locator(`#enhed-${id}`);
  await expect(row).toHaveClass(/is-target/);
  await expect(row).toBeInViewport();
  await expect(row.getByTestId("report-link")).toBeVisible();
});

test("a link to a unit that is not in the list says so and points to findsmiley.dk", async ({ page }) => {
  await page.goto("/postnummer/2200#enhed-1");
  const note = page.getByTestId("target-missing");
  await expect(note).toBeInViewport();
  await expect(note.getByRole("link")).toHaveAttribute("href", "https://findsmiley.dk/1");
  await expect(page.locator(".is-target")).toHaveCount(0);
});
