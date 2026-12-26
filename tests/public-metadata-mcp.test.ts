/** Genuine subprocess smoke for the fixed local stdio fixture tool. */
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { fixturePublicMetadataFeeds } from "../src/lib/public-metadata-feed.ts";

const script = fileURLToPath(new URL("../scripts/public-metadata-mcp.ts", import.meta.url));
const initialize = (protocolVersion = "2025-06-18") => ({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: {
    protocolVersion,
    clientInfo: { name: "owned synthetic smoke", version: "1" },
    capabilities: {},
  },
});
const ready = { jsonrpc: "2.0", method: "notifications/initialized" };
const request = (id: number, method: string, params?: unknown) => ({
  jsonrpc: "2.0",
  id,
  method,
  ...(params === undefined ? {} : { params }),
});
const tool = "list_public_fixture_catalog";

function run(lines: (string | object)[]) {
  const result = spawnSync(process.execPath, [script], {
    input:
      lines.map(line => (typeof line === "string" ? line : JSON.stringify(line))).join("\n") + "\n",
    encoding: "utf8",
    timeout: 5000,
    maxBuffer: 64 * 1024,
  });
  assert.equal(result.error, undefined);
  assert.equal(result.status, 0);
  assert.equal(result.stderr, "");
  return result.stdout
    .trim()
    .split("\n")
    .map(line => JSON.parse(line));
}

test("real stdio MCP session exposes one fixed read-only catalog tool", () => {
  const result = run([
    initialize(),
    ready,
    request(2, "ping"),
    request(3, "tools/list", {}),
    request(4, "tools/call", { name: tool, arguments: {} }),
  ]);
  assert.deepEqual(
    result.map(r => r.id),
    [1, 2, 3, 4]
  );
  assert.equal(result[0].result.protocolVersion, "2025-06-18");
  assert.deepEqual(result[0].result.capabilities, { tools: { listChanged: false } });
  assert.deepEqual(result[1].result, {});
  assert.equal(result[2].result.tools.length, 1);
  const listed = result[2].result.tools[0];
  assert.equal(listed.name, tool);
  assert.deepEqual(listed.inputSchema, {
    type: "object",
    properties: {},
    additionalProperties: false,
  });
  assert.equal(listed.annotations.readOnlyHint, true);
  assert.equal(listed.annotations.openWorldHint, false);
  const output = result[3].result;
  assert.deepEqual(output, {
    content: [{ type: "text", text: fixturePublicMetadataFeeds().markdown }],
    isError: false,
  });
  assert.ok(!JSON.stringify(output).includes("Answer: five."));
  assert.ok(!JSON.stringify(output).includes("proof-math"));
});

test("lifecycle and input allowlist deny any other catalog or resource access", () => {
  const result = run([
    request(8, "tools/list"),
    initialize("2024-11-05"),
    request(9, "tools/call", { name: tool }),
    ready,
    request(10, "tools/call", { name: tool, arguments: { path: "synthetic-denied.txt" } }),
    request(11, "tools/call", {
      name: tool,
      arguments: { url: "https://synthetic-denied.invalid/" },
    }),
    request(12, "tools/call", { name: "arbitrary_read", arguments: {} }),
    request(13, "resources/read", { uri: "synthetic-denied" }),
    request(14, "tools/call", { name: tool, privateArchive: "synthetic-denied" }),
    request(15, "tools/list", { cursor: "synthetic-denied" }),
    request(16, "tools/call", { name: tool }),
  ]);
  assert.deepEqual(
    result.map(r => r.error?.code ?? null),
    [-32000, null, -32000, -32602, -32602, -32602, -32601, -32602, -32602, null]
  );
  assert.equal(result[1].result.protocolVersion, "2025-06-18");
  assert.equal(result.at(-1).result.content[0].text, fixturePublicMetadataFeeds().markdown);
  assert.ok(!JSON.stringify(result).includes("synthetic-denied"));
});

test("malformed and oversized input stays bounded without echoing data", () => {
  const result = run([
    "{malformed",
    "[]",
    { jsonrpc: "2.0", id: null, method: "initialize" },
    "x".repeat(32 * 1024 + 1),
  ]);
  assert.deepEqual(
    result.map(r => r.error.code),
    [-32700, -32600, -32600, -32600]
  );
  assert.ok(!JSON.stringify(result).includes("malformed"));
  assert.equal(JSON.stringify(result).length < 1000, true);
});
