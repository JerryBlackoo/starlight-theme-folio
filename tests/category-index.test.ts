import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getAllCategoryPaths,
  getTopLevelCategories,
  resolveCategoryFromId,
} from "../packages/starlight-theme-folio/lib/categories.ts";

test("category cards reject root labels that share a normalized route", () => {
  const tree = [{ path: "Exam Notes" }, { path: "exam_notes" }];
  assert.throws(
    () => getTopLevelCategories(tree),
    /Duplicate category route "exam-notes" from "Exam Notes" and "exam_notes"/
  );
});

test("static category routes reject duplicate normalized siblings", () => {
  const tree = [
    {
      path: "Practice",
      children: [{ path: "Data Structures" }, { path: "data_structures" }],
    },
  ];
  assert.throws(
    () => getAllCategoryPaths(tree),
    /Duplicate category route "practice\/data-structures"/
  );

  tree[0].children[1].path = "algorithms";
  assert.deepEqual(getAllCategoryPaths(tree), [
    "practice",
    "practice/data-structures",
    "practice/algorithms",
  ]);
});

test("the same local slug can be used under distinct category roots", () => {
  const tree = [
    { path: "Review", children: [{ path: "Examples" }] },
    { path: "Practice", children: [{ path: "examples" }] },
  ];
  assert.deepEqual(getAllCategoryPaths(tree), [
    "review",
    "review/examples",
    "practice",
    "practice/examples",
  ]);
  assert.equal(resolveCategoryFromId(tree, "practice/examples/sample").path, "practice/examples");
});
