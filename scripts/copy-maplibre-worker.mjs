import { access, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

const sourcePath = path.join(
  process.cwd(),
  "node_modules",
  "maplibre-gl",
  "dist",
  "maplibre-gl-worker.mjs",
);
const targetDir = path.join(process.cwd(), "public", "vendor");
const targetPath = path.join(targetDir, "maplibre-gl-worker.mjs");

try {
  await access(sourcePath);
} catch {
  console.error(`MapLibre worker file not found at ${sourcePath}. Run pnpm install first.`);
  process.exit(1);
}

await mkdir(targetDir, { recursive: true });
await copyFile(sourcePath, targetPath);
