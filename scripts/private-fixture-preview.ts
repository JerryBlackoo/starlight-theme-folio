/** Explicitly local and synthetic. Never serves a directory or user archive. */
import { randomBytes, timingSafeEqual } from "node:crypto";
import { createServer } from "node:http";
import { chmodSync, lstatSync, mkdtempSync, rmdirSync, unlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const loopback = "127.0.0.1";
const localPath = "/private-fixture";
const fixtureBody =
  "FOLIO_LOCAL_SYNTHETIC_PRIVATE_FIXTURE_ONLY_V1\n" +
  "This original demonstration note exists only in the local protected preview.\n";
const headers = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'; sandbox",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

function start() {
  if (process.argv.length !== 2) throw new Error("No arguments supported");
  // Owner-only ephemeral token for this one synthetic subprocess. Neither a
  // configurable archive path nor the token itself is accepted from a client.
  const directory = mkdtempSync(join(tmpdir(), "folio-private-fixture-"));
  chmodSync(directory, 0o700);
  const directoryStat = lstatSync(directory);
  const tokenFile = join(directory, "token");
  const token = randomBytes(32).toString("hex");
  let tokenStat: ReturnType<typeof lstatSync> | undefined;
  function cleanup() {
    try {
      const d = lstatSync(directory);
      if (!d.isDirectory() || d.dev !== directoryStat.dev || d.ino !== directoryStat.ino) return;
      if (tokenStat !== undefined) {
        const f = lstatSync(tokenFile);
        if (!f.isFile() || f.dev !== tokenStat.dev || f.ino !== tokenStat.ino) return;
        unlinkSync(tokenFile);
        tokenStat = undefined;
      }
      rmdirSync(directory);
    } catch {
      // Never remove an unexpected path or expose token details in an error.
    }
  }
  try {
    if (
      !directoryStat.isDirectory() ||
      (directoryStat.mode & 0o777) !== 0o700 ||
      (process.getuid !== undefined && directoryStat.uid !== process.getuid())
    ) {
      throw new Error("Owner-only directory unavailable");
    }
    writeFileSync(tokenFile, token + "\n", { mode: 0o600, flag: "wx" });
    tokenStat = lstatSync(tokenFile);
    if (
      !tokenStat.isFile() ||
      (tokenStat.mode & 0o777) !== 0o600 ||
      (process.getuid !== undefined && tokenStat.uid !== process.getuid())
    ) {
      throw new Error("Owner-only token unavailable");
    }
    let expectedHost = "";
    const server = createServer(
      {
        maxHeaderSize: 4096,
        headersTimeout: 5000,
        requestTimeout: 5000,
        keepAliveTimeout: 1000,
      },
      (request, response) => {
        const send = (status: number, body: string, extra: Record<string, string> = {}) => {
          response.writeHead(status, { ...headers, ...extra });
          response.end(body);
        };
        if (
          request.socket.remoteAddress !== loopback ||
          request.headers.host !== expectedHost ||
          request.headers.origin !== undefined
        )
          return send(403, "Forbidden\n");
        const supplied = request.headers.authorization;
        if (
          typeof supplied !== "string" ||
          !/^Bearer [0-9a-f]{64}$/.test(supplied) ||
          !timingSafeEqual(Buffer.from(supplied.slice(7)), Buffer.from(token))
        )
          return send(401, "Unauthorized\n", { "WWW-Authenticate": "Bearer" });
        if (request.method !== "GET") return send(405, "Method not allowed\n", { Allow: "GET" });
        if (request.url !== localPath) return send(404, "Not found\n");
        // Sole fixed private fixture projection. No local path or URL resolution.
        return send(200, fixtureBody);
      }
    );
    server.maxConnections = 8;
    const shutdown = () => {
      server.close(() => {
        cleanup();
      });
      server.closeAllConnections();
    };
    process.once("SIGINT", shutdown);
    process.once("SIGTERM", shutdown);
    process.once("exit", cleanup);
    server.once("error", () => {
      cleanup();
      process.stderr.write("Local synthetic private preview unavailable.\n");
      process.exitCode = 1;
    });
    server.listen(0, loopback, () => {
      const address = server.address();
      if (address === null || typeof address === "string" || address.address !== loopback) {
        shutdown();
        process.exitCode = 1;
        return;
      }
      expectedHost = `${loopback}:${address.port}`;
      // A file location, not the bearer token, is shown in the local terminal.
      process.stdout.write(
        JSON.stringify({
          host: loopback,
          port: address.port,
          tokenFile,
          scope: "synthetic-local-private-fixture-only",
        }) + "\n"
      );
    });
  } catch {
    cleanup();
    throw new Error("Local preview setup failed");
  }
}

try {
  start();
} catch {
  process.stderr.write("Local synthetic private preview unavailable.\n");
  process.exitCode = 1;
}
