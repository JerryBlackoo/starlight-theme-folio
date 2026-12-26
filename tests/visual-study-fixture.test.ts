import assert from "node:assert/strict";
import { test } from "node:test";
import {
  authoredStudyMindMap,
  studyVisualKind,
  visualPanelKinds,
} from "../src/lib/visual-study-fixture.ts";

test("explicit visual kinds and safe unknown/media fallback", () => {
  assert.deepEqual(visualPanelKinds.map(studyVisualKind), [
    "mindmap",
    "accordion",
    "rich-table",
    "media-hold",
    "unsupported",
  ]);
  for (const unknown of ["script", "iframe", "https://fixture.invalid", "custom-widget"]) {
    assert.equal(studyVisualKind(unknown), "unsupported");
  }
});

test("authored mindmap is a small local text-only document with stable node IDs", () => {
  type Node = typeof authoredStudyMindMap.root;
  const pending: Node[] = [authoredStudyMindMap.root];
  const ids = new Set<string>();
  while (pending.length) {
    const node = pending.pop()!;
    assert.ok(!ids.has(node.id));
    ids.add(node.id);
    assert.ok(node.topic.trim());
    assert.equal(node.hyperlink, undefined);
    assert.equal(node.image, undefined);
    assert.equal(node.code, undefined);
    pending.push(...(node.children ?? []));
  }
  assert.equal(ids.size, 7);
  assert.equal(authoredStudyMindMap.format, "folio-mindmap-v1");
});
