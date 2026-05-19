import fs from "fs";
import path from "path";
import {
  readMarkdown,
  dirLatestMtime,
  countOpenItems,
  listMdFiles,
} from "./parser.js";

const CONCIERGE_DEPT = "concierge";
const FINANCE_DEPT = "finance";

/**
 * Scan a .concierge/ directory and produce structured dashboard data.
 *
 * Shape:
 * {
 *   available, conciergeDir,
 *   companyInfo: { frontmatter, body } | null,
 *   root: { frontmatter, body } | null,
 *   concierge: { exists, openTodos, todosLatest, inboxLatest, notesLatest },
 *   departments: [{ id, name, role, type, description, openTodos, todosLatest, ... }],
 *   finance: { months: [{ month, path, openItems, mtime }] },
 *   recentDecisions: [{ date, path }],
 * }
 */
export function scan(conciergeDir) {
  if (!conciergeDir || !fs.existsSync(conciergeDir)) {
    return {
      available: false,
      conciergeDir: null,
      companyInfo: null,
      root: null,
      concierge: null,
      departments: [],
      finance: { months: [] },
      recentDecisions: [],
    };
  }

  const root = readMarkdown(path.join(conciergeDir, "CLAUDE.md"));
  const companyInfo = readMarkdown(path.join(conciergeDir, "company-info.md"));

  // Concierge dept (front desk)
  const conciergeDeptDir = path.join(conciergeDir, CONCIERGE_DEPT);
  const concierge = {
    exists: fs.existsSync(conciergeDeptDir),
    openTodos: countOpenItems(path.join(conciergeDeptDir, "todos")),
    todosLatest: dirLatestMtime(path.join(conciergeDeptDir, "todos")),
    inboxLatest: dirLatestMtime(path.join(conciergeDeptDir, "inbox")),
    notesLatest: dirLatestMtime(path.join(conciergeDeptDir, "notes")),
  };

  // Other departments
  const departments = [];
  for (const entry of fs.readdirSync(conciergeDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    if (entry.name === CONCIERGE_DEPT) continue;
    if (entry.name.startsWith(".") || entry.name.startsWith("_")) continue;

    const deptDir = path.join(conciergeDir, entry.name);
    const claudeMd = readMarkdown(path.join(deptDir, "CLAUDE.md"));
    const fm = claudeMd?.frontmatter || {};

    departments.push({
      id: entry.name,
      name: fm.name || entry.name,
      role: fm.role || entry.name,
      type: fm.type || "department",
      description: extractDescription(claudeMd?.body),
      openTodos: countOpenItems(path.join(deptDir, "todos")),
      openInbox: countOpenItems(path.join(deptDir, "inbox")),
      todosLatest: dirLatestMtime(path.join(deptDir, "todos")),
      inboxLatest: dirLatestMtime(path.join(deptDir, "inbox")),
      notesLatest: dirLatestMtime(path.join(deptDir, "notes")),
      // Finance-only: monthly KPI presence
      hasMonthly: entry.name === FINANCE_DEPT && fs.existsSync(path.join(deptDir, "monthly")),
    });
  }

  // Sort departments: concierge implied first (not in this list), finance last, rest alphabetical
  departments.sort((a, b) => {
    if (a.id === FINANCE_DEPT) return 1;
    if (b.id === FINANCE_DEPT) return -1;
    return a.id.localeCompare(b.id);
  });

  // Finance monthly KPIs
  const monthlyDir = path.join(conciergeDir, FINANCE_DEPT, "monthly");
  const months = [];
  if (fs.existsSync(monthlyDir)) {
    for (const f of listMdFiles(monthlyDir)) {
      const fullPath = path.join(monthlyDir, f);
      const md = readMarkdown(fullPath);
      months.push({
        month: f.replace(/\.md$/, ""),
        path: `${FINANCE_DEPT}/monthly/${f}`,
        mtime: fs.statSync(fullPath).mtime.toISOString(),
        frontmatter: md?.frontmatter || {},
        bodyExcerpt: md?.body?.slice(0, 600) || "",
      });
    }
    // Sort descending by month string (YYYY-MM)
    months.sort((a, b) => b.month.localeCompare(a.month));
  }

  // Recent decisions (concierge/notes/*decisions*.md, newest first)
  const notesDir = path.join(conciergeDeptDir, "notes");
  const recentDecisions = [];
  if (fs.existsSync(notesDir)) {
    for (const f of listMdFiles(notesDir)) {
      if (!/decision/i.test(f)) continue;
      const fullPath = path.join(notesDir, f);
      recentDecisions.push({
        file: f,
        path: `${CONCIERGE_DEPT}/notes/${f}`,
        mtime: fs.statSync(fullPath).mtime.toISOString(),
      });
    }
    recentDecisions.sort((a, b) => b.mtime.localeCompare(a.mtime));
  }

  return {
    available: true,
    conciergeDir,
    companyInfo: companyInfo
      ? { frontmatter: companyInfo.frontmatter, body: companyInfo.body }
      : null,
    root: root ? { frontmatter: root.frontmatter, body: root.body } : null,
    concierge,
    departments,
    finance: { months },
    recentDecisions: recentDecisions.slice(0, 10),
  };
}

function extractDescription(body) {
  if (!body) return null;
  const lines = body.split("\n").map((l) => l.trim());
  // skip leading headings, take first non-heading non-empty line
  for (const line of lines) {
    if (!line) continue;
    if (line.startsWith("#")) continue;
    return line.slice(0, 200);
  }
  return null;
}
