// Unit lists on static pages: the data file is preloaded with the HTML (not fetched only after hydration), it is
// downloaded once, and a query typed before it arrives is kept and applied when it lands.
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

const SNAPSHOT = readData<{ fetchedAt: string }>("manifest.json").fetchedAt.replace(/\D/g, "").slice(0, 14);
const chain = readData<{ cvr: string }[]>("chains.json")[0].cvr;
const units2200 = readData<{ postcode: string; units: number }[]>("postcodes.json").find((p) => p.postcode === "2200")!.units;

for (const [path, file] of [
  ["/postnummer/2200", "pc/2200.json"],
  [`/kaede/${chain}`, `chain/${chain}.json`],
  ["/kantiner", "canteens.json"],
]) {
  test(`${path}: the list file is preloaded by the static HTML and downloaded once`, async ({ page }) => {
    const href = `/data/${SNAPSHOT}/${file}`;
    const requests: string[] = [];
    page.on("request", (r) => {
      if (new URL(r.url()).pathname === href) requests.push(r.url());
    });
    const html = await (await page.request.get(path)).text();
    expect(html).toContain(`<link rel="preload" href="${href}" as="fetch" crossorigin=""/>`);
    await page.goto(path);
    await expect(page.getByTestId("list-status")).toContainText("Viser ");
    await page.waitForLoadState("networkidle");
    expect(requests).toHaveLength(1);
  });
}

test("a query typed before the postcode file arrives is kept, hides the unfiltered rows, and filters on arrival", async ({ page }) => {
  let release!: () => void;
  const held = new Promise<void>((r) => (release = r));
  await page.route(`**/data/${SNAPSHOT}/pc/2200.json`, async (route) => {
    const res = await route.fetch();
    await held;
    await route.fulfill({ response: res });
  });
  await page.goto("/postnummer/2200");
  const list = page.locator("#alle");
  const input = list.getByLabel("Filtrer på navn eller adresse");
  await expect(input).toBeEnabled();
  await input.fill("pizza");
  await expect(list.getByTestId("list-status")).toHaveText(`Henter alle ${units2200.toLocaleString("da-DK")} enheder, så filteret kan søge i dem ...`);
  await expect(list.getByTestId("unit")).toHaveCount(0);
  await expect(list.getByRole("button", { name: /^Vis \d+ flere$/ })).toHaveCount(0);

  release();
  await expect(list.getByTestId("list-status")).toContainText("der matcher");
  await expect(input).toHaveValue("pizza");
  const rows = list.getByTestId("unit");
  expect(await rows.count()).toBeGreaterThan(0);
  for (const text of await rows.locator(".info").allTextContents()) expect(text.toLowerCase()).toContain("pizza");
});
