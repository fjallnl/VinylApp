// Run with: npx tsx --test tests/
import { test } from "node:test";
import assert from "node:assert/strict";
import { composeDisplayName } from "../src/lib/user-name";

test("composeDisplayName joins the parts in order", () => {
  assert.equal(composeDisplayName({ firstName: "Jan", middleName: "van", lastName: "Dijk" }), "Jan van Dijk");
});

test("composeDisplayName skips empty parts", () => {
  assert.equal(composeDisplayName({ firstName: " Jan ", middleName: null, lastName: "" }), "Jan");
});

test("composeDisplayName returns null when all parts are empty", () => {
  assert.equal(composeDisplayName({ firstName: null, middleName: " ", lastName: null }), null);
});
