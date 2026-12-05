import { test } from "node:test";
import assert from "node:assert/strict";
import { GUIDES } from "@/lib/content/guides";
import { TOOLS } from "@/lib/geo/tools";
import { GRID_PAGES } from "@/lib/geo/gridPages";
import { allSystems, codeLabel } from "@/lib/geo/epsgCatalog";
import { isIndexedSystem } from "@/lib/geo/indexedSystems";
import { DESCRIPTION_MAX, TITLE_MAX, epsgDescription, gridSearchDescription, gridSearchTitle } from "@/lib/geo/epsgPageText";

// Google shows about 60 characters of a title and 155 of a description; longer ones are cut off
// mid-word in search results. Titles over 42 characters are used as they are (no brand added).
const shown = (t: string | { absolute: string }) => (typeof t === "string" ? `${t} | Excel to KML` : t.absolute);

test("guide titles and descriptions fit in search results", () => {
  for (const g of GUIDES) {
    assert.ok(g.title.length <= TITLE_MAX, `${g.slug}: title is ${g.title.length} characters`);
    assert.ok(g.description.length <= DESCRIPTION_MAX, `${g.slug}: description is ${g.description.length} characters`);
  }
});

test("free tool titles and descriptions fit in search results", () => {
  for (const t of TOOLS) {
    assert.ok(t.title.length <= TITLE_MAX, `${t.slug}: title is ${t.title.length} characters`);
    assert.ok(t.description.length <= DESCRIPTION_MAX, `${t.slug}: description is ${t.description.length} characters`);
  }
});

test("grid page titles fit, and keep the EPSG code where there is room", () => {
  const utm = gridSearchTitle("UTM Zone 43N", "EPSG:32643");
  assert.equal(shown(utm.title), "UTM Zone 43N to KML Converter (EPSG:32643) | Excel to KML");
  for (const g of GRID_PAGES) {
    const { title } = gridSearchTitle(g.name, `EPSG:${g.code}`);
    assert.ok(shown(title).length <= TITLE_MAX, `${g.slug}: "${shown(title)}"`);
    assert.ok(gridSearchDescription(g.name, `EPSG:${g.code}`).length <= DESCRIPTION_MAX, g.slug);
  }
  for (const s of allSystems().filter(isIndexedSystem)) {
    const { title } = gridSearchTitle(s.name, codeLabel(s.code));
    assert.ok(shown(title).length <= TITLE_MAX, `EPSG:${s.code}: "${shown(title)}"`);
    assert.ok(epsgDescription(s).length <= DESCRIPTION_MAX, `EPSG:${s.code} description`);
  }
});

test("area names use the degree sign", () => {
  assert.ok(allSystems().every((s) => !/\d~/.test(s.area)));
});
