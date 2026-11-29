import { test } from "node:test";
import assert from "node:assert/strict";
import { SECTION_IDS, adminPath, adminScreen, pathFromHash, personPath } from "@/lib/admin/routes";

test("every menu section has an address that leads back to it", () => {
  for (const s of SECTION_IDS) {
    const url = new URL(adminPath(s), "https://x");
    assert.deepEqual(adminScreen(url.pathname, url.searchParams), { section: s, part: "" }, s);
  }
});

test("a part of a section keeps its address", () => {
  const cases: [string, string][] = [
    ["releases:roadpro", "/admin/releases?app=roadpro"],
    ["activities:auto-draft", "/admin/activity?app=auto-draft"],
    ["settings:security", "/admin/settings/security"],
    ["toolkit:accounts", "/admin/toolkit/accounts"],
  ];
  for (const [id, path] of cases) {
    assert.equal(adminPath(id), path);
    const url = new URL(path, "https://x");
    const [section, part] = id.split(":");
    assert.deepEqual(adminScreen(url.pathname, url.searchParams), { section, part });
  }
});

test("old #tab links find their new address", () => {
  assert.equal(pathFromHash("#mail"), "/admin/email");
  assert.equal(pathFromHash("#roadpro"), "/admin/apps/roadpro");
  assert.equal(pathFromHash("#users"), "/admin/people");
  assert.equal(pathFromHash("#nothing"), null);
  assert.equal(pathFromHash(""), null);
});

test("a person's pages belong to People; unknown addresses are none", () => {
  assert.equal(personPath("u1", "files"), "/admin/people/u1/files");
  assert.deepEqual(adminScreen("/admin/people/u1/files"), { section: "users", part: "" });
  assert.deepEqual(adminScreen("/admin/"), { section: "overview", part: "" });
  assert.equal(adminScreen("/admin/nowhere"), null);
  assert.equal(adminScreen("/admin/usage/more"), null);
  assert.deepEqual(adminScreen("/admin/apps/roadpro/pcs"), { section: "roadpro", part: "" });
  assert.deepEqual(adminScreen("/admin/apps/toolkit/pcs"), { section: "toolkit", part: "" });
  assert.deepEqual(adminScreen("/admin/apps"), { section: "apps", part: "" });
  assert.deepEqual(adminScreen("/admin/pcs/abc"), { section: "pcs", part: "" });
  assert.deepEqual(adminScreen("/admin/releases/r1"), { section: "releases", part: "" });
  assert.deepEqual(adminScreen("/admin/broadcasts/b1"), { section: "releases", part: "" });
  assert.deepEqual(adminScreen("/admin/reviews/v1"), { section: "reviews", part: "" });
  assert.equal(adminScreen("/admin/downloads/x"), null);
  assert.equal(adminScreen("/admin/settings/a/b"), null);
  assert.equal(adminPath("nothing"), "/admin");
  assert.equal(adminPath("toolkit"), "/admin/apps/toolkit");
  assert.equal(adminPath("toolkit:pcs"), "/admin/apps/toolkit/pcs");
});
