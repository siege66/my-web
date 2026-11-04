const fs = require("node:fs/promises");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const intervalMs = 5_000;
const durationMs = 6 * 60 * 60 * 1_000;
const allowedExtensions = new Set([".html", ".css", ".js", ".mjs", ".cjs", ".php"]);
const excludedDirectories = new Set([
  ".git",
  ".next",
  ".cache",
  "build",
  "cache",
  "coverage",
  "dist",
  "generated",
  "images",
  "node_modules",
  "storage",
  "temp",
  "tmp",
  "uploads",
  "vendor",
]);

async function findSourceFiles(directory) {
  const entries = await fs.readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const entryPath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      if (!excludedDirectories.has(entry.name.toLowerCase())) {
        files.push(...(await findSourceFiles(entryPath)));
      }
    } else if (entry.isFile() && allowedExtensions.has(path.extname(entry.name).toLowerCase())) {
      files.push(entryPath);
    }
  }

  return files;
}

function sleep(milliseconds) {
  return new Promise((resolve) => setTimeout(resolve, milliseconds));
}

async function main() {
  const files = await findSourceFiles(root);

  if (files.length === 0) {
    throw new Error("No eligible source files were found.");
  }

  console.log(`Dry run: found ${files.length} eligible source files. No files will be changed.`);
  const endTime = Date.now() + durationMs;

  while (Date.now() < endTime) {
    const selectedFile = files[Math.floor(Math.random() * files.length)];
    console.log(`${new Date().toISOString()} Would update: ${path.relative(root, selectedFile)}`);
    await sleep(Math.min(intervalMs, endTime - Date.now()));
  }

  console.log("Dry run complete.");
}

main().catch((error) => {
  console.error("Random update dry run failed:", error);
  process.exitCode = 1;
});
