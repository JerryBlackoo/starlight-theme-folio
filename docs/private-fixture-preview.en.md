[中文](private-fixture-preview.md)

# Local-only private fixture preview (F-038)

This small runnable access-boundary fixture is separate from the public Astro build. It serves one repository-authored synthetic plain-text note. It does not select files, a real private archive, private assets, search indexes, export endpoints, MCP, or user credentials. The public demo continues to use its existing public-only archive contract and synthetic/public material.

## Run locally

Use Node.js 24 at the repository root, on a POSIX host:

```sh
node scripts/private-fixture-preview.ts
```

The process creates a fresh private temporary directory (mode 0700) with a random session-only bearer token file (mode 0600), then listens on an ephemeral port on `127.0.0.1` only. Its local terminal displays the host, port and token file location, not the token. No file/directory argument or remote binding is supported.

The sole path, `GET /private-fixture`, requires that exact token in an Authorization header. Missing or incorrect tokens fail closed; other paths and methods are not served. Requests with an unexpected Host or an Origin header are denied. Responses disable caching. No user data or real physical device is needed.

For an actual self-contained authorized/unauthorized request demonstration, including token/directory permissions and shutdown cleanup:

```sh
node --test tests/private-fixture-preview.test.ts
```

For the related public-demo separation audit, use the original locked build:

```sh
bun install --frozen-lockfile
bun run build
FOLIO_PUBLIC_FIXTURE_DIST="$PWD/dist" node --test tests/private-fixture-preview.test.ts
```

Stop the local process with Ctrl-C. On ordinary shutdown, its own session token file and empty temporary directory are removed; an interrupted process's previous token cannot authorize a new session. Do not copy it into source control or public build outputs.

## Limitations

This is minimal local fixture authentication, not a real personal-content renderer or production identity provider. A same-user process can read this session token; loopback is not a substitute for authenticated access control outside this process, TLS, identity management, revocation, per-resource rights enforcement, hardened hosting, or a real deployment. Do not expose it through a tunnel, forwarding, reverse proxy or public interface. No actual private learning data, rendering, browser login, global raw/index/asset/print/MCP service, production deployment, or private policy permission is created.
