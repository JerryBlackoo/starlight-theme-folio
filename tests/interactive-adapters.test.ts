import assert from "node:assert/strict";
import { test } from "node:test";
import { resolveInteractiveAdapter } from "../src/lib/interactive-adapters.ts";

test("dispatches only the explicit implemented kinds to fixed local fixtures", () => {
  for (const [kind, route] of [
    ["visual-study", "/fixtures/visual-study/"],
    ["word-atlas", "/fixtures/word-atlas/"],
    ["recitation", "/fixtures/recitation/"],
  ])
    assert.deepEqual(resolveInteractiveAdapter({ kind }), { status: "local", route });
});

test("observed lab routes are inert locators, not executable component destinations", () => {
  for (const source of ["index", ...[2, 3, 4, 5, 6, 7, 9, 10].map(n => `chapter-${n}`)]) {
    const locator = source === "index" ? "/lab/" : `/lab/${source}/`;
    assert.deepEqual(resolveInteractiveAdapter({ kind: "algorithm-lab", source }), {
      status: "reference-only",
      locator,
    });
  }
});

test("unknown, invalid, extra and arbitrary destinations remain unsupported", () => {
  for (const input of [
    null,
    [],
    "word-atlas",
    {},
    { kind: "constructor" },
    { kind: "__proto__" },
    { kind: "unregistered-synthetic-fixture" },
    { kind: "visual-study", url: "https://fixture.invalid/" },
    { kind: "algorithm-lab", source: "https://fixture.invalid/" },
    { kind: "algorithm-lab", source: "chapter-8" },
    { kind: "algorithm-lab", source: "index", html: "<script>fixture</script>" },
  ])
    assert.deepEqual(resolveInteractiveAdapter(input), { status: "unsupported" });
});

test("does not invoke accessor declarations", () => {
  let accessed = false;
  const input = {
    get kind() {
      accessed = true;
      return "visual-study";
    },
  };
  assert.deepEqual(resolveInteractiveAdapter(input), { status: "unsupported" });
  assert.equal(accessed, false);
});
