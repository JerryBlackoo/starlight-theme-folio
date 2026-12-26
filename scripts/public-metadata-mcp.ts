/** Local, fixture-only MCP stdio entry point. No network, archive input or body access. */
import { once } from "node:events";
import { fixturePublicMetadataFeeds } from "../src/lib/public-metadata-feed.ts";

const protocolVersion = "2025-06-18";
const maxMessageBytes = 32 * 1024;
const name = "list_public_fixture_catalog";
const tool = {
  name,
  description: "List titles and source links from the repository-owned synthetic public catalog.",
  inputSchema: { type: "object", properties: {}, additionalProperties: false },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
};
type Id = string | number | null;
type ObjectValue = Record<string, unknown>;
const isObject = (v: unknown): v is ObjectValue =>
  v !== null && typeof v === "object" && !Array.isArray(v);
const has = (v: ObjectValue, key: string) => Object.hasOwn(v, key);
const isId = (v: unknown): v is Exclude<Id, null> =>
  (typeof v === "string" && v.length <= 256) || (typeof v === "number" && Number.isSafeInteger(v));
const onlyKeys = (value: ObjectValue, keys: string[]) =>
  Object.keys(value).every(key => keys.includes(key));
const emptyParams = (p: ObjectValue) =>
  onlyKeys(p, ["_meta"]) && (!has(p, "_meta") || isObject(p._meta));

const response = (id: Id, result: unknown) => ({ jsonrpc: "2.0", id, result });
const error = (id: Id, code: number, message: string) => ({
  jsonrpc: "2.0",
  id,
  error: { code, message },
});
type Reply = ReturnType<typeof response> | ReturnType<typeof error> | undefined;

/** Fixed session lifecycle and allowlist; none of the client's parameters
 * select files, resources, network locations or a projection input.
 */
function session() {
  const catalog = fixturePublicMetadataFeeds().markdown;
  let phase: "new" | "negotiated" | "ready" = "new";
  return (value: unknown): Reply => {
    if (!isObject(value) || value.jsonrpc !== "2.0" || typeof value.method !== "string") {
      return error(null, -32600, "Invalid request");
    }
    const notification = !has(value, "id");
    if (!notification && !isId(value.id)) return error(null, -32600, "Invalid request ID");
    const id = notification ? null : (value.id as Exclude<Id, null>);
    if (notification) {
      if (
        value.method === "notifications/initialized" &&
        phase === "negotiated" &&
        (value.params === undefined || (isObject(value.params) && emptyParams(value.params)))
      ) {
        phase = "ready";
      }
      // Notifications do not get JSON-RPC responses.
      return undefined;
    }
    if (value.params !== undefined && !isObject(value.params)) {
      return error(id, -32602, "Invalid params");
    }
    const p = value.params ?? {};
    if (value.method === "ping") {
      return emptyParams(p) ? response(id, {}) : error(id, -32602, "Invalid params");
    }
    if (value.method === "initialize") {
      if (phase !== "new") return error(id, -32600, "Already initialized");
      if (
        typeof p.protocolVersion !== "string" ||
        !isObject(p.capabilities) ||
        !isObject(p.clientInfo) ||
        typeof p.clientInfo.name !== "string" ||
        typeof p.clientInfo.version !== "string"
      ) {
        return error(id, -32602, "Invalid initialize params");
      }
      phase = "negotiated";
      // If the client requests another version, negotiate our sole supported version.
      return response(id, {
        protocolVersion,
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: "folio-public-fixture-metadata", version: "0.1.0" },
      });
    }
    if (phase !== "ready") return error(id, -32000, "Session not initialized");
    if (value.method === "tools/list") {
      if (!emptyParams(p)) return error(id, -32602, "Invalid tool list params");
      return response(id, { tools: [tool] });
    }
    if (value.method === "tools/call") {
      if (
        !onlyKeys(p, ["name", "arguments", "_meta"]) ||
        (has(p, "_meta") && !isObject(p._meta)) ||
        p.name !== name ||
        (p.arguments !== undefined &&
          (!isObject(p.arguments) || Object.keys(p.arguments).length !== 0))
      ) {
        return error(id, -32602, "Unknown tool or invalid arguments");
      }
      return response(id, { content: [{ type: "text", text: catalog }], isError: false });
    }
    return error(id, -32601, "Method not found");
  };
}

async function send(reply: Reply) {
  if (reply !== undefined && !process.stdout.write(JSON.stringify(reply) + "\n")) {
    await once(process.stdout, "drain");
  }
}

async function main() {
  if (process.argv.length !== 2) throw new Error("Unexpected CLI arguments");
  const handle = session();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let parts: Buffer[] = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    const bytes = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    let start = 0;
    while (start < bytes.length) {
      const newline = bytes.indexOf(10, start);
      const segment = bytes.subarray(start, newline === -1 ? bytes.length : newline);
      size += segment.length;
      if (size > maxMessageBytes) {
        await send(error(null, -32600, "Message exceeds the fixed size limit"));
        return;
      }
      parts.push(segment);
      if (newline === -1) break;
      let value: unknown;
      let parsed = false;
      try {
        value = JSON.parse(decoder.decode(Buffer.concat(parts, size)));
        parsed = true;
      } catch {
        await send(error(null, -32700, "Parse error"));
      }
      parts = [];
      size = 0;
      start = newline + 1;
      if (parsed) await send(handle(value));
    }
  }
  if (size !== 0) await send(error(null, -32700, "Unterminated message"));
}

main().catch(() => {
  // Never echo client input, paths or exception details.
  process.stderr.write("Public fixture MCP server stopped.\n");
  process.exitCode = 1;
});
