// @vitest-environment jsdom
// UnitList itself (not only latestGate): select A, then B; B answers first; a late success or failure for A must not
// change B's list. Real React, real client shards, fetch replaced by hand-resolved promises.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import { act, createElement, type ComponentType } from "react";
import { createRoot, type Root } from "react-dom/client";
import { snapshotId } from "@/lib/smiley-core.mjs";
import type { ClientShard } from "@/lib/types";

const V = snapshotId(JSON.parse(readFileSync(path.resolve(__dirname, "../../data/manifest.json"), "utf8")));
const shard = (pc: string) => readFileSync(path.resolve(__dirname, `../../public/data/${V}/pc/${pc}.json`), "utf8");
const idsOf = (pc: string) => new Set((JSON.parse(shard(pc)) as ClientShard).rows.map((r) => String(r[0])));

type Pending = { url: string; ok: (body: string) => void; fail: (status: number) => void; drop: () => void };
let pending: Pending[] = [];
let UnitList: ComponentType<{ src: string; kind: "shard"; total: number }>;

beforeAll(async () => {
  (globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  vi.stubEnv("NEXT_PUBLIC_DATA_VERSION", V);
  ({ UnitList } = await import("@/components/UnitList"));
});

afterEach(() => {
  vi.unstubAllGlobals();
  pending = [];
});

function mockFetch() {
  vi.stubGlobal("fetch", (url: string) =>
    new Promise<Response>((resolve, reject) => {
      pending.push({
        url,
        ok: (body) => resolve(new Response(body, { status: 200, headers: { "content-type": "application/json" } })),
        fail: (status) => resolve(new Response("", { status })),
        drop: () => reject(new TypeError("Failed to fetch")),
      });
    }),
  );
}

const flush = () => act(async () => { await new Promise((r) => setTimeout(r, 0)); });
const shownIds = (el: HTMLElement) => [...el.querySelectorAll("[data-unit-id]")].map((e) => e.getAttribute("data-unit-id")!);

async function selectAThenB(): Promise<{ el: HTMLElement; root: Root; a: Pending; b: Pending }> {
  mockFetch();
  const el = document.createElement("div");
  document.body.append(el);
  const root = createRoot(el);
  await act(async () => root.render(createElement(UnitList, { src: "/data/pc/1051.json", kind: "shard", total: 1 })));
  await act(async () => root.render(createElement(UnitList, { src: "/data/pc/2200.json", kind: "shard", total: 1 })));
  const [a, b] = pending;
  expect(a.url).toBe(`/data/${V}/pc/1051.json`);
  expect(b.url).toBe(`/data/${V}/pc/2200.json`);
  b.ok(shard("2200"));
  await flush();
  return { el, root, a, b };
}

function expectListOf2200(el: HTMLElement) {
  const ids = shownIds(el);
  const b = idsOf("2200");
  expect(ids.length).toBeGreaterThan(0);
  for (const id of ids) expect(b.has(id), `unit ${id} is not in 2200`).toBe(true);
  expect(el.querySelector('[data-testid="load-error"]')).toBeNull();
}

describe("UnitList: a late response for an earlier source never changes the newer list", () => {
  it("late success for A after B is shown", async () => {
    const { el, root, a } = await selectAThenB();
    expectListOf2200(el);
    a.ok(shard("1051"));
    await flush();
    expectListOf2200(el);
    await act(async () => root.unmount());
  });

  it("late HTTP failure or network failure for A after B is shown", async () => {
    for (const late of [(a: Pending) => a.fail(503), (a: Pending) => a.fail(404), (a: Pending) => a.drop()]) {
      const { el, root, a } = await selectAThenB();
      late(a);
      await flush();
      expectListOf2200(el);
      await act(async () => root.unmount());
      pending = [];
    }
  });

  it("a 404 for the current source says the data was updated and offers a reload", async () => {
    mockFetch();
    const el = document.createElement("div");
    const root = createRoot(el);
    await act(async () => root.render(createElement(UnitList, { src: "/data/pc/2200.json", kind: "shard", total: 1 })));
    pending[0].fail(404);
    await flush();
    const box = el.querySelector('[data-testid="load-error"]')!;
    expect(box.getAttribute("data-failure")).toBe("gone");
    expect(box.textContent).toContain("Data er blevet opdateret");
    expect(shownIds(el)).toEqual([]);
    await act(async () => root.unmount());
  });
});

describe("UnitList: industry filter", () => {
  it("narrows the loaded list to one Smileybranche, counts in the options, reset on 'Alle brancher'", async () => {
    mockFetch();
    const el = document.createElement("div");
    document.body.append(el);
    const root = createRoot(el);
    await act(async () => root.render(createElement(UnitList, { src: "/data/pc/2200.json", kind: "shard", total: 1 })));
    pending[0].ok(shard("2200"));
    await flush();

    const select = el.querySelector<HTMLSelectElement>('[data-testid="industry"]')!;
    expect(select.disabled).toBe(false);
    const parsed = JSON.parse(shard("2200")) as ClientShard;
    const total = parsed.rows.length;
    expect(select.options[0].value).toBe("");
    expect(select.options[0].textContent).toContain(`(${total.toLocaleString("da-DK")})`);
    const counts = [...select.options].slice(1).map((o) => Number(/\(([\d.]+)\)$/.exec(o.textContent!)![1].replace(/\./g, "")));
    expect(counts.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(total);
    expect([...counts].sort((a, b) => b - a)).toEqual(counts);

    const pick = select.options[1];
    const want = counts[0];
    await act(async () => {
      select.value = pick.value;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    const status = el.querySelector('[data-testid="list-status"]')!.textContent!;
    expect(status).toContain(`af ${want.toLocaleString("da-DK")} enheder i branchen ${pick.value}`);
    expect(shownIds(el).length).toBe(Math.min(25, want));

    await act(async () => {
      select.value = "";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });
    expect(el.querySelector('[data-testid="list-status"]')!.textContent).toContain(`af ${total.toLocaleString("da-DK")} enheder,`);
    await act(async () => root.unmount());
  });
});
