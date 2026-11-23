import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Pc = { postcode: string; city: string; units: number };
const all = readData<Pc[]>("postcodes.json");
const inCity = (city: string) => all.filter((p) => p.city === city).sort((a, b) => a.postcode.localeCompare(b.postcode));
const da = (n: number) => n.toLocaleString("da-DK");

test("a postcode in a split town links the town's other postcodes, nearest first, the rest behind a toggle", async ({ page }) => {
  // Smallest København K postcode: the reader who lands here sees only a few units.
  const kbh = inCity("København K");
  const small = [...kbh].sort((a, b) => a.units - b.units || a.postcode.localeCompare(b.postcode))[0];
  await page.goto(`/postnummer/${small.postcode}`);

  const note = page.getByTestId("town-note");
  await expect(note.locator('[data-figure="town-postcodes"]')).toHaveText(da(kbh.length));
  await expect(note.locator('[data-figure="town-units"]')).toHaveText(da(kbh.reduce((s, p) => s + p.units, 0)));
  await note.getByRole("link", { name: "Andre postnumre i København K" }).click();
  await expect(page).toHaveURL(/#by$/);

  const town = page.getByTestId("town");
  const nearest = town.getByRole("list", { name: "Nærmeste postnumre i København K" }).getByRole("link");
  await expect(nearest).toHaveCount(6);
  const shown = await nearest.evaluateAll((els) => els.map((e) => e.getAttribute("href")));
  expect(shown).not.toContain(`/postnummer/${small.postcode}`);
  expect(shown.every((h) => kbh.some((p) => h === `/postnummer/${p.postcode}`))).toBe(true);

  const full = town.getByRole("list", { name: "Alle andre postnumre i København K" });
  await expect(full).toBeHidden();
  const toggle = town.getByText(`Alle ${da(kbh.length - 1)} andre postnumre i København K`);
  const before = await toggle.boundingBox();
  await toggle.click();
  await expect(full.getByRole("link")).toHaveCount(kbh.length - 1);
  expect((await toggle.boundingBox())?.y).toBe(before?.y);
  await expect(town.getByTestId("source")).toContainText("Data hentet");

  // Each link opens that postcode's own page with its own count.
  const target = kbh.find((p) => p.postcode !== small.postcode)!;
  await full.getByRole("link", { name: new RegExp(`^${target.postcode}\\b`) }).click();
  await expect(page).toHaveURL(new RegExp(`/postnummer/${target.postcode}$`));
  await expect(page.locator('header [data-figure="units"]')).toHaveText(da(target.units));
});

test("a town with two postcodes lists the other one, no toggle; a one-postcode town shows nothing", async ({ page }) => {
  const esbjerg = inCity("Esbjerg");
  test.skip(esbjerg.length !== 2, "data no longer has Esbjerg split in two");
  await page.goto(`/postnummer/${esbjerg[1].postcode}`);
  const town = page.getByTestId("town");
  await expect(town.getByRole("list", { name: "Nærmeste postnumre i Esbjerg" }).getByRole("link")).toHaveCount(1);
  await expect(town.getByRole("list", { name: "Nærmeste postnumre i Esbjerg" }).getByRole("link")).toHaveAttribute("href", `/postnummer/${esbjerg[0].postcode}`);
  await expect(town.locator("details")).toHaveCount(0);

  await page.goto("/postnummer/2200");
  await expect(page.getByTestId("town")).toHaveCount(0);
  await expect(page.getByTestId("town-note")).toHaveCount(0);
});

test("the town section passes axe with the full list open", async ({ page }) => {
  const kbh = inCity("København K");
  await page.goto(`/postnummer/${kbh[0].postcode}`);
  await page.getByTestId("town").locator("summary").click();
  const results = await new AxeBuilder({ page })
    .include('[data-testid="town"]')
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
  expect(results.violations.map((v) => v.id)).toEqual([]);
});
