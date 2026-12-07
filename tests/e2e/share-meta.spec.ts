import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { readData } from "./helpers";

// Reads the static export itself (npm run build writes out/ before e2e), so every one of the ~1,260 pages is checked.
const OUT = path.resolve(__dirname, "../../out");

function htmlFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === "_next" || e.name === "data" ? [] : htmlFiles(p);
    return e.name.endsWith(".html") ? [p] : [];
  });
}

function tags(html: string) {
  const meta = (attr: "name" | "property", key: string) => new RegExp(`<meta ${attr}="${key}" content="([^"]*)"`).exec(html)?.[1] ?? null;
  return {
    title: /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? null,
    description: meta("name", "description"),
    canonical: /<link rel="canonical" href="([^"]*)"/.exec(html)?.[1] ?? null,
    ogTitle: meta("property", "og:title"),
    ogDescription: meta("property", "og:description"),
    ogUrl: meta("property", "og:url"),
    ogImage: meta("property", "og:image"),
    twTitle: meta("name", "twitter:title"),
    twDescription: meta("name", "twitter:description"),
    twImage: meta("name", "twitter:image"),
  };
}

test("every shared page link previews its own title and description on Open Graph and Twitter/X", () => {
  const files = htmlFiles(OUT);
  const pages = files.filter((f) => path.basename(f) !== "404.html");
  expect(pages.length).toBeGreaterThan(1000);
  const generic: string[] = [];
  for (const f of pages) {
    const rel = path.relative(OUT, f);
    const t = tags(readFileSync(f, "utf8"));
    expect(t.canonical, rel).not.toBeNull();
    expect(t.ogUrl, rel).toBe(t.canonical);
    expect(t.twTitle, rel).toBe(t.ogTitle);
    expect(t.description, rel).not.toBeNull();
    expect(t.ogDescription, rel).toBe(t.description);
    expect(t.twDescription, rel).toBe(t.description);
    expect(t.ogImage, rel).toMatch(/\/og\.png$/);
    expect(t.twImage, rel).toMatch(/\/og\.png$/);
    // The share title is the page's own title (the <title> minus the "| Smileykortet" suffix), never the bare site name.
    expect(t.title?.replace(/ \| Smileykortet$/, ""), rel).toBe(t.ogTitle);
    if (t.twTitle === "Smileykortet") generic.push(rel);
  }
  expect(generic, "pages whose Twitter/X card says only 'Smileykortet'").toEqual([]);
});

test("a postcode and a chain link preview their own place and CVR", () => {
  const [pc] = readData<{ postcode: string; city: string }[]>("postcodes.json");
  const [chain] = readData<{ cvr: string }[]>("chains.json");
  const p = tags(readFileSync(path.join(OUT, "postnummer", `${pc.postcode}.html`), "utf8"));
  expect(p.twTitle).toBe(`Smiley og fødevarekontrol i ${pc.postcode} ${pc.city}`);
  expect(p.twDescription).toContain(`${pc.postcode} ${pc.city}`);
  expect(p.canonical).toMatch(new RegExp(`/postnummer/${pc.postcode}$`));
  const c = tags(readFileSync(path.join(OUT, "kaede", `${chain.cvr}.html`), "utf8"));
  expect(c.twTitle).toContain(`CVR ${chain.cvr}`);
  expect(c.twDescription).toContain(`CVR ${chain.cvr}`);
});

test("the 404 page claims no canonical URL, so a missing address is never declared a copy of the home page", () => {
  const t = tags(readFileSync(path.join(OUT, "404.html"), "utf8"));
  expect(t.canonical).toBeNull();
  expect(t.ogUrl).toBeNull();
  expect(t.ogImage).toMatch(/\/og\.png$/);
});

test("the 404 page names itself, so a dead link never reads as the home page in the tab, history or a shared preview", () => {
  const t = tags(readFileSync(path.join(OUT, "404.html"), "utf8"));
  const home = tags(readFileSync(path.join(OUT, "index.html"), "utf8"));
  expect(t.title).toBe("Siden findes ikke | Smileykortet");
  expect(t.ogTitle).toBe("Siden findes ikke");
  expect(t.twTitle).toBe("Siden findes ikke");
  expect(t.description).not.toBe(home.description);
  expect(t.ogDescription).toBe(t.description);
  expect(t.twDescription).toBe(t.description);
});
