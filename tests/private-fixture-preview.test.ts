/** Real isolated loopback fixture process and public-dist boundary smoke. */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, lstatSync, readFileSync, readdirSync } from "node:fs";
import { request } from "node:http";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { archiveRenderFixture } from "../fixtures/archive-render-fixture.mjs";
import { validateArchiveExchange } from "../src/lib/archive-adapter.ts";
import type { TrustedArchivePin } from "../src/lib/archive-adapter.ts";

const script = fileURLToPath(new URL("../scripts/private-fixture-preview.ts", import.meta.url));
const marker = "FOLIO_LOCAL_SYNTHETIC_PRIVATE_FIXTURE_ONLY_V1";
type Descriptor = { host: string; port: number; tokenFile: string; scope: string };

test(
  "actual loopback session denies unauthorized requests; sole private fixture route is read-only",
  {
    timeout: 15000,
  },
  async () => {
    const child = spawn(process.execPath, [script], { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "",
      stderr = "";
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stderr.on("data", text => {
      stderr += text;
    });
    const exited = new Promise<number | null>(resolve => child.once("exit", resolve));
    let tokenFile: string | undefined;
    try {
      const descriptor = await new Promise<Descriptor>((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error("Local fixture startup timeout")), 5000);
        const stop = () => clearTimeout(timer);
        child.once("error", error => {
          stop();
          reject(error);
        });
        child.once("exit", () => {
          stop();
          reject(new Error("Local fixture stopped before startup"));
        });
        child.stdout.on("data", text => {
          stdout += text;
          const newline = stdout.indexOf("\n");
          if (newline !== -1) {
            stop();
            try {
              resolve(JSON.parse(stdout.slice(0, newline)));
            } catch {
              reject(new Error("Invalid local descriptor"));
            }
          }
        });
      });
      assert.equal(descriptor.host, "127.0.0.1");
      assert.equal(descriptor.scope, "synthetic-local-private-fixture-only");
      assert.ok(descriptor.port > 0 && descriptor.port <= 65535);
      tokenFile = descriptor.tokenFile;
      const dir = lstatSync(dirname(tokenFile));
      const f = lstatSync(tokenFile);
      assert.ok(dir.isDirectory() && f.isFile());
      assert.equal(dir.mode & 0o777, 0o700);
      assert.equal(f.mode & 0o777, 0o600);
      if (process.getuid !== undefined) {
        assert.equal(dir.uid, process.getuid());
        assert.equal(f.uid, process.getuid());
      }
      const token = readFileSync(tokenFile, "utf8").trim();
      assert.ok(/^[0-9a-f]{64}$/.test(token));
      assert.ok(!stdout.includes(token));
      const auth = { Authorization: "Bearer " + token };
      const get = (path: string, headers: Record<string, string> = {}, method = "GET") =>
        new Promise<{ status: number; body: string; cache: string | undefined }>(
          (resolve, reject) => {
            const req = request(
              {
                host: "127.0.0.1",
                port: descriptor.port,
                path,
                method,
                headers,
                timeout: 3000,
                agent: false,
              },
              res => {
                let body = "";
                res.setEncoding("utf8");
                res.on("data", text => {
                  body += text;
                });
                res.on("end", () =>
                  resolve({
                    status: res.statusCode ?? 0,
                    body,
                    cache: res.headers["cache-control"],
                  })
                );
              }
            );
            req.on("timeout", () => req.destroy(new Error("Local request timeout")));
            req.on("error", reject);
            req.end();
          }
        );

      // Sequential requests respect the server's deliberately small connection cap.
      const denied = [
        await get("/private-fixture"),
        await get("/private-fixture", { Authorization: "Bearer " + "0".repeat(64) }),
        await get("/private-fixture", { ...auth, Origin: "https://synthetic-denied.invalid" }),
        await get("/private-fixture", { ...auth, Host: "synthetic-denied.invalid" }),
        await get("/private-fixture", auth, "POST"),
        await get("/assets/fixture", auth),
        await get("/search", auth),
        await get("/raw", auth),
        await get("/mcp", auth),
        await get("/private-fixture?file=synthetic-denied", auth),
      ];
      assert.deepEqual(
        denied.map(item => item.status),
        [401, 401, 403, 403, 405, 404, 404, 404, 404, 404]
      );
      assert.ok(denied.every(item => !item.body.includes(marker)));
      assert.ok(denied.every(item => item.cache === "no-store"));
      const permitted = await get("/private-fixture", auth);
      assert.equal(permitted.status, 200);
      assert.equal(permitted.cache, "no-store");
      assert.ok(permitted.body.startsWith(marker + "\n"));
      assert.ok(!permitted.body.includes(token));
    } finally {
      child.kill("SIGTERM");
      const timeout = setTimeout(() => child.kill("SIGKILL"), 3000);
      try {
        await exited;
      } finally {
        clearTimeout(timeout);
      }
    }
    assert.equal(stderr, "");
    assert.ok(tokenFile !== undefined && !existsSync(tokenFile) && !existsSync(dirname(tokenFile)));
  }
);

test("existing public consumer rejects an explicitly repinned private audience", () => {
  const fixture = archiveRenderFixture();
  const manifest = JSON.parse(Buffer.from(fixture.files.get("manifest.json")).toString("utf8"));
  manifest.audience = "private";
  const raw = Buffer.from(JSON.stringify(manifest));
  fixture.files.set("manifest.json", raw);
  const pin = {
    ...fixture.pin,
    manifestSha256: createHash("sha256").update(raw).digest("hex"),
  } as TrustedArchivePin;
  assert.throws(() => validateArchiveExchange(fixture.files, pin), /destination-version/);
  assert.throws(
    () =>
      validateArchiveExchange(fixture.files, {
        ...pin,
        audience: "private",
      } as unknown as TrustedArchivePin),
    /trusted-pin/
  );
});

const dist = process.env.FOLIO_PUBLIC_FIXTURE_DIST;
test("actual public demo build excludes the local protected fixture", { skip: !dist }, () => {
  let files = 0,
    total = 0;
  const visit = (directory: string) => {
    for (const entry of readdirSync(directory, { withFileTypes: true })) {
      const path = join(directory, entry.name);
      assert.ok(!entry.isSymbolicLink(), "unexpected public-dist symlink");
      if (entry.isDirectory()) {
        visit(path);
        continue;
      }
      assert.ok(entry.isFile());
      const size = lstatSync(path).size;
      files += 1;
      total += size;
      assert.ok(files <= 20000 && total <= 256 * 1024 * 1024, "public-dist audit size limit");
      assert.ok(
        !readFileSync(path).includes(Buffer.from(marker)),
        "local fixture in public output"
      );
      assert.ok(!entry.name.includes("private-fixture-preview"));
    }
  };
  visit(dist!);
  assert.ok(files > 0);
  for (const path of ["private-fixture", "private-fixture-preview", "token"])
    assert.equal(existsSync(join(dist!, path)), false);
});
