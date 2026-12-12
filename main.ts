// The Fridge at 3 A.M. — poker night on the middle shelf.
// Node standard library only. Validates the bundled entry.png against the
// competition gate (whole PNG, at most 1 MiB, at most 1024x1024) and copies
// it to the output directory (MAKEFUN_OUTPUT_DIR, or /output when unset).
import { copyFileSync, mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const MAX_BYTES = 1024 * 1024; // 1 MiB gate
const MAX_DIMENSION = 1024; // 1024x1024 gate
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
// Every complete PNG ends with the empty IEND chunk: length 0, "IEND", CRC.
const PNG_IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

const botDir = process.env.MAKEFUN_BOT_DIR ?? dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const sourcePath = join(botDir, "entry.png");
const targetPath = join(outputDir, "entry.png");

function fail(message: string): never {
  console.error(`entry.png rejected: ${message}`);
  process.exit(1);
}

let png: Buffer;
try {
  png = readFileSync(sourcePath);
} catch {
  fail(`cannot read ${sourcePath}`);
}

if (png.length > MAX_BYTES) {
  fail(`${png.length} bytes exceeds the 1 MiB (${MAX_BYTES} byte) limit`);
}
if (png.length < PNG_SIGNATURE.length + 25 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) {
  fail("missing PNG signature — not a PNG file");
}
if (!png.subarray(png.length - PNG_IEND.length).equals(PNG_IEND)) {
  fail("missing IEND chunk — file is truncated");
}

// The first chunk after the signature must be IHDR; width and height are
// big-endian uint32s at byte offsets 16 and 20.
if (png.toString("ascii", 12, 16) !== "IHDR") {
  fail("first chunk is not IHDR — malformed PNG header");
}
const width = png.readUInt32BE(16);
const height = png.readUInt32BE(20);
if (width === 0 || height === 0) {
  fail(`invalid dimensions ${width}x${height}`);
}
if (width > MAX_DIMENSION || height > MAX_DIMENSION) {
  fail(`${width}x${height} exceeds the ${MAX_DIMENSION}x${MAX_DIMENSION} limit`);
}

mkdirSync(outputDir, { recursive: true });
copyFileSync(sourcePath, targetPath);
console.log(`Wrote ${targetPath} (${png.length} bytes, ${width}x${height} PNG)`);
