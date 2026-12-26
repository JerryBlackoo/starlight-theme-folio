# Controlled archive bodies and MathML pages

English | [中文](learning-site-archive-render.md)

## Scope and actual output

F-009 connects the public current version actually observed by F-006 to the existing Astro and Folio Markdown pipeline and produces reachable application pages. It reuses F-007 metadata projection, retaining source identity, dataset version, original body SHA-256, category paths and search exclusion. It adds no second Markdown engine, evaluates no imported MDX and downloads nothing from source URLs.

Original examples live in `fixtures/archive-render-fixture.mjs`. A build writes this fixed public package into a private temporary directory, actually calls `activateArchive`, renders through the current-version reader and removes that temporary directory. `src/pages/fixtures/archive/[documentId].astro` outputs two readable documents and three unavailable pages. The examples are explicitly original synthetic material and never replace a failed real input.

| Route suffix | Actual output |
| --- | --- |
| `doc-math` | Inline identity, matrix, piecewise formula, GFM table, TypeScript code and diagram-source fallback |
| `doc-note` | Plain note preserving line breaks and literal symbols |
| `doc-catalog` | Catalog metadata without a body |
| `doc-no-parse` | No parsing permission; no reading view |
| `doc-question` | Registered question awaiting a structured answer contract; no reading view |

All pages live under `/fixtures/archive/` and reuse `StarlightPage` and `CodeBlock`, without another header. They provide real links between pages and show source addresses as text only. Search and robot indexing remain disabled.

## Observed version and permission

`readCurrentArchivePackage` reuses the existing read process, returning owned public-package bytes from the same complete version verification. `readCurrentArchive` continues to return metadata only. Each read revalidates the current pointer, directories, files, original hashes, all tables, references, rights and F-006 content admission. The result describes the observed version without claiming it remains latest after the read.

Reading switches no version and makes no external request. Callers can modify their owned copies but cannot treat them as new permission evidence. `renderCurrentArchive` accepts only a store directory, uses the real reader and calls F-007's complete-package projection entry. An unactivated directory returns an explicit empty state; corruption throws instead of fabricating an empty site.

Rendering requires an included body and `parse_body` permission. Omitted or parse-ineligible records emit no body, body hash or rendering metadata. The 0.1.0 question table provides occurrences and byte spans without reliable stem/answer separation. Documents with registered occurrences therefore show an unavailable state rather than a guessed answer boundary.

## Existing pipeline and fidelity

The application uses `createFolioMarkdownPlugins` and `createMarkdownProcessor`, retaining `remarkMath`, default MathML output, existing marker support and table layout. The import profile disables file inclusion, external media, Mermaid, mind maps, the rich-table DSL and other extensions awaiting acceptance. F-006 rejection of raw HTML, JSX, front matter and embedded images is unchanged.

Original LaTeX stays in MathML `annotation` elements, while the body digest always identifies original bytes. KaTeX diagnostics explicitly fail rendering; a particular error CSS class alone cannot establish success. Plain text bypasses Markdown interpretation, preserving literal dollar signs and asterisks.

Code nodes become parser-created placeholders and are displayed through the existing `CodeBlock` highlighting and copy controls. Original code never reaches MDX, a module loader or template evaluation. Diagram fences remain ordinary code with a notice, without claiming interactive diagram support. Unknown JSX and complex nested answers remain unsupported, not silently deleted content labeled faithful.

One call handles at most 64 documents, at most 2 MiB per body and 8 MiB in total. Further limits cover AST nodes, depth, code blocks and HTML output. Exceeding a limit fails explicitly without truncation.

## Build and browser evidence

```bash
node --test tests/archive-*.test.* tests/learning-content-schema.test.ts
bun test tests/render-current-archive.test.ts
node node_modules/typescript/bin/tsc --ignoreConfig --noEmit --target ES2022 --module ESNext --moduleResolution bundler --allowImportingTsExtensions --allowJs --strict --skipLibCheck --types node packages/starlight-theme-folio/types.d.ts src/lib/archive-renderer.ts src/lib/archive-render-fixture.ts tests/render-current-archive.test.ts
bun run check
bun run check:docs
bun run build
```

The build writes `.astro/archive-render-receipt.json` with actual activation, identical before/after current-pointer bytes, manifest and original-input hashes, and page statuses. It describes original examples and does not prove permission for production content.

The existing `archive-import.yml` retains import gates and fixed F-041 applicable-page verification, adding renderer tests and actual before/after browser stages. The before stage builds the fixed composed F-006/F-007 parent and verifies the new route returns 404. The after stage builds the candidate and checks formulas, tables, source identity, copying, fragment navigation, scrolling, refresh, plain notes, permission states and search exclusion.

Desktop/mobile and gray/dark states use independent cloud Chromium. Captures keep the fixed F-041 implementation and retain actions, consecutive identical samples, originals, traces, source and run identities. Code and build success do not replace image review; unexecuted or cancelled steps do not pass.

## Remaining acceptance and rollback

The complete matching reference viewport and interaction matrix is missing, so reference status remains explicitly empty. Neither the before-stage 404 nor original example images replace reference captures. Authorized real material, structured answers, complex components, images, interactive diagrams, site-wide coverage and overall F-009 acceptance need later work. Independent review, parent PRs, F-041 through F-044 and actual account approvals keep their original gates.

Rollback removes this package's new read entry, renderer, original pages, tests, documentation and workflow extension, restoring the original metadata reader. Public packages, immutable version directories, activation history and the current-pointer format do not change. It deletes no user store and never automatically reactivates historical permissions.
