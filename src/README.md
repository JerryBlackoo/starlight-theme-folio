# Learning-site fixture

This is the minimal synthetic application for F-004 (Issue #5). It follows the upstream `demo` branch's root application layout, using the existing local workspace theme package. The application's target branch is `learning-site`; the publishable package on `main` keeps its existing defaults. The proposed `apps/learning-site` directory is not needed for an already separate application branch.

## Run

Use the repository's Node requirement and Bun 1.4.4:

```sh
bun install --frozen-lockfile
bun run check
bun run build
bun run preview --host 127.0.0.1
```

The output contains only the two original fixture pages and routes supplied by Folio. The application does not ingest external documents, store personal learning data, configure third-party analytics or publish a deployment. `learning.example.invalid` is a reserved placeholder origin, not a deployment address. A robots exclusion is only a crawler hint; it provides no access control.

## Scope and dependencies

The fixture enables the existing preferences, answer, print, search, archives, tags and mind-map options. This is wiring for the minimal runnable site, not a completed recreation of any reference feature. Source inventory F-002, reference matrix F-001, and browser/visual/review infrastructure F-041 through F-044 must still meet their own acceptance gates before substantive UI work and completion claims.

The setup reuses the upstream `demo` configuration pattern at `90453c0a893ecd93c6b22a9fd987d5fefbd58875`, not its content, identity, social links or analytics configuration. New fixture content is original and covered by the repository MIT license.

## Initial validation

The initial independent cloud checkout used Node 24.24.0 and Bun 1.4.4. Frozen installation, formatting, lint, documentation checks, and the production build passed. Astro checked 238 files with 0 errors, 0 warnings and 7 existing hints. The build generated 12 HTML pages, including the reading and generated browsing routes. The package dry-run retained 359 entries (1,259,287 compressed bytes; 3,275,441 unpacked bytes).

The build still reports the existing prose-selector performance warning, a large mind-map client chunk, and optional missing i18n/404 content notices. None of these messages were hidden or the checks weakened.

Browser acceptance is **BLOCKED** in the initial cloud run: the managed preview daemon exited before it exposed a reachable page. A successful build is not a browser pass. Before accepting F-004, a reviewer must open the fixture in a supported browser environment, perform and record the required interactions and screenshots, review the exact commit, and check CI. F-001/F-002 prerequisites and F-041 through F-044 remain separately open.

## Rollback

Revert the F-004 commit on `learning-site` as one unit and rerun the existing repository gates. No production data or deployment changes are involved. Build output, dependencies and generated Astro state remain ignored.
