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

export interface LearningBackup {
  schemaVersion: 1;
  attempts: AttemptRecord[];
  mistakes: MistakeRecord[];
  notes: QuestionNoteRecord[];
}

export interface BackupImportSummary {
  newRecords: number;
  matchingRecords: number;
  conflictingRecords: number;
}

export const learningBackupMaxBytes = 8 * 1024 * 1024;
const learningBackupMaxRecords = 20000;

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

function keysAre(value: unknown, keys: readonly string[]): boolean {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.keys(value).length === keys.length &&
    keys.every(key => Object.hasOwn(value, key))
  );
}

function mistakeSnapshot(input: MistakeRecord): MistakeRecord {
  if (
    !validId(input.questionId) ||
    !validId(input.contentRevision) ||
    !validId(input.latestAttemptId) ||
    !["open", "resolved"].includes(input.state) ||
    !Number.isSafeInteger(input.updatedAt) ||
    input.updatedAt < 0
  ) {
    throw new TypeError("Invalid backup mistake");
  }
  return {
    questionId: input.questionId,
    contentRevision: input.contentRevision,
    state: input.state,
    latestAttemptId: input.latestAttemptId,
    updatedAt: input.updatedAt,
  };
}

const revisionKey = (row: { questionId: string; contentRevision: string }) =>
  JSON.stringify([row.questionId, row.contentRevision]);

function requireDistinct<T>(values: T[], key: (row: T) => string): void {
  if (new Set(values.map(key)).size !== values.length)
    throw new TypeError("Duplicate backup record identity");
}

/** The backup wire contains only these explicit browser-local record fields.
 * Unknown schemas, extra fields, invalid values and ambiguous keys are rejected.
 */
export function validateLearningBackup(input: unknown): LearningBackup {
  if (!keysAre(input, ["schemaVersion", "attempts", "mistakes", "notes"]))
    throw new TypeError("Invalid learning backup");
  const value = input as LearningBackup;
  if (
    value.schemaVersion !== 1 ||
    !Array.isArray(value.attempts) ||
    !Array.isArray(value.mistakes) ||
    !Array.isArray(value.notes) ||
    value.attempts.length + value.mistakes.length + value.notes.length > learningBackupMaxRecords
  ) {
    throw new TypeError("Unsupported learning backup version or size");
  }
  const attempts = value.attempts.map(row => {
    if (
      !keysAre(row, [
        "attemptId",
        "questionId",
        "contentRevision",
        "occurrenceId",
        "response",
        "result",
        "submittedAt",
      ])
    )
      throw new TypeError("Invalid backup attempt fields");
    return snapshot(row);
  });
  const mistakes = value.mistakes.map(row => {
    if (!keysAre(row, ["questionId", "contentRevision", "state", "latestAttemptId", "updatedAt"]))
      throw new TypeError("Invalid backup mistake fields");
    return mistakeSnapshot(row);
  });
  const notes = value.notes.map(row => {
    if (
      !keysAre(row, [
        "questionId",
        "contentRevision",
        "occurrenceId",
        "text",
        "favorite",
        "marked",
        "updatedAt",
      ])
    )
      throw new TypeError("Invalid backup note fields");
    return noteSnapshot(row);
  });
  requireDistinct(attempts, row => row.attemptId);
  requireDistinct(mistakes, revisionKey);
  requireDistinct(notes, revisionKey);
  const byId = new Map(attempts.map(row => [row.attemptId, row]));
  for (const row of mistakes) {
    const latest = byId.get(row.latestAttemptId);
    if (
      !latest ||
      revisionKey(latest) !== revisionKey(row) ||
      latest.submittedAt !== row.updatedAt ||
      latest.result !== (row.state === "open" ? "incorrect" : "correct")
    ) {
      throw new TypeError("Backup mistake reference is inconsistent");
    }
  }
  return { schemaVersion: 1, attempts, mistakes, notes };
}

function collectBackup(tx: IDBTransaction, callback: (records: LearningBackup) => void): void {
  const attempts = tx.objectStore(attemptsName).getAll();
  const mistakes = tx.objectStore(mistakesName).getAll();
  const notes = tx.objectStore(notesName).getAll();
  let remaining = 3;
  const finish = () => {
    if (--remaining === 0) {
      callback({
        schemaVersion: 1,
        attempts: attempts.result,
        mistakes: mistakes.result,
        notes: notes.result,
      });
    }
  };
  attempts.onsuccess = finish;
  mistakes.onsuccess = finish;
  notes.onsuccess = finish;
}

