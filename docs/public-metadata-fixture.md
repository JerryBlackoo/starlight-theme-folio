# Local public metadata fixture (F-037)

This optional, local-only demonstration lists the same repository-owned synthetic titles and source links as the three static fixture feeds. Those feeds and the stdio process use the existing pinned public-exchange validator. No private archive, user materials, source question/answer bodies, assets or credentials are exported.

## Run

From the repository root with Node.js 24:

```sh
node scripts/public-metadata-mcp.ts
```

An MCP-compatible client can launch this command as a subprocess (stdio transport, working directory set to this checkout). The supported protocol version is 2025-06-18. For a small direct smoke:

```sh
printf '%s\n' \
  '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2025-06-18","capabilities":{},"clientInfo":{"name":"local-smoke","version":"1"}}}' \
  '{"jsonrpc":"2.0","method":"notifications/initialized"}' \
  '{"jsonrpc":"2.0","id":2,"method":"tools/list"}' \
  '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"list_public_fixture_catalog","arguments":{}}}' \
  | node scripts/public-metadata-mcp.ts
```

The only tool, `list_public_fixture_catalog`, accepts no arguments. It returns the fixed public fixture titles and canonical source links as text, and exposes no body, arbitrary file/URL access or write method. The process does not listen on a network socket, request authentication, read a user archive, or enable the theme's production MCP, raw Markdown, LLMs or RSS switches. It is not a general MCP server, live site search, private-data service, or access-control implementation. Stop the subprocess to disable it; no deployment changes are involved.

Run the focused subprocess checks:

```sh
node --test tests/public-metadata-mcp.test.ts
```

For the related static fixture routes, run the original locked build and `FOLIO_METADATA_FEED_DIST="$PWD/dist" node --test tests/public-metadata-feed.test.ts`.

Protocol reference: [MCP lifecycle](https://modelcontextprotocol.io/specification/2025-06-18/basic/lifecycle), [stdio transport](https://modelcontextprotocol.io/specification/2025-06-18/basic/transports), [tools](https://modelcontextprotocol.io/specification/2025-06-18/server/tools).
