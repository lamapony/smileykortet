import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Chain = { cvr: string; names: { name: string }[] };
const chains = readData<Chain[]>("chains.json");
const netto = chains.find((c) => c.names.some((n) => n.name === "Bilka"))!;

test("/kaeder: typing a brand or CVR narrows 297 rows to the match without moving the field", async ({ page }) => {
  await page.goto("/kaeder");
  const field = page.getByRole("searchbox", { name: "Find en kæde" });
  const count = page.getByTestId("chain-count");
  const rows = page.locator("[data-cvr]");
  await expect(rows).toHaveCount(chains.length);
  await expect(count).toHaveText(`${chains.length} kæder`);
  const before = await field.boundingBox();

  await field.fill("bilka");
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toHaveAttribute("data-cvr", netto.cvr);
  await expect(count).toHaveText(`1 af ${chains.length} kæder`);
  expect(await field.boundingBox()).toEqual(before);

  // Sorting still works on the filtered rows.
  await page.getByRole("button", { name: /^Navn/ }).click();
  await expect(rows).toHaveCount(1);

  await field.fill(netto.cvr.replace(/(\d{2})(?=\d)/g, "$1 "));
  await expect(rows.first()).toHaveAttribute("data-cvr", netto.cvr);
  await field.press("Enter");
  await expect(field).not.toBeFocused();

  await field.fill("xqzzy");
  await expect(rows).toHaveCount(0);
  await expect(page.getByTestId("chain-none")).toContainText("xqzzy");
  await expect(page.getByTestId("chain-none").getByRole("link")).toHaveAttribute("href", "/");

  await field.fill("");
  await expect(rows).toHaveCount(chains.length);
});
