import { SIGNED_IN_APP_NAV } from "@/components/nav/signedInAppNav";
import { guideFor } from "@/lib/mascots/guide";
import assert from "node:assert/strict";
import { test } from "node:test";

test("the most specific section wins", () => {
  assert.equal(guideFor("/newsStory/saved").title, "Stories you made");
  assert.equal(guideFor("/newsStory/abc").title, "Stories with their sources");
  assert.equal(guideFor("/chat/123").mascot, "dabba");
});

test("a shared prefix is not a match", () => {
  assert.equal(guideFor("/newsletters").mascot, "megha");
  assert.equal(guideFor("/newsroom").title, "Welcome to Newsly");
});

test("every signed-in menu entry has a hint", () => {
  for (const item of SIGNED_IN_APP_NAV) assert.ok(guideFor(item.href).hint, item.href);
});
