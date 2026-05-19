import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { scan } from "./scanner.js";
import { createWatcher } from "./watcher.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.join(__dirname, "..", "dist");

export function startServer({ conciergeDir, port }) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  const sseClients = new Set();

  let dashboardData = scan(conciergeDir);

  createWatcher(conciergeDir, () => {
    dashboardData = scan(conciergeDir);
    for (const res of sseClients) {
      res.write(`event: update\ndata: ${JSON.stringify(dashboardData)}\n\n`);
    }
  });

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
  }

  app.get("/api/status", (_req, res) => {
    res.json({
      available: true,
      conciergeDir,
      cwd: process.cwd(),
      version: readVersion(),
    });
  });

  app.get("/api/dashboard", (_req, res) => {
    res.json(dashboardData);
  });

  app.get("/api/file", (req, res) => {
    const filePath = req.query.path;
    if (!filePath) return res.status(400).json({ error: "path required" });
    const safePath = path.normalize(filePath).replace(/\.\./g, "");
    const fullPath = path.join(conciergeDir, safePath);
    if (!fullPath.startsWith(conciergeDir)) {
      return res.status(403).json({ error: "Access denied" });
    }
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ error: "File not found" });
    }
    const content = fs.readFileSync(fullPath, "utf-8");
    res.json({ path: safePath, content });
  });

  app.get("/api/events", (req, res) => {
    res.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });
    res.write(`event: connected\ndata: {}\n\n`);
    sseClients.add(res);
    req.on("close", () => sseClients.delete(res));
  });

  app.get("*", (_req, res) => {
    const indexPath = path.join(distDir, "index.html");
    if (fs.existsSync(indexPath)) {
      res.sendFile(indexPath);
    } else {
      res.status(404).send("Build not found. Run 'npm run build' first.");
    }
  });

  app.listen(port, () => {
    console.log(`  http://localhost:${port}\n`);
  });
}

function readVersion() {
  try {
    const pkg = JSON.parse(
      fs.readFileSync(new URL("../package.json", import.meta.url), "utf-8")
    );
    return pkg.version;
  } catch {
    return "unknown";
  }
}
