# Practice page lifecycle

The original fixture offers one choice and one written question. A response moves from idle to answering to submitted. Submit locks the controls and reveals the original fixture's source answer. Redo clears the response and focuses the first available input. The two pages have separate attempts. An Astro view transition detaches handlers from the old page and attaches at most one set to the current page. Attempts live for the current document. A full reload starts fresh.

Run `bun install --frozen-lockfile`, `bun run build`, and `bun run preview`. Open `/fixtures/practice/even/` and follow the link to the written example. The question source is the repository's original teaching fixture. Scoring, production source ingestion and durable storage have separate work items. Revert the practice lifecycle commit to remove the fixture routes and behavior.
