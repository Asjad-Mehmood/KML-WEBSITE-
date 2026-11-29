import { test } from "node:test";
import assert from "node:assert/strict";
import { allSystems, systemByCode } from "@/lib/geo/epsgCatalog";
import { isIndexedSystem } from "@/lib/geo/indexedSystems";
import { systemEntries } from "@/lib/content/sitemaps";
import { POPULAR_SYSTEMS } from "@/lib/geo/heroSystems";

const sys = (code: number) => {
  const s = systemByCode(code);
  assert.ok(s, `EPSG:${code} is in the catalogue`);
  return s;
};

test("the systems people search for are indexed", () => {
  for (const code of [32633, 32643, 32759, 26917, 6339, 25832, 31983, 23031, 28355, 7855]) {
    assert.ok(isIndexedSystem(sys(code)), `EPSG:${code} ${sys(code).name}`);
  }
  for (const p of POPULAR_SYSTEMS) if (systemByCode(p.code)) assert.ok(isIndexedSystem(sys(p.code)), p.name);
});

test("old and local variants are not indexed", () => {
  for (const code of [32233, 32433, 8024, 3089]) {
    assert.equal(isIndexedSystem(sys(code)), false, `EPSG:${code} ${sys(code).name}`);
  }
});

test("only a few hundred of the 5,800 system pages are in the sitemap", () => {
  const n = systemEntries().length;
  assert.ok(allSystems().length > 5000);
  assert.ok(n > 150 && n < 400, `${n} entries`);
  for (const e of systemEntries()) assert.ok(isIndexedSystem(sys(Number(e.path.split("/").pop()))), e.path);
});
