#!/usr/bin/env node
// Design-loop helper: screenshots key pages at 375, 768 and 1440 px into .orchestra/shots/<tag>/ (gitignored) and reports
// horizontal overflow and visible tap targets smaller than 44 px. Needs a built out/. Usage: node scripts/screenshots.mjs <tag>
import { chromium } from "@playwright/test";
import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";

const tag = process.argv[2] ?? "latest";
const PORT = Number(process.env.SHOTS_PORT ?? 3187);
const server = spawn("node", ["scripts/serve-out.mjs", String(PORT)], { stdio: "ignore" });
await new Promise((r) => setTimeout(r, 800));
const pages = [
  ["home", "/"],
  ["home-aarhus", "/"], // types "Aarhus" (suggestions); since round 2 a chosen postcode opens its page
  ["postnummer-2200", "/postnummer/2200"],
  ["kaeder", "/kaeder"],
  ["kaede", "/kaede/35954716"],
  ["kantiner", "/kantiner"],
  ["seneste", "/seneste"],
  ["metode", "/metode"],
  ["404", "/findes-ikke"],
];
const dir = `.orchestra/shots/${tag}`;
await mkdir(dir, { recursive: true });
const browser = await chromium.launch();
for (const width of [375, 768, 1440]) {
  for (const [name, path] of pages) {
    const page = await browser.newPage({ viewport: { width, height: width === 375 ? 812 : width === 768 ? 1024 : 900 } });
    await page.goto(`http://localhost:${PORT}${path}`);
    await page.waitForLoadState("networkidle");
    if (name === "home-aarhus") {
      await page.getByLabel("Postnummer eller by").fill("Aarhus");
      await page.getByTestId("pc-suggestions").waitFor();
    }
    await page.waitForTimeout(300);
    const report = await page.evaluate(() => {
      const overflow = document.documentElement.scrollWidth - window.innerWidth;
      const small = [...document.querySelectorAll("a, button, input, select, summary")]
        .filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.height > 0 && r.height < 44 && !el.closest(".sr-only");
        })
        .slice(0, 5)
        .map((el) => `${el.tagName.toLowerCase()} "${(el.textContent ?? "").trim().slice(0, 30)}" ${Math.round(el.getBoundingClientRect().height)}px`);
      return { overflow, small };
    });
    console.log(`${width} ${name}: overflow ${report.overflow}px; small targets: ${report.small.join("; ") || "none"}`);
    await page.screenshot({ path: `${dir}/${name}-${width}.png`, fullPage: true });
    await page.screenshot({ path: `${dir}/${name}-${width}-fold.png` });
    if (name === "postnummer-2200") {
      await page.locator('[data-testid="unit"]').first().scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${dir}/${name}-${width}-list.png` });
    }
    await page.close();
  }
}
await browser.close();
server.kill();
