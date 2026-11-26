import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expectedResultText, isoToDk } from "./helpers";

// A CVR number with fewer than 10 units is not a chain, so the home chain finder used to stop at "not a chain"
// (34,271 such CVR numbers, 41,552 units). It now lists the units, read from the committed data.

type Ref = { pc: string; id: string; name: string; r1: number | null; d1: string | null; type: string };
function byCvr(): Map<string, Ref[]> {
  const DATA = path.resolve(__dirname, "../../data");
  const industries = JSON.parse(readFileSync(path.join(DATA, "industries.json"), "utf8")) as Record<string, { type: string }>;
  const out = new Map<string, Ref[]>();
  for (const f of readdirSync(path.join(DATA, "units")).filter((x) => x.endsWith(".json"))) {
    const shard = JSON.parse(readFileSync(path.join(DATA, "units", f), "utf8")) as { fields: string[]; rows: (string | number | null)[][] };
    const at = (k: string) => shard.fields.indexOf(k);
    for (const r of shard.rows) {
      const cvr = r[at("cvr")] as string | null;
      if (!cvr) continue;
      const ref = { pc: String(r[at("postcode")]), id: String(r[at("id")]), name: String(r[at("name")]), r1: r[at("r1")] as number | null, d1: r[at("d1")] as string | null, type: industries[String(r[at("industryCode")])]?.type ?? "" };
      out.set(cvr, [...(out.get(cvr) ?? []), ref]);
    }
  }
  return out;
}
const all = byCvr();
const valid = (refs: Ref[]) => refs.every((r) => /^\d{4}$/.test(r.pc));
// A CVR with 3-9 units in at least two postcodes, and one with a single unit.
const [multiCvr, multi] = [...all].find(([, l]) => l.length >= 3 && l.length < 10 && valid(l) && new Set(l.map((r) => r.pc)).size >= 2)!;
const [oneCvr, one] = [...all].find(([, l]) => l.length === 1 && valid(l) && l[0].r1 != null)!;

test("a CVR number that is not a chain lists its units with result, postcode and report link", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  const requested: string[] = [];
  page.on("request", (r) => requested.push(r.url()));
  await field.fill(`DK ${multiCvr.slice(0, 4)} ${multiCvr.slice(4)}`);
  await expect(page.getByTestId("cvr-msg")).toHaveText(
    `CVR-nummer ${multiCvr} har ${multi.length} enheder i smileydata, sorteret efter navn. Kædesider findes kun for CVR-numre med mindst 10 enheder.`,
  );
  await expect(page.getByTestId("chain-msg")).toHaveText("");
  const rows = page.getByTestId("cvr-units").getByTestId("unit");
  await expect(rows).toHaveCount(multi.length);
  const sorted = [...multi].sort((a, b) => a.name.localeCompare(b.name, "da") || a.id.localeCompare(b.id));
  for (const [i, u] of sorted.entries()) {
    const row = rows.nth(i);
    await expect(row).toHaveAttribute("data-unit-id", u.id);
    await expect(row.getByRole("heading", { level: 3 })).toHaveText(u.name);
    await expect(row.getByTestId("result")).toContainText(expectedResultText(u.r1, u.type));
    if (u.d1) await expect(row.getByTestId("result")).toContainText(isoToDk(u.d1));
    await expect(row.getByRole("link", { name: new RegExp(`^${u.pc} `) })).toHaveAttribute("href", `/postnummer/${u.pc}`);
    await expect(row.getByTestId("report-link")).toHaveAttribute("href", /^https:\/\/findsmiley\.dk\//);
  }
  await expect(page.getByTestId("cvr-units").getByTestId("source")).toContainText("Data hentet");
  // Only this site's static files, and never the typed number: the index file is named by its first two digits.
  expect(requested.filter((u) => u.includes(multiCvr) || !u.startsWith("http://localhost"))).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});

test("a CVR number with one unit, one with none, and a number too long for a CVR", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Kæde eller CVR-nummer");
  await field.fill(oneCvr);
  await expect(page.getByTestId("cvr-msg")).toHaveText(`CVR-nummer ${oneCvr} har 1 enhed i smileydata. Kædesider findes kun for CVR-numre med mindst 10 enheder.`);
  await expect(page.getByTestId("cvr-units").getByTestId("unit")).toHaveAttribute("data-unit-id", one[0].id);
  expect(all.has("99999999")).toBe(false);
  await field.fill("99999999");
  await expect(page.getByTestId("cvr-msg")).toContainText("CVR-nummer 99999999 har ingen enheder i Fødevarestyrelsens smileydata");
  await expect(page.getByTestId("cvr-units").getByTestId("unit")).toHaveCount(0);
  await field.fill("01234567");
  await expect(page.getByTestId("cvr-msg")).toContainText("CVR-nummer 01234567 har ingen enheder");
  await expect(page.getByTestId("load-error")).toHaveCount(0);
  await field.fill("123456789");
  await expect(page.getByTestId("cvr-units")).toHaveCount(0);
  await expect(page.getByTestId("chain-msg")).toHaveText("123456789 er ikke et CVR-nummer: et CVR-nummer har 8 cifre.");
});

test("a CVR whose only unit has no valid postcode says it exists but is not shown", async ({ page }) => {
  const entry = [...all].find(([, l]) => l.length < 10 && !valid(l));
  test.skip(!entry, "no such unit in this snapshot");
  const [cvr, refs] = entry!;
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill(cvr);
  await expect(page.getByTestId("cvr-msg")).toContainText(`CVR-nummer ${cvr} har ${refs.length === 1 ? "1 enhed" : `${refs.length} enheder`} i smileydata.`);
  await expect(page.getByTestId("cvr-msg")).toContainText("intet gyldigt postnummer i datasættet og vises ikke her");
});

test("at 1440px the rows in the home sidebar keep the stacked phone layout", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill(multiCvr);
  const row = page.getByTestId("cvr-units").getByTestId("unit").first();
  await expect(row).toBeVisible();
  const [info, block] = await Promise.all([row.locator(".info").boundingBox(), row.locator(".block-area").boundingBox()]);
  expect(block!.y).toBeGreaterThanOrEqual(info!.y + info!.height - 1);
  expect(Math.abs(block!.width - info!.width)).toBeLessThan(2);
});

test("axe: the CVR units in the home sidebar, light and dark, with no violations at all", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Kæde eller CVR-nummer").fill(multiCvr);
  await expect(page.getByTestId("cvr-units").getByTestId("unit").first()).toBeVisible();
  for (const scheme of ["light", "dark"] as const) {
    await page.emulateMedia({ colorScheme: scheme });
    const r = await new AxeBuilder({ page }).include('[data-testid="cvr-units"]').withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    expect(r.violations.map((v) => `${v.id}: ${v.nodes[0]?.target.join(" ")}`), scheme).toEqual([]);
  }
});
