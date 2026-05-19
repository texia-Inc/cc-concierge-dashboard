#!/usr/bin/env node

import fs from "fs";
import path from "path";
import { startServer } from "../server/server.js";

const args = process.argv.slice(2);

if (args.includes("--help") || args.includes("-h")) {
  console.log(`
  cc-concierge-dashboard

  Usage:
    cc-concierge-dashboard [options]

  Options:
    -p, --port <number>  Port number (default: 3941)
    -d, --dir <path>     Directory to search for .concierge/ (default: cwd)
    --no-open            Don't open browser automatically
    -h, --help           Show this help
    -v, --version        Show version
  `);
  process.exit(0);
}

if (args.includes("--version") || args.includes("-v")) {
  const pkg = JSON.parse(
    fs.readFileSync(new URL("../package.json", import.meta.url), "utf-8")
  );
  console.log(pkg.version);
  process.exit(0);
}

function getArg(flag1, flag2, defaultValue) {
  let idx = args.indexOf(flag1);
  if (idx === -1) idx = args.indexOf(flag2);
  if (idx !== -1 && idx + 1 < args.length) return args[idx + 1];
  return defaultValue;
}

const port = parseInt(getArg("-p", "--port", "3941"), 10);
const baseDir = path.resolve(getArg("-d", "--dir", process.cwd()));
const noOpen = args.includes("--no-open");

function findConciergeDir(startDir, maxDepth = 5) {
  let dir = startDir;
  for (let i = 0; i < maxDepth; i++) {
    const candidate = path.join(dir, ".concierge");
    if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
      return candidate;
    }
    const parent = path.dirname(dir);
    if (parent === dir) break;
    dir = parent;
  }
  return null;
}

const conciergeDir = findConciergeDir(baseDir);

if (!conciergeDir) {
  console.error(`\n  .concierge/ folder not found.`);
  console.error(`  Run /concierge in Claude Code first to create your team.\n`);
  console.error(`  Searched from: ${baseDir}\n`);
  process.exit(1);
}

console.log(`\n  cc-concierge dashboard`);
console.log(`  Watching: ${conciergeDir}\n`);

startServer({ conciergeDir, port });

if (!noOpen) {
  import("open")
    .then((mod) => mod.default(`http://localhost:${port}`))
    .catch(() => {});
}
