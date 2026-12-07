// Back to a unit list (and a reload) shows it as the reader left it: the filter text and the rows opened with
// "Vis flere". Before, every list surface reset to the first 25 unfiltered rows (4 of 4: home, postcode, chain, canteens).
// The memory lives in the tab's history entry, never in the URL, so the privacy rule still holds.
import { expect, test, type Page } from "@playwright/test";
import { committedUnits } from "./helpers";

const status = (page: Page) => page.getByTestId("list-status");

async function filterOn(page: Page, label: string, text: string) {
  const filter = page.getByLabel(label);
  await expect(filter).toBeEnabled();
  await filter.fill(text);
  await expect(status(page)).toContainText("der matcher");
  expect(page.url(), "typed text never goes into the URL").not.toContain(encodeURIComponent(text));
  return filter;
}

test("postcode page: Back from another page keeps the filter; a new visit starts empty", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const filter = await filterOn(page, "Filtrer på navn eller adresse", "pizza");
  const before = await status(page).innerText();

  await page.getByRole("banner").getByRole("link", { name: "Metode" }).click();
  await expect(page).toHaveURL(/\/metode$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/postnummer\/2200$/);
  await expect(filter).toHaveValue("pizza");
  await expect(status(page)).toHaveText(before);
  await expect(page.getByTestId("unit-list").getByTestId("unit").first()).toContainText(/pizza/i);

  // A new history entry for the same page is a fresh list. (Going to the very same URL counts as a reload, which keeps it.)
  await page.goto("/");
  await page.goto("/postnummer/2200");
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toHaveValue("");
  await expect(status(page)).toContainText("af 888 enheder,");
});

test("result code link: Back from /metode returns to the filtered row", async ({ page }) => {
  // A retail unit with code 2 or 3 shows "Hvad betyder kode N?" (a full page load of /metode).
  const u = committedUnits().find((x) => x.type !== "Engros" && (x.r1 === 2 || x.r1 === 3))!;
  await page.goto(`/postnummer/${u.postcode}`);
  const filter = await filterOn(page, "Filtrer på navn eller adresse", u.name);
  const row = page.getByTestId("unit-list").locator(`[data-unit-id="${u.id}"]`);
  await row.getByTestId("codes-link").click();
  await expect(page).toHaveURL(/\/metode#betyder$/);
  await page.goBack();
  await expect(filter).toHaveValue(u.name);
  await expect(row).toBeVisible();
});

test("postcode page: rows opened with Vis flere survive a reload", async ({ page }) => {
  await page.goto("/postnummer/2200");
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toBeEnabled();
  await page.getByRole("button", { name: "Vis 25 flere" }).click();
  await page.getByRole("button", { name: "Vis 25 flere" }).click();
  await expect(status(page)).toContainText("Viser 75 af 888");
  await page.reload();
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toBeEnabled();
  await expect(status(page)).toContainText("Viser 75 af 888");
  await expect(page.getByTestId("unit-list").getByTestId("unit")).toHaveCount(75);
});

test("chain page: Back from a row's postcode keeps the filter", async ({ page }) => {
  await page.goto("/kaede/35954716");
  const filter = await filterOn(page, "Filtrer på navn eller adresse", "nørrebro");
  const before = await status(page).innerText();
  await page.getByTestId("unit-list").getByTestId("postcode-link").first().click();
  await expect(page).toHaveURL(/\/postnummer\/\d{4}$/);
  await page.goBack();
  await expect(filter).toHaveValue("nørrebro");
  await expect(status(page)).toHaveText(before);
});

test("home: Back to a chosen postcode keeps its filter; another postcode starts empty", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Postnummer eller by").fill("2200");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  const filter = await filterOn(page, "Filtrer på navn eller adresse", "pizza");
  const before = await status(page).innerText();

  await page.getByRole("link", { name: /Fordeling og seneste anmærkninger for 2200/ }).click();
  await expect(page).toHaveURL(/\/postnummer\/2200$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/#postnummer=2200$/);
  await expect(filter).toHaveValue("pizza");
  await expect(status(page)).toHaveText(before);

  await page.getByLabel("Postnummer eller by").fill("2100");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByRole("heading", { name: /^2100 / })).toBeVisible();
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toBeEnabled();
  await expect(page.getByLabel("Filtrer på navn eller adresse")).toHaveValue("");
});
