# Contributing to Starlight Folio

Thanks for helping. This guide covers the whole path: reporting an issue, sending a pull request, writing docs, and getting a change merged.

The project is a Starlight theme. If you are looking for how to *use* it, start with [`docs/user/index.md`](docs/user/index.md). If you are changing code, [`AGENTS.md`](AGENTS.md) holds the mandatory rules and [`docs/develop/index.md`](docs/develop/index.md) explains the repository.

## Ways to contribute

- **Report a bug** with a minimal reproduction, expected behaviour, actual behaviour, and version details.
- **Request a feature** with the problem it solves and the alternatives you considered.
- **Send a pull request** for a bug, a small feature, or a documentation fix.
- **Improve the docs**, including typo fixes and clearer examples.
- **Translate docs** — the documentation is kept in Chinese and English pairs.
- **Build examples** that show the theme on real content.

For anything larger than a bug fix, open an issue first so the approach can be agreed before code is written.

> **Learning-site delivery in this Fork (2026-12-26):** the current Issue acceptance standard is documented in [AGENTS.md, section 0](AGENTS.md). A runnable PR with relevant minimal evidence is a delivery; UI work needs a basic real-browser comparison and representative safe screenshots. The full validation and review criteria below remain the general theme/upstream and merge-readiness guidance. They are not a prerequisite for submitting the Fork's learning-site PRs. Actual repository-required checks, licensing, access controls, and private-data restrictions still apply to merges and deployments. Submission alone is not authority to merge or publish.

## Before you start

1. Search open and closed issues; someone may already be on it.
2. Keep one change per pull request. Unrelated refactors, formatting, and dependency bumps go in their own PR.
3. Read the contract for the area you touch: `docs/subsystems/` for theme surfaces, `docs/reference/options.md` for public options.
4. Never paste private content, credentials, or third-party material you cannot license.

## Development setup

Requirements: Node 22 or newer and Bun.

```bash
bun install
bunx astro build
bunx astro check
bun run lint
bun run format:check
bun run check:docs
```

`bunx astro build` builds the current scaffold; `bun run check:docs` runs the bilingual pairing, Chinese typography, and answer leak gates.

## Branch model

| Branch | Holds | Notes |
| --- | --- | --- |
| `main` | The publishable theme package, scripts, and framework docs | Protected: no direct pushes, linear history required |
| `demo` | The demo site: app, content, landing page, icons, illustrations, screenshots | Consumes the package from `main` |

Pull requests target `main`, except demo-only changes, which target `demo`. `main` only moves forward through pull requests.

## Making a pull request

1. Fork the repository and branch from the latest `main` (or `demo` for demo work). Use a short descriptive name such as `fix/toc-gap` or `docs/font-options`.
2. Make the change and update the matching documentation in the same PR.
3. Run every gate listed above and paste the results in the PR description.
4. Fill in the pull request template: what changed, why, and how it was verified.
5. Keep the diff focused. Reviewers reject unrelated changes, reformatting, and stale generated files.

## Commit messages

Use [Conventional Commits](https://www.conventionalcommits.org/). Messages are written in English.

```
<type>(<scope>): <subject>

[body]
```

- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- Scopes: `theme`, `chrome`, `theme-select`, `fonts`, `categories`, `search`, `answers`, `print`, `markdown`, `kit`, `build`, `docs`, `i18n`, `ci`, `deps`.
- Commit once per feature or module. Do not mix two modules, formatting, or dependency bumps into one commit.
- Subject is short, imperative, and has no trailing period; the body explains motivation and behaviour differences.

## Documentation and translation

Every document is three files in the same directory:

```
foo.md          Chinese source
foo.en.md       English mirror
foo.i18n.yaml   Consistency record, generated
```

- Regenerate records with `bun run i18n:write`; never edit `.i18n.yaml` by hand.
- Both sides must match in section count, heading order, list structure, and code blocks.
- Each file links to its counterpart right after the H1.
- `AGENTS.md`, `docs/AGENTS.md`, `CONTRIBUTING.md`, `THIRD-PARTY-LICENSES.md`, and files under `.github/`, `.changeset/`, and `packages/` are single-language files and are exempt.
- `bun run check:docs` enforces the pairing, Chinese typography, and answer leak rules.

## Code rules

The mandatory rules live in [`AGENTS.md`](AGENTS.md). The short version:

- Components used in prose carry `not-content`; internal margins are reset.
- Icons are separate SVGs referenced through `?url`; never inline a full `<path>` in a component.
- Code block copy feedback is an in-place icon swap, never a floating toast.
- Tabs use the shared sliding indicator; cards never inherit dashed underlines.
- Scroll-driven animation uses longhand properties only; `transition:name` requires `transition:animate="initial"`.
- Answer blocks use `<details data-answer>`; answers never appear outside the fold.
- New public options need a default, a documented type, and a line in `docs/reference/options.md`.

## Review criteria

A reviewer checks, in this order:

1. **Scope** — the PR does only what its description says.
2. **Correctness** — the behaviour holds on the whole path, including empty, error, and long-content cases.
3. **Contracts** — public options, CSS variables, storage keys, and route names follow the documented contract.
4. **Gates** — every command above was run and its result is reported.
5. **Docs** — the paired documentation is updated in the same PR.
6. **Accessibility and performance** — keyboard paths work; large documents do not regress.

Approval requires a green gate run. A "passes on my machine" claim without output is not enough.

## Release process

Releases are currently on hold. When they resume:

1. Add a changeset describing the user-visible change.
2. Merge to `main`; CI builds the package and the demo.
3. Publish with `npm publish`; `main` is the only source of the published package.
4. Deploy the demo from the `demo` branch.
5. Submit the theme to the Starlight themes list once showcase screenshots are ready (`1280×720` PNG pairs named `<name>-light.png` and `<name>-dark.png`).

## Code of conduct

Be civil and specific. Disagree with the change, not the person. Harassment, discrimination, and publishing private information are not tolerated. Report concerns to <hxcn@cnies.org>.

## Licensing

The project is MIT. By contributing you agree that your contribution is licensed under the same terms. Third-party assets need their license recorded in `THIRD-PARTY-LICENSES.md`.
