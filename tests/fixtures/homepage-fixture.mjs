import { fixture, pack } from "./archive-import-fixture.mjs";

/** Original test data, independent of all private producer/source material. */
export function homepageFixture(mode = "available") {
  const value = fixture({ version: "original-home-v1" });
  if (mode === "empty" || mode === "categories-only") {
    for (const [name, rows] of Object.entries(value.rows)) {
      if (mode !== "categories-only" || name !== "categories") rows.length = 0;
    }
    value.blobs.clear();
    return pack(value);
  }
  if (mode !== "available") throw new Error("Unknown homepage fixture mode");
  value.rows.categories.push(
    { id: "cat-tools", label: "Study tools", parentId: null },
    { id: "cat-empty", label: "Future notes", parentId: "cat-original" },
    { id: "cat-practice", label: "Practice", parentId: "cat-addition" }
  );
  const lesson = value.rows.documents.find(row => row.id === "doc-lesson");
  const right = value.rows.rights.find(row => row.id === "right-lesson");
  lesson.categoryIds = ["cat-original", "cat-addition", "cat-tools"];
  const sourceUrl = "https://original-import.example.invalid/home-second";
  value.rows.documents.push({
    ...lesson,
    id: "doc-home-second",
    title: "Original second practice",
    rightsId: "right-home-second",
    sourceUrl,
    categoryIds: ["cat-practice"],
  });
  value.rows.rights.push({
    ...right,
    id: "right-home-second",
    resourceId: "doc-home-second",
    sourceUrl,
    evidenceId: "proof-home-second",
  });
  const first = value.rows.occurrences[0];
  value.rows.occurrences.push(
    { ...first, id: "occ-home-repeat" },
    { ...first, id: "occ-home-second", documentId: "doc-home-second" }
  );
  return pack(value);
}
