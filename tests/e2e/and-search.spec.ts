import { expect, test } from "@playwright/test";

// Names are published as "Pizza & Grill" and "JOE & THE JUICE"; readers type "og" or "and". Both list filters and the
// home chain finder must read the three as one word.

test.use({ viewport: { width: 375, height: 812 } });

test("a unit list finds Pizza & Grill when typed with og", async ({ page }) => {
  await page.goto("/postnummer/7100");
  const field = page.getByLabel("Filtrer på navn eller adresse");
  await expect(field).toBeEnabled();
  await field.fill("pizza og grill");
  const section = page.locator("#alle");
  await expect(section.getByTestId("list-status")).toContainText("der matcher");
  const rows = section.getByTestId("unit");
  await expect(rows.first()).toBeVisible();
  const names = await rows.locator("h3").allTextContents();
  expect(names).toEqual(expect.arrayContaining(["Grejs Pizza & Grill", "Athena pizza & grill"]));
  // Word order is free (as before), so "Grill og Pizza" also matches; every row must carry both words and a joiner.
  for (const n of names) expect(n.toLowerCase()).toMatch(/^(?=.*pizza)(?=.*grill)(?=.*(&|\bog\b|\band\b))/);
});

test("the home chain finder opens JOE & THE JUICE when typed with and", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill("joe and the juice");
  const first = page.getByTestId("chain-hits").getByRole("link").first();
  await expect(first).toContainText("JOE & THE JUICE");
  await expect(first).toHaveAttribute("href", "/kaede/26589355");
});
