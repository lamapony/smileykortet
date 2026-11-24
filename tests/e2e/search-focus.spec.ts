import { expect, test, type Page } from "@playwright/test";

// Choosing a postcode removes the button that was pressed (quick picks and suggestions hide once a postcode is chosen).
// Keyboard and screen reader users must land on the result, not on <body> at the top of the page.

const active = (page: Page) =>
  page.evaluate(() => {
    const el = document.activeElement;
    return { tag: el?.tagName.toLowerCase() ?? "", id: el?.id ?? "", text: el?.textContent?.trim() ?? "" };
  });

test("keyboard: a quick pick moves focus to the chosen postcode's heading", async ({ page }) => {
  await page.goto("/");
  const pick = page.getByRole("list", { name: "Postnumre med flest enheder:" }).getByRole("button").first();
  const label = (await pick.textContent())!.replace(/ /g, " ").trim();
  await pick.focus();
  await page.keyboard.press("Enter");

  const heading = page.locator("#pc-title");
  await expect(heading).toHaveText(label);
  await expect(heading).toBeFocused();
  expect(await active(page)).toMatchObject({ tag: "h2", id: "pc-title" });

  // The next Tab continues inside the result (the link to the postcode page), not back at the top of the page.
  await page.keyboard.press("Tab");
  await expect(page.getByRole("link", { name: new RegExp(`^Fordeling og seneste anmærkninger for ${label.slice(0, 4)}`) })).toBeFocused();
});

test("keyboard: a suggestion moves focus to the chosen postcode's heading", async ({ page }) => {
  await page.goto("/");
  await page.locator("#pc").fill("Odense");
  const suggestion = page.getByRole("list", { name: "Forslag" }).getByRole("button").first();
  await expect(suggestion).toBeVisible();
  const nr = (await suggestion.locator(".font-bold").textContent())!.trim();
  await suggestion.focus();
  await page.keyboard.press("Enter");

  await expect(page.getByRole("list", { name: "Forslag" })).toHaveCount(0);
  await expect(page.locator("#pc-title")).toContainText(nr);
  await expect(page.locator("#pc-title")).toBeFocused();
});

test("Vis moves focus to the result, so a phone keyboard closes and the list is not covered", async ({ page }) => {
  await page.goto("/");
  await page.locator("#pc").fill("2200");
  await page.locator("#pc").press("Enter");
  await expect(page.locator("#pc-title")).toContainText("2200");
  await expect(page.locator("#pc-title")).toBeFocused();
  // The list is still brought to the top of the screen (unchanged behaviour, now run after the section renders).
  await expect.poll(async () => (await page.locator("#pc-title").boundingBox())?.y ?? 999).toBeLessThan(60);
});

test("a postcode restored from the URL hash does not steal focus on load", async ({ page }) => {
  await page.goto("/#postnummer=2200");
  await expect(page.locator("#pc-title")).toContainText("2200");
  await expect(page.getByTestId("unit-list").getByTestId("unit").first()).toBeVisible();
  expect((await active(page)).tag).toBe("body");
});

test("the focused heading shows no focus ring for a mouse or touch choice and is not a tab stop", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("list", { name: "Postnumre med flest enheder:" }).getByRole("button").first().click();
  const heading = page.locator("#pc-title");
  await expect(heading).toBeFocused();
  await expect(heading).toHaveAttribute("tabindex", "-1");
  expect(await heading.evaluate((el) => getComputedStyle(el).outlineStyle)).toBe("none");
});
