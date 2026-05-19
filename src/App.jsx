import React, { useEffect, useState } from "react";
import Overview from "./components/Overview.jsx";
import KPI from "./components/KPI.jsx";

const TABS = ["overview", "kpi"];

export default function App() {
  const [tab, setTab] = useState("overview");
  const [status, setStatus] = useState(null);
  const [dashboard, setDashboard] = useState(null);

  useEffect(() => {
    fetch("/api/status")
      .then((r) => r.json())
      .then(setStatus);
    fetch("/api/dashboard")
      .then((r) => r.json())
      .then(setDashboard);

    const es = new EventSource("/api/events");
    es.addEventListener("update", (e) => {
      try {
        setDashboard(JSON.parse(e.data));
      } catch { /* empty */ }
    });
    return () => es.close();
  }, []);

  return (
    <div className="app">
      <header className="header">
        <h1>cc-concierge dashboard</h1>
        <span className="tag">v{status?.version || "..."}</span>
        {status?.conciergeDir && (
          <span className="dim" style={{ fontSize: 12, marginLeft: "auto" }}>
            {status.conciergeDir}
          </span>
        )}
      </header>

      <nav className="tabs">
        {TABS.map((t) => (
          <button
            key={t}
            className={`tab ${tab === t ? "active" : ""}`}
            onClick={() => setTab(t)}
          >
            {labelOf(t)}
          </button>
        ))}
      </nav>

      <main className="content">
        {!status && <div className="empty">Loading...</div>}
        {status && tab === "overview" && <Overview dashboard={dashboard} />}
        {status && tab === "kpi" && <KPI dashboard={dashboard} />}
      </main>
    </div>
  );
}

function labelOf(t) {
  if (t === "overview") return "Overview";
  if (t === "kpi") return "月次KPI";
  return t;
}
