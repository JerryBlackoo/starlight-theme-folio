// Browser-local records only. Importing this module never opens a database.
export type AttemptResult = "ungraded" | "correct" | "incorrect";
export type AttemptResponse = string | readonly string[] | boolean | null;

export interface AttemptRecord {
  attemptId: string;
  questionId: string;
  contentRevision: string;
  occurrenceId: string | null;
  response: AttemptResponse;
  // Supplied by the calling study flow. This adapter does not grade answers.
  result: AttemptResult;
  submittedAt: number;
}

export interface MistakeRecord {
  questionId: string;
  contentRevision: string;
  state: "open" | "resolved";
  latestAttemptId: string;
  updatedAt: number;
}

export interface QuestionNoteRecord {
  questionId: string;
  contentRevision: string;
  occurrenceId: string | null;
  text: string;
  favorite: boolean;
  marked: boolean;
  updatedAt: number;
}

export const learningDatabaseName = "folio-learning-records";
const databaseVersion = 2;
const attemptsName = "attempts";
const mistakesName = "mistakes";
const notesName = "question-notes";

const validId = (value: unknown): value is string =>
  typeof value === "string" && value.length > 0 && value.length <= 512 && value.trim() === value;

function snapshot(input: AttemptRecord): AttemptRecord {
  if (
    !validId(input.attemptId) ||
    !validId(input.questionId) ||
    !validId(input.contentRevision) ||
    (input.occurrenceId !== null && !validId(input.occurrenceId)) ||
    !Number.isSafeInteger(input.submittedAt) ||
    input.submittedAt < 0 ||
    !["ungraded", "correct", "incorrect"].includes(input.result)
  ) {
    throw new TypeError("Invalid learning attempt identity, revision, time or result");
  }
  const response = input.response;
  if (
    response !== null &&
    typeof response !== "boolean" &&
    !(typeof response === "string" && response.length <= 8192) &&
    !(
      Array.isArray(response) &&
      response.length <= 32 &&
      Array.from(response).every(item => typeof item === "string" && item.length <= 8192)
    )
  ) {
    throw new TypeError("Invalid learning attempt response");
  }
  // Own the exact snapshot before the first asynchronous operation. Unknown
  // caller fields (such as source body/answer/credentials) are never stored.
  return {
    attemptId: input.attemptId,
    questionId: input.questionId,
    contentRevision: input.contentRevision,
    occurrenceId: input.occurrenceId,
    response: Array.isArray(response) ? [...response] : response,
    result: input.result,
    submittedAt: input.submittedAt,
  } as AttemptRecord;
}

function sameAttempt(a: AttemptRecord, b: AttemptRecord): boolean {
  return (
    a.attemptId === b.attemptId &&
    a.questionId === b.questionId &&
    a.contentRevision === b.contentRevision &&
    a.occurrenceId === b.occurrenceId &&
    a.result === b.result &&
    a.submittedAt === b.submittedAt &&
    JSON.stringify(a.response) === JSON.stringify(b.response)
  );
}

function readRequest<T>(
  db: IDBDatabase,
  name: string,
  request: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, "readonly");
    const req = request(tx.objectStore(name));
    tx.oncomplete = () => resolve(req.result);
    tx.onabort = () => reject(tx.error ?? new Error("Learning storage read aborted"));
  });
}

function writeRequest(
  db: IDBDatabase,
  name: string,
  operation: (store: IDBObjectStore) => IDBRequest
): Promise<void> {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(name, "readwrite");
    tx.oncomplete = () => resolve();
    tx.onabort = () => reject(tx.error ?? new Error("Learning storage write aborted"));
    operation(tx.objectStore(name));
  });
}

function noteSnapshot(input: QuestionNoteRecord): QuestionNoteRecord {
  if (
    !validId(input.questionId) ||
    !validId(input.contentRevision) ||
    (input.occurrenceId !== null && !validId(input.occurrenceId)) ||
    typeof input.text !== "string" ||
    input.text.length > 20000 ||
    typeof input.favorite !== "boolean" ||
    typeof input.marked !== "boolean" ||
    !Number.isSafeInteger(input.updatedAt) ||
    input.updatedAt < 0
  ) {
    throw new TypeError("Invalid question note");
  }
  // Literal local note only; never interpret or render this text as HTML/Markdown.
  return {
    questionId: input.questionId,
    contentRevision: input.contentRevision,
    occurrenceId: input.occurrenceId,
    text: input.text,
    favorite: input.favorite,
    marked: input.marked,
    updatedAt: input.updatedAt,
  };
}

function identityKey(questionId: string, revision: string): [string, string] {
  if (!validId(questionId) || !validId(revision))
    throw new TypeError("Invalid learning question identity");
  return [questionId, revision];
}

export class LearningStorage {
  constructor(private readonly db: IDBDatabase) {}

  close(): void {
    this.db.close();
  }

  getAttempt(attemptId: string): Promise<AttemptRecord | undefined> {
    if (!validId(attemptId)) return Promise.reject(new TypeError("Invalid attempt ID"));
    return readRequest(this.db, attemptsName, store => store.get(attemptId));
  }

