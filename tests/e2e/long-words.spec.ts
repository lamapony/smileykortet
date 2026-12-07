// A chain's heading is its units' most common first words, so it can hold one long Danish word
// ("Universitetshospital", "Diakonissestiftelsens"). At 320 px (WCAG 1.4.10 reflow) such a word must wrap
// inside the heading instead of widening the page.
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

type Chain = { cvr: string; names: { name: string }[] };

const longestWord = (c: Chain) => Math.max(...c.names.flatMap((n) => n.name.split(/\s+/)).map((w) => w.length));
// Every chain whose heading has a word of 13+ letters (97 of 297 in the 18.11.2026 data, incl. capitals such as
// MUNKEKÆRSKOLEN), not a fixed list, so a data refresh keeps testing the worst cases.
const longWordChains = readData<Chain[]>("chains.json").filter((c) => longestWord(c) >= 13);

test("chain pages with a long word in the heading do not scroll sideways at 320px", async ({ page }) => {
  test.setTimeout(90_000);
  expect(longWordChains.length).toBeGreaterThan(0);
  await page.setViewportSize({ width: 320, height: 740 });
  const wide: string[] = [];
  for (const c of longWordChains) {
    await page.goto(`/kaede/${c.cvr}`, { waitUntil: "domcontentloaded" });
    const m = await page.evaluate(() => ({
      page: document.documentElement.scrollWidth,
      h1: Math.ceil(document.querySelector("main h1")!.getBoundingClientRect().right),
    }));
    if (m.page > 320 || m.h1 > 320) wide.push(`/kaede/${c.cvr}: page ${m.page}px, h1 ends at ${m.h1}px`);
  }
  expect(wide).toEqual([]);
});
