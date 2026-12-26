# Learning-site browser tests

English | [中文](learning-site-browser-tests.md)

## Scope and dependencies

This work package implements F-041 (Issue #42) using the original synthetic F-004 application (PR #47). It provides browser test infrastructure, not reference visual equivalence or acceptance of other features. It is initially stacked on `feat/f004-synthetic-learning-site`; after independent acceptance of the parent package, retarget it to `learning-site`. Reusable theme source and the published package retain their behavior.

The only new direct development dependency is pinned `@playwright/test@1.66.1`, for real browser actions, assertions, screenshots and traces. Execution requires Node 24, Bun 1.4.4 and the Chromium build matching Playwright. An independent cloud runner starts the site. Tests always target `127.0.0.1:4173`, never reuse an existing service, and do not accept a production URL.

## Running and repeating one feature

```sh
bun install --frozen-lockfile
bunx playwright install --with-deps chromium
bun run check:e2e
bun run test:e2e:gate:unit
bun run build
bun run test:e2e
bun run test:e2e:feature '@F041.shell' --project=desktop-light
bun run test:e2e:feature '@F041.input' --project=mobile-dark
bun run test:e2e:gate
```

The regular matrix covers a 1440×900 desktop and a 390×844 emulated phone, each in light and dark schemes. Each test uses a fresh browser context, clicks the palette menu and verifies persistence across navigation and reload. Phone emulation is not physical-device acceptance.

`F041.shell` clicks the reading link from the home page and checks answer disclosure before/after, math, scrolling and reload. `F041.input` enters search queries and checks results, reload recovery, result navigation, no results and clearing. Successful steps attach screenshots and metadata. Failed assertions make the regular command exit nonzero; retries do not hide first-run failures.

## Stability and evidence

Tests fix the browser package, viewport, device scale, English locale, UTC and reduced-motion preference. Home-page assertions cover body text, all five list items, links and footer attribution. Captures wait for fonts and the end of theme transitions, then wait two animation frames before each original screenshot. Two consecutive PNGs must be byte-identical within six attempts. Every unmodified attempt and a capture proof remain under `capture-attempts/`, including when stability fails; the successful-step image is an exact copy of the last stable sample. There are no defect masks or permissive pixel thresholds, and content visibility remains enabled. Requests outside the fixture origin are blocked and reported as failures. Tests never visit a third-party reference site or submit personal learning data.

Successful-step PNG and JSON files record the feature, phase, actual Git HEAD, SHA-256 values for the four synthetic application files, URL, theme, viewport, browser/runtime versions, time and screenshot hash. Every test retains a Playwright trace; failures additionally retain their failure screenshots and JSON/HTML reports. Capture proofs include attempt paths/hashes, font and document readiness, reduced-motion state and theme-transition state. Generated files live in `test-results/` and `playwright-report/`, outside Git. CI artifacts last 30 days; preserve long-term evidence separately before acceptance.

Each capture also records `scroll.x`, `scroll.y` and its full-page or viewport area, and asserts the position did not change during capture. The wheel step waits until the browser reaches the clamped destination, asserts the table heading is inside the viewport, and captures that viewport. After reload, the test explicitly returns to `(0, 0)` before the full-page capture. This verifies refreshed theme/answer state; it does not claim to test scroll restoration. The regular matrix produces 28 successful-step screenshots across its four projects, plus the original capture attempts.

GitHub Actions checks out the PR's actual head SHA on an independent Ubuntu 24.04 runner, installs frozen dependencies, builds, executes the matrix and uploads available evidence even on failure. Build or infrastructure failures remain failures, not browser passes. Artifacts contain original synthetic content only; private reference images are excluded.

## Verifying the failure gate

```sh
FOLIO_E2E_GATE_PROBE=1 bun run test:e2e --project=desktop-light
```

This raw command must exit 1. The probe first completes real clicks, input and reload, then asserts a deliberately absent heading. `test:e2e:gate` independently runs and verifies that failed command. It writes `test-results/gate-proof.json` only when exactly the intended assertion failed and a nonempty trace and PNG remain. Browser startup failure, failed preliminary actions, additional errors, missing evidence or an incorrect zero exit all fail the verifier. Verifier success proves failure propagation only; the regular matrix must pass separately.

Before each sequential verifier run, it removes the previous probe output, probe HTML report and proof. It then requires a fresh report whose top-level `errors` array exists and is empty. A global setup or teardown error rejects the run even when the deliberate assertion and its artifacts also exist. Repeated runs cannot reuse an earlier trace or screenshot.

`test:e2e:gate:unit` uses Node's built-in test runner and isolated temporary directories to cover valid evidence handling, repeated-run cleanup, global-error rejection and a missing global-error field. Its labeled file bytes are filesystem test fixtures only. Actual browser acceptance uses the separate Chromium matrix and deliberate browser probe.

## Independent review and rollback

A reviewer downloads the CI artifacts for the matching head SHA and inspects images, JSON hashes, assertions, the failure-probe report and traces, repeating single-feature commands when needed. The implementer cannot self-approve Issue closure. Complete F-001/F-002 investigation, F-042 three-way baselines, F-043 visual differences and F-044 independent merge gates separately.

Rollback reverts this work package together, restoring dependency and configuration inputs. The F-004 synthetic app, theme package and existing CI checks remain. Tests have no production-data or deployment side effects.

Implementation references: [Playwright CI](https://playwright.dev/docs/ci), [Web server](https://playwright.dev/docs/test-webserver), [Recording options](https://playwright.dev/docs/test-use-options).
