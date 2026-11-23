import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const postcodes = readData<{ postcode: string; city: string }[]>("postcodes.json");

test("a postcode without units says so, links the nearest postcodes and offers the search", async ({ page }) => {
  const res = await page.goto("/postnummer/0999");
  expect(res?.status()).toBe(404);
  const missing = page.getByTestId("missing");
  await expect(missing).toHaveAttribute("data-kind", "postcode");
  await expect(missing).toContainText("ingen fødevarevirksomheder med postnummer 0999");
  const near = page.getByTestId("near").getByRole("link");
  await expect(near.first()).toBeVisible();
  const first = postcodes.map((p) => p.postcode).sort()[0];
  await expect(near.first()).toHaveAttribute("href", `/postnummer/${first}`);
  await near.first().click();
  await expect(page).toHaveURL(new RegExp(`/postnummer/${first}$`));
  await expect(page.getByRole("heading", { level: 1 })).toContainText(first);
});

test("the search works on the 404 page: pick a postcode and its units list opens in place", async ({ page }) => {
  await page.goto("/postnummer/0999");
  const pc = postcodes.find((p) => p.postcode === "2200")!;
  await page.getByLabel("Postnummer eller by").fill(pc.postcode);
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByTestId("pc-result")).toContainText(`${pc.postcode} ${pc.city}`);
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await expect(page.getByTestId("source")).toContainText("Data hentet");
});

test("a chain page that no longer exists explains the 10-unit rule and links the chain list", async ({ page }) => {
  const res = await page.goto("/kaede/12345678");
  expect(res?.status()).toBe(404);
  await expect(page.getByTestId("missing")).toHaveAttribute("data-kind", "chain");
  await expect(page.getByTestId("missing")).toContainText("mindst 10 enheder");
  await expect(page.getByRole("link", { name: "Se alle kæder med mindst 10 enheder" })).toHaveAttribute("href", "/kaeder");
});