  listAttempts(questionId?: string, contentRevision?: string): Promise<AttemptRecord[]> {
    if (questionId === undefined && contentRevision === undefined) {
      return readRequest(this.db, attemptsName, store => store.getAll());
    }
    if (questionId === undefined || contentRevision === undefined) {
      return Promise.reject(new TypeError("Question and revision must be supplied together"));
    }
    const key = identityKey(questionId, contentRevision);
    return readRequest(this.db, attemptsName, store =>
      store.index("question-revision").getAll(key)
    );
  }

  getMistake(questionId: string, contentRevision: string): Promise<MistakeRecord | undefined> {
    const key = identityKey(questionId, contentRevision);
    return readRequest(this.db, mistakesName, store => store.get(key));
  }

  listMistakes(): Promise<MistakeRecord[]> {
    return readRequest(this.db, mistakesName, store => store.getAll());
  }

  getNote(questionId: string, contentRevision: string): Promise<QuestionNoteRecord | undefined> {
    const key = identityKey(questionId, contentRevision);
    return readRequest(this.db, notesName, store => store.get(key));
  }

  listNotes(): Promise<QuestionNoteRecord[]> {
    return readRequest(this.db, notesName, store => store.getAll());
  }

  async saveNote(input: QuestionNoteRecord): Promise<void> {
    const value = noteSnapshot(input);
    await writeRequest(this.db, notesName, store => store.put(value));
  }

  async deleteNote(questionId: string, contentRevision: string): Promise<void> {
    const key = identityKey(questionId, contentRevision);
    await writeRequest(this.db, notesName, store => store.delete(key));
  }

  async saveAttempt(input: AttemptRecord): Promise<"inserted" | "existing"> {
    const value = snapshot(input);
    return new Promise((resolve, reject) => {
      // A read and insert for one stable attempt key and any derived mistake
      // change form one IndexedDB readwrite transaction. No early success.
      const tx = this.db.transaction([attemptsName, mistakesName], "readwrite");
      const attempts = tx.objectStore(attemptsName);
      const mistakes = tx.objectStore(mistakesName);
      let outcome: "inserted" | "existing" = "inserted";
      let failure: unknown;
      const abort = (error: unknown) => {
        failure = error;
        tx.abort();
      };
      tx.oncomplete = () => resolve(outcome);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Learning storage write aborted"));

      const prior = attempts.get(value.attemptId);
      prior.onsuccess = () => {
        try {
          const existing = prior.result as AttemptRecord | undefined;
          if (existing) {
            if (!sameAttempt(existing, value)) {
              abort(new Error("Attempt ID reused with different record"));
              return;
            }
            outcome = "existing";
            return;
          }
          attempts.add(value);
          if (value.result === "ungraded") return;
          const key = identityKey(value.questionId, value.contentRevision);
          const lookup = mistakes.get(key);
          lookup.onsuccess = () => {
            try {
              const previous = lookup.result as MistakeRecord | undefined;
              if (previous && previous.updatedAt > value.submittedAt) return;
              // A caller-marked correct attempt resolves an existing mistake;
              // it does not create or claim a previously absent mistake.
              if (value.result === "correct" && !previous) return;
              mistakes.put({
                questionId: value.questionId,
                contentRevision: value.contentRevision,
                state: value.result === "incorrect" ? "open" : "resolved",
                latestAttemptId: value.attemptId,
                updatedAt: value.submittedAt,
              } satisfies MistakeRecord);
            } catch (error) {
              abort(error);
            }
          };
        } catch (error) {
          abort(error);
        }
      };
    });
  }
}

export function openLearningStorage(
  name = learningDatabaseName,
  factory: IDBFactory | undefined = globalThis.indexedDB
): Promise<LearningStorage> {
  return new Promise((resolve, reject) => {
    if (!factory) {
      reject(new Error("IndexedDB unavailable; learning records are not persisted"));
      return;
    }
    const request = factory.open(name, databaseVersion);
    let blocked = false;
    request.onupgradeneeded = event => {
      const db = request.result;
      if (event.oldVersion < 1) {
        const attempts = db.createObjectStore(attemptsName, { keyPath: "attemptId" });
        attempts.createIndex("question-revision", ["questionId", "contentRevision"]);
        db.createObjectStore(mistakesName, { keyPath: ["questionId", "contentRevision"] });
      }
      if (event.oldVersion < 2) {
        db.createObjectStore(notesName, { keyPath: ["questionId", "contentRevision"] });
      }
    };
    request.onblocked = () => {
      blocked = true;
      reject(new Error("Learning storage upgrade blocked by another tab"));
    };
    request.onerror = () => reject(request.error ?? new Error("Unable to open learning storage"));
    request.onsuccess = () => {
      const db = request.result;
      if (blocked) {
        db.close();
        return;
      }
      db.onversionchange = () => db.close();
      resolve(new LearningStorage(db));
    };
  });
}
