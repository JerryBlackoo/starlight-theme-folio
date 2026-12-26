# F-033 visual study fixture

Run `bun run dev` and open `/fixtures/visual-study/`. The page uses the original
Folio Kit MindMap embed with readonly authored text nodes, expandable Accordion,
semantic RichTable including a merged cell, and existing Mermaid pipeline for an
original flow chart. A missing or unspecified media permission and unsupported
component name only render safe status messages. No external media link, remote
script, private source or executable unknown component is supplied.

Run `node --experimental-strip-types --test tests/visual-study-fixture.test.ts`.
The hosted browser smoke opens the actual fixture, changes mind-map zoom,
switches accordion panels, verifies the merged cell and rendered Mermaid SVG,
and saves a representative screenshot. This does not assert support for arbitrary
imported source components, media clearance, or new rendering engines.

Rollback: remove the added fixture page, local safe mapping, and its scoped
test/workflow. Existing Folio release, importer and privacy gates remain intact.
