/** Original study prompts only. No reference-site text, exam answers or recorded audio. */
export const recitationSamples = [
  {
    id: "cooperation",
    title: "合作与责任（自创论述）",
    sentences: [
      "在共同学习中，每个人都可以承担适合自己的任务。",
      "交流意见有助于发现问题，明确责任有助于落实行动。",
      "完成之后应回顾过程，并用具体的改进计划继续实践。",
    ],
  },
  {
    id: "learning",
    title: "学习与反思（自创论述）",
    sentences: [
      "复习应先整理自己理解过的概念，再尝试独立表达。",
      "遇到不同意见时，可以说明依据并提出需要确认的问题。",
      "下一次练习时，根据记录进行调整，形成持续改进的习惯。",
    ],
  },
] as const;

export const recitationRates = [0.8, 1, 1.2] as const;
export type RecitationRate = (typeof recitationRates)[number];
export type RecitationId = (typeof recitationSamples)[number]["id"];
export type RecitationState = Readonly<{ id: RecitationId; index: number; rate: RecitationRate }>;

export function defaultRecitationState(): RecitationState {
  return { id: "cooperation", index: 0, rate: 1 };
}

export function currentRecitation(state: RecitationState) {
  return recitationSamples.find(sample => sample.id === state.id) ?? recitationSamples[0];
}

export function moveRecitation(state: RecitationState, offset: number): RecitationState {
  const limit = currentRecitation(state).sentences.length - 1;
  const next = Number.isFinite(offset) ? Math.trunc(offset) : 0;
  return { ...state, index: Math.max(0, Math.min(limit, state.index + next)) };
}

export function restoreRecitation(raw: string | null): RecitationState {
  if (!raw) return defaultRecitationState();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return defaultRecitationState();
    const row = value as Record<string, unknown>;
    const sample = recitationSamples.find(item => item.id === row.id) ?? recitationSamples[0];
    const rate = recitationRates.find(item => item === row.rate) ?? 1;
    const index =
      typeof row.index === "number" && Number.isFinite(row.index)
        ? Math.max(0, Math.min(sample.sentences.length - 1, Math.trunc(row.index)))
        : 0;
    return { id: sample.id, index, rate };
  } catch {
    return defaultRecitationState();
  }
}

/** Browser-native only. Do not let the browser choose a default remote voice. */
export function chooseLocalChineseVoice<T extends { lang: string; localService: boolean }>(
  voices: readonly T[]
): T | undefined {
  return voices.find(voice => voice.localService === true && /^zh(?:[-_]|$)/i.test(voice.lang));
}
