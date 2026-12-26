# Original fixture practice mode

English | [中文](learning-site-practice.md)

## Implemented behavior

F-018 and F-019 provide a basic application practice page. The reading sample retains the theme's four answer display settings and exposes an explicit practice entry. Practice provides an exit to reading, current submission progress, text input, submission and retry. Submitting displays only the original fixture's supplied answer and available explanation for self-review. It does not calculate correctness, assign a grade or execute programs.

Practice uses two original text-response records from `createQuestionStudyFixture()`. Every attempt retains the stable question ID and question revision. Real private questions, attempt storage, mistake books and objective grading are outside this work package.

## Lifecycle and privacy

The pure state machine distinguishes `idle`, `answering` and `submitted`. Blank responses cannot be submitted; repeat submission does not change a completed attempt. Retry clears the response and hides the original answer. Mounting is idempotent, leaving releases old listeners and in-memory attempts, and refresh or returning to practice starts again. Original reading preferences are unchanged.

The original fixture answer is absent from the initial visible body and displayed as text on submission. This page excludes Pagefind, print output and data persistence, and does not send input to a service. Public synthetic source is not protected exam content; bundled original samples are not a secure answer-secrecy mechanism.

## Run and rollback

Run with frozen dependencies in an independent environment:

```sh
bun install --frozen-lockfile
node --test tests/practice-attempt.test.ts
bun run build
bun run preview --host 127.0.0.1
```

Open practice from `/fixtures/reading/`. A focused browser scenario verifies four reading settings, original practice response entry and submission, retry, refresh and exit, retaining public synthetic screenshots. Revert only the practice route, mode entry, two components, state/runtime modules, tests and documentation. No material or learning record is deleted.
