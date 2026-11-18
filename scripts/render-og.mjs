#!/usr/bin/env node
// Renders public/og.png (1200x630) from inline HTML. No figures on the image, so it never goes stale.
import { chromium } from "@playwright/test";
const html = `<!doctype html><html><body style="margin:0;width:1200px;height:630px;background:#f4f6f5;font-family:'Public Sans',system-ui,sans-serif;color:#16201f">
<div style="padding:72px 80px;display:flex;flex-direction:column;height:100%;box-sizing:border-box">
 <div style="display:flex;align-items:center;gap:20px;font-size:44px;font-weight:700">
  <svg width="64" height="64" viewBox="0 0 24 24"><rect x="1" y="1" width="10" height="10" rx="2" fill="#0b5563"/><rect x="13" y="1" width="10" height="10" rx="2" fill="none" stroke="#16201f" stroke-width="1.6"/><rect x="1" y="13" width="10" height="10" rx="2" fill="none" stroke="#16201f" stroke-width="1.6"/><rect x="13" y="13" width="10" height="10" rx="2" fill="none" stroke="#16201f" stroke-width="1.6"/></svg>
  Smileykortet</div>
 <div style="margin-top:72px;font-size:72px;line-height:1.1;font-weight:700;max-width:960px">Fødevarekontrol pr. postnummer, kæde og kantine</div>
 <div style="margin-top:auto;display:flex;gap:16px;align-items:center;font-size:28px;color:#4f5b59">
  <span style="display:inline-block;width:8px;height:56px;background:#0b5563"></span>
  Fødevarestyrelsens åbne smileydata. Den officielle kilde er findsmiley.dk.</div>
</div></body></html>`;
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
await p.setContent(html);
await p.screenshot({ path: "public/og.png" });
await b.close();
console.log("wrote public/og.png");
