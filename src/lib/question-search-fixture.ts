import { buildQuestionSearchIndex, type QuestionSearchSource } from "./question-search.ts";

const common = {
  documentId: "fixture-question-bank",
  sourceVersion: "fixture-revision-1",
  sourceProvided: true,
  origin: "self-authored-fixture",
  searchAllowed: true,
  options: [],
  paper: "Synthetic practice",
} as const;

/** New authored examples only. Years are synthetic filter values, never real exam attribution. */
export const questionSearchFixture: readonly QuestionSearchSource[] = [
  {
    ...common,
    questionId: "fixture-expanded",
    occurrenceId: "expanded-one",
    prompt: "二次函数：观察展开式 x^2 - 1，指出常数项。",
    latex: ["x^2 - 1"],
    subject: "数学",
    year: 2026,
    questionType: "填空",
    knowledgePointIds: ["二次函数", "polynomial"],
  },
  {
    ...common,
    questionId: "fixture-factored",
    occurrenceId: "factored-one",
    prompt: "函数因式：观察 (x-1)(x+1)，写出两个因式。",
    latex: ["(x-1)(x+1)"],
    subject: "数学",
    year: 2027,
    questionType: "简答",
    knowledgePointIds: ["因式分解", "polynomial"],
  },
  {
    ...common,
    questionId: "fixture-linked-list",
    occurrenceId: "linked-list-one",
    prompt: "链表：从表头开始访问第一个结点，需要额外遍历吗？",
    latex: [],
    subject: "计算机",
    year: null,
    questionType: "简答",
    knowledgePointIds: ["链表", "data-structures"],
  },
];

export const questionFixtureIndex = buildQuestionSearchIndex(questionSearchFixture);
