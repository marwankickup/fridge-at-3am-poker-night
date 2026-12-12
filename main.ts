// The Fridge at 3 A.M. — poker night on the middle shelf.
// Node standard library only. Copies the bundled entry.png to the output
// directory (MAKEFUN_OUTPUT_DIR, or /output when that is not set).
import { copyFileSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024; // 1 MiB gate
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

const botDir = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botDir, "entry.png");
const targetPath = join(outputDir, "entry.png");

const size = statSync(sourcePath).size;
if (size > MAX_BYTES) {
  throw new Error(`entry.png is ${size} bytes, over the 1 MiB limit`);
}

const header = readFileSync(sourcePath).subarray(0, PNG_SIGNATURE.length);
if (!header.equals(PNG_SIGNATURE)) {
  throw new Error("entry.png does not start with a PNG signature");
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);
console.log(`Wrote ${targetPath} (${size} bytes)`);
