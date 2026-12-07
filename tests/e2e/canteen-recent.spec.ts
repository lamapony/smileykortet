import { readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { expectedResultText, isoToDk, readData, type RawInspection } from "./helpers";

type ExpectedCanteen = {
  id: string;
  name: string;
  postcode: string;
  city: string;
  r1: number;
  d1: string;
  url: string;
  type: string;
  earlier: RawInspection[];
};

/** Committed canteens whose latest result (r1) is 2, 3 or 4 within 30 days up to fetchDate, straight from data/units. */
function expectedRecentCanteens(): ExpectedCanteen[] {
  const fetchDate = readData<{ fetchDate: string }>("manifest.json").fetchDate;
  const industries = readData<Record<string, { type: string }>>("industries.json");
  const from = new Date(`${fetchDate}T00:00:00Z`);
  from.setUTCDate(from.getUTCDate() - 30);
  const fromIso = from.toISOString().slice(0, 10);
  const out: ExpectedCanteen[] = [];

  for (const f of readdirSync(path.resolve(__dirname, "../../data/units")).filter((x) => x.endsWith(".json"))) {
    const shard = readData<{ fields: string[]; rows: (string | number | null)[][] }>(`units/${f}`);
    const at = (k: string) => shard.fields.indexOf(k);
    for (const r of shard.rows) {
      const name = String(r[at("name")]);
      const industryCode = String(r[at("industryCode")]);
      if (/^EE\.46\.17/.test(industryCode) || !/kantine/i.test(name)) continue;
      const r1 = r[at("r1")] as number | null;
      const d1 = r[at("d1")] as string | null;
      if (r1 == null || r1 === 1 || !d1 || d1 <= fromIso || d1 > fetchDate) continue;
      out.push({
        id: String(r[at("id")]),
        name,
        postcode: String(r[at("postcode")]),
        city: String(r[at("city")]),
        r1,
        d1,
        url: String(r[at("url")]),
        type: industries[industryCode]?.type ?? "",
        earlier: [2, 3, 4]
          .map((i) => ({ r: r[at(`r${i}`)] as number | null, d: r[at(`d${i}`)] as string | null }))
          .filter((x) => x.r != null || x.d != null),
      });
    }
  }
  return out.sort((a, b) => b.d1.localeCompare(a.d1) || a.postcode.localeCompare(b.postcode) || a.name.localeCompare(b.name, "da"));
}

test("canteen page: 30-day remarks match data/units (order, wording, postcode link, report link and earlier results)", async ({ page }) => {
  const expected = expectedRecentCanteens();
  expect(expected.length).toBeGreaterThan(0);

  await page.goto("/kantiner");
  const section = page.getByTestId("canteen-recent");
  await expect(section.getByRole("heading", { level: 2 })).toHaveText("Anmærkninger de seneste 30 dage");
  await expect(section.locator('[data-figure="recent"]')).toHaveText(expected.length.toLocaleString("da-DK"));
  await expect(section.getByTestId("source")).toContainText("enheder med kantine i navnet");

  const rows = section.getByTestId("unit");
  await expect(rows).toHaveCount(expected.length);
  const ids = await rows.evaluateAll((els) => els.map((e) => e.getAttribute("data-unit-id")!));
  expect(ids).toEqual(expected.map((u) => u.id));

  for (let i = 0; i < expected.length; i++) {
    const u = expected[i];
    const row = rows.nth(i);
    await expect(row.locator('[data-figure="result"]')).toHaveText(expectedResultText(u.r1, u.type));
    await expect(row.locator('[data-figure="date"]')).toHaveText(isoToDk(u.d1));
    await expect(row.getByTestId("report-link")).toHaveAttribute("href", u.url);
    if (/^\d{4}$/.test(u.postcode)) {
      await expect(row.getByTestId("postcode-link")).toHaveAttribute("href", `/postnummer/${u.postcode}`);
      await expect(row.getByTestId("postcode-link")).toHaveText(`${u.postcode} ${u.city}`);
    }
    const toggle = row.locator("details.more > summary");
    if (u.earlier.length === 0) {
      await expect(toggle).toHaveCount(0);
    } else {
      await expect(toggle).toHaveText(`Tidligere kontroller (${u.earlier.length})`);
    }
  }

  // Opening earlier results on the first row with history never moves its toggle.
  const withHistory = expected.findIndex((u) => u.earlier.length > 0);
  expect(withHistory).toBeGreaterThanOrEqual(0);
  const historyRow = rows.nth(withHistory);
  const firstToggle = historyRow.locator("details.more > summary");
  const offset = () =>
    firstToggle.evaluate((el) => {
      const t = el.getBoundingClientRect();
      const r = el.closest("li.row")!.getBoundingClientRect();
      return [t.left - r.left, t.top - r.top];
    });
  const before = await offset();
  await firstToggle.click();
  await expect(historyRow.getByRole("list", { name: "Tidligere kontroller" }).locator("li")).toHaveText(
    expected[withHistory].earlier.map((e) => `${e.d ? isoToDk(e.d) : "Ingen dato"}: ${expectedResultText(e.r, expected[withHistory].type)}`),
  );
  expect(await offset()).toEqual(before);
});
