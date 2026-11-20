#!/usr/bin/env node
// Renders public/og.png (1200x630) from inline HTML. No figures on the image, so it never goes stale.
// The mark is the approved logo (docs/brand/A-mark.svg). Run after `npm run build`: the self-hosted Public Sans file
// is taken from out/ so the card uses the brand typeface; without a build it falls back to system-ui and says so.
import { chromium } from "@playwright/test";
import { readFile, readdir } from "node:fs/promises";

const markSvg = (await readFile("docs/brand/A-mark.svg", "utf8")).replace(/width="512" height="512"/, 'width="72" height="72"');

// Basic-latin Public Sans faces (400 and 700) as next/font wrote them into the built CSS, inlined as data URLs.
async function brandFontFace() {
  const faces = [];
  try {
    const cssDir = "out/_next/static/css";
    for (const f of await readdir(cssDir)) {
      const css = await readFile(`${cssDir}/${f}`, "utf8");
      for (const [block] of css.matchAll(/@font-face\{[^}]*\}/g)) {
        if (!/font-family:"?Public Sans"?;/.test(block) || !block.includes("u+00??")) continue;
        const weight = block.match(/font-weight:(\d+)/)?.[1];
        const url = block.match(/src:url\(([^)]+\.woff2)\)/)?.[1];
        if (!weight || !url) continue;
        const b64 = (await readFile(`out${url}`)).toString("base64");
        faces.push(`@font-face{font-family:'Public Sans';font-weight:${weight};src:url(data:font/woff2;base64,${b64}) format('woff2')}`);
      }
    }
  } catch {}
  if (!faces.length) console.warn("Public Sans not found in out/ (run npm run build first); using system-ui");
  return faces.join("");
}

const html = `<!doctype html><html><head><style>${await brandFontFace()}</style></head><body style="margin:0;width:1200px;height:630px;background:#f4f6f5;font-family:'Public Sans',system-ui,sans-serif;color:#16201f">
<div style="padding:64px 80px 72px;display:flex;flex-direction:column;height:100%;box-sizing:border-box">
 <div style="display:flex;align-items:center;gap:12px;font-size:44px;font-weight:700;margin-left:-7px">
  ${markSvg}
  Smileykortet</div>
 <div style="margin-top:64px;font-size:72px;line-height:1.1;font-weight:700;max-width:960px">Fødevarekontrol pr. postnummer, kæde og kantine</div>
 <div style="margin-top:auto;display:flex;gap:16px;align-items:center;font-size:28px;color:#4f5b59">
  <span style="display:inline-block;width:8px;height:56px;background:#0b5563"></span>
  Fødevarestyrelsens åbne smileydata. Den officielle kilde er findsmiley.dk.</div>
</div></body></html>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.evaluate(() => document.fonts.ready);
await p.screenshot({ path: "public/og.png" });
await b.close();
console.log("wrote public/og.png");
