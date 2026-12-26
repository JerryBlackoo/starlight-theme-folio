/** The visual fixtures below are self-authored, closed types. No dynamic HTML/component imports. */
import type { MindMapDocument } from "starlight-theme-folio/lib/mindmap/types.ts";

export type StudyVisualKind = "mindmap" | "accordion" | "rich-table" | "media-hold" | "unsupported";

/** An unknown renderer name is never executed; a media reference is a hold, not an embed. */
export function studyVisualKind(kind: string): StudyVisualKind {
  switch (kind) {
    case "mindmap":
    case "accordion":
    case "rich-table":
      return kind;
    case "media":
      return "media-hold";
    default:
      return "unsupported";
  }
}

export const visualPanelKinds = [
  "mindmap",
  "accordion",
  "rich-table",
  "media",
  "unknown-widget",
] as const;

/** An original local-only graph, without links, image URLs or embedded code. */
export const authoredStudyMindMap: MindMapDocument = {
  format: "folio-mindmap-v1",
  id: "fixture-study-cycle",
  title: "学习流程",
  structure: "logic-right",
  theme: "auto",
  root: {
    id: "study",
    topic: "学习流程",
    children: [
      { id: "read", topic: "理解", children: [{ id: "read-notes", topic: "整理要点" }] },
      { id: "try", topic: "练习", children: [{ id: "try-example", topic: "自创示例" }] },
      { id: "review", topic: "复盘", children: [{ id: "review-notes", topic: "记录问题" }] },
    ],
  },
};
