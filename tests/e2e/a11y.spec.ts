import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { readData } from "./helpers";

const chain = readData<{ cvr: string }[]>("chains.json")[0].cvr;

async function axe(page: Page) {
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  const all = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} × ${v.nodes[0]?.target.join(" ")}`);
  if (all.length) console.log(all.join("\n"));
  const serious = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(serious.map((v) => v.id), all.join("\n")).toEqual([]);
}

for (const path of ["/", "/postnummer/2200", `/kaede/${chain}`, "/kaeder", "/kantiner", "/seneste", "/metode", "/findes-ikke"]) {
  test(`axe: ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    await axe(page);
  });
}

test("axe: home with a loaded postcode list, dark mode", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/#postnummer=2200");
  await expect(page.getByTestId("unit").first()).toBeVisible();
  await axe(page);
});

test("axe: postcode page with earlier results opened, light and dark", async ({ page }) => {
  await page.goto("/postnummer/2200");
  const toggles = page.getByTestId("unit-list").locator(".more > summary");
  await expect(toggles.first()).toBeVisible();
  for (let i = 0; i < 3; i++) await toggles.nth(i).click();
  await expect(page.getByRole("list", { name: "Tidligere kontroller" }).first()).toBeVisible();
  await axe(page);
  await page.emulateMedia({ colorScheme: "dark" });
  await axe(page);
});

for (const width of [320, 375]) {
  test(`no horizontal scroll at ${width}px and tap targets >= 44px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 740 });
    for (const path of ["/#postnummer=2200", "/postnummer/8000", `/kaede/${chain}`, "/kaeder", "/kantiner", "/seneste", "/metode"]) {
      await page.goto("/");
      await page.goto(path);
      await page.waitForLoadState("networkidle");
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width);
      // Inline links inside sentences are exempt (WCAG 2.5.8); every other control must be >= 44px tall.
      const small = await page.evaluate(() =>
        [...document.querySelectorAll("button, input, select, summary, a")]
          .filter((el) => !(el.tagName === "A" && el.closest("p, dd, li > p, td")))
          .filter((el) => !el.closest(".sr-only"))
          .map((el) => ({ el, r: el.getBoundingClientRect() }))
          .filter(({ r }) => r.width > 0 && r.height > 0 && r.height < 44)
          .map(({ el, r }) => `${el.tagName} "${(el.textContent ?? "").trim().slice(0, 40)}" ${Math.round(r.height)}px`),
      );
      expect(small, path).toEqual([]);
    }
  });
}