function planBackupMerge(current: LearningBackup, incoming: LearningBackup) {
  const summary: BackupImportSummary = { newRecords: 0, matchingRecords: 0, conflictingRecords: 0 };
  function compare<T>(
    oldRows: T[],
    newRows: T[],
    key: (row: T) => string,
    equal: (a: T, b: T) => boolean
  ): T[] {
    const existing = new Map(oldRows.map(row => [key(row), row]));
    const insert: T[] = [];
    for (const row of newRows) {
      const prior = existing.get(key(row));
      if (!prior) {
        summary.newRecords++;
        insert.push(row);
      } else if (equal(prior, row)) {
        summary.matchingRecords++;
      } else {
        summary.conflictingRecords++;
      }
    }
    return insert;
  }
  const exact = <T>(a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
  const attempts = compare(current.attempts, incoming.attempts, row => row.attemptId, sameAttempt);
  const mistakes = compare(current.mistakes, incoming.mistakes, revisionKey, exact);
  const notes = compare(current.notes, incoming.notes, revisionKey, exact);

  // A graded attempt and its mistake state describe one history. Adding a
  // separate graded history under the same revision could require changing
  // an existing mistake, which a merge-only restore cannot do.
  const sourceAttemptIds = new Set(incoming.attempts.map(row => row.attemptId));
  const localGradedRevisions = new Set(
    current.attempts
      .filter(row => row.result !== "ungraded" && !sourceAttemptIds.has(row.attemptId))
      .map(revisionKey)
  );
  const localMistakes = new Map(current.mistakes.map(row => [revisionKey(row), row]));
  const incomingMistakes = new Set(incoming.mistakes.map(revisionKey));
  const attemptConflicts = attempts.filter(row => {
    if (row.result === "ungraded") return false;
    const key = revisionKey(row);
    const localMistake = localMistakes.get(key);
    if (localGradedRevisions.has(key)) return true;
    // A restore cannot advance the pointer on an existing mistake. It also
    // cannot add an incorrect attempt with no mistake in either snapshot.
    return localMistake
      ? row.submittedAt >= localMistake.updatedAt
      : row.result === "incorrect" && !incomingMistakes.has(key);
  });
  const conflicts =
    attemptConflicts.length +
    mistakes.filter(row => localGradedRevisions.has(revisionKey(row))).length;
  summary.newRecords -= conflicts;
  summary.conflictingRecords += conflicts;
  return { summary, attempts, mistakes, notes };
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

  /** Consistent read of all supported local stores, without a write. */
  exportBackup(): Promise<LearningBackup> {
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([attemptsName, mistakesName, notesName], "readonly");
      let result: LearningBackup;
      let failure: unknown;
      collectBackup(tx, rows => {
        try {
          result = validateLearningBackup(rows);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      });
      tx.oncomplete = () => resolve(result);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Backup read aborted"));
    });
  }

  async previewBackup(input: unknown): Promise<BackupImportSummary> {
    const incoming = validateLearningBackup(input);
    const current = await this.exportBackup();
    return planBackupMerge(current, incoming).summary;
  }

  /** Add missing records only. Recheck conflicts in the same readwrite
   * transaction that inserts them. Any conflict or failure aborts all stores.
   * No update, clear, delete or external transfer operation exists here.
   */
  async restoreBackup(input: unknown): Promise<BackupImportSummary> {
    const incoming = validateLearningBackup(input);
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction([attemptsName, mistakesName, notesName], "readwrite");
      let summary: BackupImportSummary;
      let failure: unknown;
      collectBackup(tx, rows => {
        try {
          const plan = planBackupMerge(validateLearningBackup(rows), incoming);
          summary = plan.summary;
          if (summary.conflictingRecords > 0) throw new Error("Backup conflicts; nothing imported");
          for (const row of plan.attempts) tx.objectStore(attemptsName).add(row);
          for (const row of plan.mistakes) tx.objectStore(mistakesName).add(row);
          for (const row of plan.notes) tx.objectStore(notesName).add(row);
        } catch (error) {
          failure = error;
          tx.abort();
        }
      });
      tx.oncomplete = () => resolve(summary);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Backup restore aborted"));
    });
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
