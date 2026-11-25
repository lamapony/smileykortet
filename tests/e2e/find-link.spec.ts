import { expect, test } from "@playwright/test";

// "Find en enhed blandt de N" jumps several phone screens down to the unit list. It must land the reader in the
// filter, ready to type, not leave focus on <body> at the top of the page.

const cases = [
  { url: "/postnummer/2200", link: /^Find en enhed blandt de/, section: "#alle" },
  { url: "/kaede/35954716", link: /^Find en enhed blandt de/, section: "#enheder" },
  { url: "/kantiner", link: /^Find en kantine blandt de/, section: "#find" },
];

for (const c of cases) {
  test(`${c.url}: the find link puts the cursor in the list filter`, async ({ page }) => {
    await page.goto(c.url);
    const field = page.locator(`${c.section} input[type="search"]`);
    await expect(field).toBeEnabled();
    await page.getByRole("link", { name: c.link }).click();

    await expect(field).toBeFocused();
    await expect(page).toHaveURL(new RegExp(`${c.section}$`));
    // The filter sits at the top of the screen, with the list right under it.
    await expect.poll(async () => (await field.boundingBox())?.y ?? 999).toBeLessThan(160);

    // Typing goes straight into the filter.
    await page.keyboard.type("a");
    await expect(field).toHaveValue("a");
  });
}

test("a shared link with the list hash scrolls there but does not steal focus", async ({ page }) => {
  await page.goto("/postnummer/2200#alle");
  const field = page.locator('#alle input[type="search"]');
  await expect(field).toBeEnabled();
  await expect(field).not.toBeFocused();
});
