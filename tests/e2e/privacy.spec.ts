import { expect, test } from "@playwright/test";

const SECRET = "Pizzeria Hemmelig Søgning";

test("no request leaves the origin and the typed name never appears in a request, URL, storage or cookie", async ({ page, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const requests: string[] = [];
  page.on("request", (r) => requests.push(`${r.method()} ${r.url()} ${r.postData() ?? ""}`));

  await page.goto("/");
  // Text that is not a postcode or a town is looked up as a street: the street files are fetched whole, never by query.
  await page.getByLabel("Postnummer eller by").fill(SECRET);
  await expect(page.getByTestId("street-none")).toBeVisible();
  await page.getByLabel("Postnummer eller by").fill("2200");
  await page.getByRole("button", { name: "Vis", exact: true }).click();
  await expect(page.getByTestId("unit").first()).toBeVisible();
  const before = requests.length;
  await page.getByLabel("Filtrer på navn eller adresse").fill(SECRET);
  await expect(page.getByTestId("empty")).toBeVisible();
  await page.waitForTimeout(500);
  const afterTyping = requests.slice(before);

  for (const path of ["/kaeder", "/kantiner", "/seneste", "/postnummer/2200", "/metode"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
  await page.goto("/kantiner");
  await page.getByLabel("Søg på navn, firma eller adresse").fill(SECRET);
  await page.waitForTimeout(500);

  for (const r of requests) {
    const url = r.split(" ")[1];
    expect(url.startsWith(origin) || url.startsWith("data:"), `non-local request: ${r}`).toBe(true);
    expect(decodeURIComponent(r)).not.toContain("Hemmelig");
    expect(r).not.toContain("Hemmelig");
  }
  // Typing filters in the browser. The only requests allowed meanwhile are same-origin GETs for static files
  // (Next.js link prefetch of a visible link, data files); none may carry the typed text (checked above).
  for (const r of afterTyping) expect(r, "request while typing").toMatch(new RegExp(`^GET ${origin}/(_next/|data/|[\\w/-]*\\.txt\\?_rsc=)`));
  expect(page.url()).not.toContain("Hemmelig");
  const storage = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }) + document.cookie);
  expect(storage).toBe("{}{}");
  expect(await page.context().cookies()).toEqual([]);
});
