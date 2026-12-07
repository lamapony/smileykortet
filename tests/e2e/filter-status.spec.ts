import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const chain = readData<{ cvr: string }[]>("chains.json")[0].cvr;

// Every unit list (home, postcode, chain, canteens) shares one filter. When it matched nothing, the live status was
// emptied and the "Ingen enheder matcher" box sat outside it: a screen reader heard nothing and the field's
// description was blank. Now the no-match text is the status itself.
const lists: [path: string, label: string][] = [
  ["/#postnummer=2200", "Filtrer på navn eller adresse"],
  ["/postnummer/2200", "Filtrer på navn eller adresse"],
  [`/kaede/${chain}`, "Filtrer på navn eller adresse"],
  ["/kantiner", "Søg på navn, firma eller adresse"],
];

for (const [path, label] of lists) {
  test(`a filter that matches nothing is announced and describes the field: ${path}`, async ({ page }) => {
    await page.goto(path);
    const field = page.getByLabel(label, { exact: true });
    await expect(field).toBeEnabled();
    const status = page.getByTestId("list-status");
    await expect(status).toHaveAttribute("role", "status");

    await field.fill("zzqqxx");
    await expect(status.getByTestId("empty")).toBeVisible();
    await expect(status).toContainText("Ingen enheder matcher “zzqqxx”");
    await expect(field).toHaveAccessibleDescription(/Ingen enheder matcher “zzqqxx”/);
    await expect(page.getByTestId("unit-list").getByTestId("unit")).toHaveCount(0);

    // Clearing the filter brings the count back into the same region.
    await field.fill("");
    await expect(status).toContainText(/Viser \d+ af [\d.]+ enheder/);
    await expect(status.getByTestId("empty")).toHaveCount(0);
  });
}
