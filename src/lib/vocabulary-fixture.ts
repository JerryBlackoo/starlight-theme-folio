/** F-034: original sample vocabulary only, local manual progress (not a memory algorithm). */
export type Rating = "known" | "again";
export type BookId = "core" | "practice";
export type GoalDays = 3 | 7 | 14 | 30;

export type Word = Readonly<{
  id: string;
  book: BookId;
  word: string;
  meaning: string;
  example: string;
}>;

export const studyGoals = [
  { days: 3, minutes: 120 },
  { days: 7, minutes: 60 },
  { days: 14, minutes: 40 },
  { days: 30, minutes: 20 },
] as const;

export const fixtureWords: readonly Word[] = [
  {
    id: "core-lantern",
    book: "core",
    word: "lantern",
    meaning: "手提灯，灯笼",
    example: "A lantern lit our desk.",
  },
  {
    id: "core-harbor",
    book: "core",
    word: "harbor",
    meaning: "港口；避风处",
    example: "The small boat returned to the harbor.",
  },
  {
    id: "core-weave",
    book: "core",
    word: "weave",
    meaning: "编织，交织",
    example: "We weave two colored threads together.",
  },
  {
    id: "practice-glimpse",
    book: "practice",
    word: "glimpse",
    meaning: "匆匆看见，一瞥",
    example: "I caught a glimpse of the moon.",
  },
  {
    id: "practice-steady",
    book: "practice",
    word: "steady",
    meaning: "稳定的，平稳的",
    example: "Take a steady breath before speaking.",
  },
  {
    id: "practice-tinker",
    book: "practice",
    word: "tinker",
    meaning: "尝试修补，摆弄",
    example: "We tinker with the little wooden model.",
  },
];

export type VocabularyState = Readonly<{
  book: BookId;
  goal: GoalDays;
  ratings: Readonly<Record<string, Rating>>;
}>;

const validBooks = (value: unknown): value is BookId => value === "core" || value === "practice";
const validGoals = (value: unknown): value is GoalDays =>
  studyGoals.some(goal => goal.days === value);
const ids = new Set(fixtureWords.map(word => word.id));

export function defaultVocabularyState(): VocabularyState {
  return { book: "core", goal: 7, ratings: {} };
}

/** Only the fixture's own IDs and known values are accepted from localStorage. */
export function restoreVocabularyState(raw: string | null): VocabularyState {
  if (!raw) return defaultVocabularyState();
  try {
    const value: unknown = JSON.parse(raw);
    if (!value || typeof value !== "object") return defaultVocabularyState();
    const row = value as Record<string, unknown>;
    const ratings: Record<string, Rating> = {};
    if (row.ratings && typeof row.ratings === "object") {
      for (const [id, rating] of Object.entries(row.ratings)) {
        if (ids.has(id) && (rating === "known" || rating === "again")) ratings[id] = rating;
      }
    }
    return {
      book: validBooks(row.book) ? row.book : "core",
      goal: validGoals(row.goal) ? row.goal : 7,
      ratings,
    };
  } catch {
    return defaultVocabularyState();
  }
}

export function findFixtureWords(book: BookId, query: string): readonly Word[] {
  const needle = query.normalize("NFKC").trim().toLowerCase();
  return fixtureWords.filter(
    word =>
      word.book === book &&
      (!needle ||
        [word.word, word.meaning, word.example].some(text =>
          text.normalize("NFKC").toLowerCase().includes(needle)
        ))
  );
}

export function rateFixtureWord(
  state: VocabularyState,
  id: string,
  rating: Rating | null
): VocabularyState {
  if (!ids.has(id)) return state;
  const ratings = { ...state.ratings };
  if (rating === null) delete ratings[id];
  else if (rating === "known" || rating === "again") ratings[id] = rating;
  return { ...state, ratings };
}

export function vocabularyOverview(state: VocabularyState) {
  const words = findFixtureWords(state.book, "");
  return {
    total: words.length,
    known: words.filter(word => state.ratings[word.id] === "known").length,
    again: words.filter(word => state.ratings[word.id] === "again").length,
    newWords: words.filter(word => !state.ratings[word.id]).length,
    minutes: studyGoals.find(goal => goal.days === state.goal)?.minutes ?? 60,
    suggestedNewPerDay: words.length ? Math.ceil(words.length / state.goal) : 0,
  };
}
