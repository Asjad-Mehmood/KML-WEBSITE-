import { test } from "node:test";
import assert from "node:assert/strict";
import { isFiltered, peopleHref, peopleQuery } from "@/lib/admin/queries/peopleFilter";

test("the list's filters come from the address, and odd values are dropped", () => {
  const q = peopleQuery({ email: "waiting", kind: "nope", active: "-90", joined: "abc", page: "3", sort: "name" });
  assert.equal(q.filter.email, "waiting");
  assert.equal(q.filter.kind, undefined);
  assert.equal(q.filter.active, -90);
  assert.equal(q.filter.joined, undefined);
  assert.equal(q.page, 3);
  assert.equal(q.sort, "name");
  assert.equal(peopleQuery({ page: "-2" }).page, 1);
  assert.equal(peopleQuery({}).sort, "newest");
});

test("the filters go back into the address the same way", () => {
  const q = peopleQuery(new URLSearchParams("q=ali&app=roadpro&sort=active&page=2"));
  assert.equal(peopleHref(q.raw), "/admin/people?q=ali&app=roadpro&sort=active");
  assert.equal(peopleHref(q.raw, 2), "/admin/people?q=ali&app=roadpro&sort=active&page=2");
  assert.equal(peopleHref({}), "/admin/people");
  assert.ok(isFiltered(q.raw));
  assert.ok(!isFiltered(peopleQuery({ sort: "name" }).raw));
});
