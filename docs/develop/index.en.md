# Development documentation

> Mandatory code rules are in [`../../AGENTS.md`](../../AGENTS.md); directory responsibilities are in [`repo-map.en.md`](repo-map.en.md).

English | [中文](index.md)

## Branch roles

- **`main` branch**: holds the publishable package `packages/starlight-theme-folio/`, bilingual framework docs in `docs/`, zero-dependency gates in `scripts/`, and CI workflows.
- **`demo` branch**: derived from `main`, consumes the package via workspace dependency, and holds the demo Astro app (`astro.config.mjs`, `src/`, `public/`), illustrations, examples, and demo-only footer analytics; never copies or forks theme source.

## Workflow

1. Decide where the change belongs: theme source and docs go to `main`, demo-only work goes to `demo`.
2. Update the matching documentation triplet (Chinese, English, `.i18n.yaml`) alongside code changes.
3. Run the verification gates in [`testing.en.md`](testing.en.md) for your branch.
4. Split commits by feature or module using Conventional Commits.

## Common commands

For independent cloud browser tests and evidence rules for the learning site, see [`learning-site-browser-tests.en.md`](learning-site-browser-tests.en.md).

For synthetic reference, before and after captures and the change ledger, see [`learning-site-visual-evidence.en.md`](learning-site-visual-evidence.en.md).

For per-feature differences, real fault detection, and repair reports, see [`learning-site-visual-reports.en.md`](learning-site-visual-reports.en.md).

Per-feature acceptance, independent review, and merge blockers are described in [`learning-site-acceptance-gate.en.md`](learning-site-acceptance-gate.en.md).

```bash
bun install
bun run check
bun run lint
bun run format:check
bun run check:docs
```

On the `demo` branch, additionally run `bunx astro build` and `bunx astro check` to validate the full demo site and Pagefind index.

## Boundaries

- **Theme source**: goes to `packages/starlight-theme-folio/`, assembled by the plugin entry.
- **Demo site**: lives exclusively on the `demo` branch (`astro.config.mjs` and `src/`), consuming the workspace package and `docs/` with original content only.
- **Documentation**: goes to `docs/{user,develop,reference,subsystems}` and follows the i18n contract.
- **Gate scripts**: go to `scripts/`, preferring zero dependencies; justify any new dependency in the commit message.
