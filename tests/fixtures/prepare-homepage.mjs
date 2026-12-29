import fs from "node:fs/promises";
import { join, resolve } from "node:path";
import { activateArchive } from "../../scripts/import-archive.mjs";
import { writePackage } from "./archive-import-fixture.mjs";
import { homepageFixture } from "./homepage-fixture.mjs";

const [directory, mode] = process.argv.slice(2);
if (!directory || !["available", "categories-only", "empty", "inactive"].includes(mode)) {
  throw new Error("Expected a fresh fixture directory and available, categories-only, empty or inactive mode");
}
const root = resolve(directory);
await fs.mkdir(root, { mode: 0o700 });
const storeDirectory = join(root, "store");
await fs.mkdir(storeDirectory, { mode: 0o700 });
let activation = null;
let pin = null;
if (mode !== "inactive") {
  const input = homepageFixture(mode);
  pin = input.pin;
  await writePackage(join(root, "input"), input.files);
  activation = await activateArchive({ inputDirectory: join(root, "input"), storeDirectory, pin });
  if (activation.status !== "ACTIVATED") throw new Error("Original fixture did not activate");
}
await fs.writeFile(
  join(root, "receipt.json"),
  JSON.stringify({ mode, pin, activation, source: "original-public-synthetic" }, null, 2) + "\n"
);
