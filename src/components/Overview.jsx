import React from "react";

export default function Overview({ dashboard }) {
  if (!dashboard) return <div className="empty">Loading...</div>;
  if (!dashboard.available) {
    return (
      <div className="banner warn">
        <strong>.concierge/ が見つかりません</strong>
        <p style={{ margin: "8px 0 0 0" }}>
          Claude Code で <code>/concierge</code> を実行して初期化してください。
        </p>
      </div>
    );
  }

  const {
    companyInfo,
    concierge,
    departments = [],
    recentDecisions = [],
  } = dashboard;

  return (
    <>
      <CompanyCard companyInfo={companyInfo} />
      <ConciergeCard concierge={concierge} />

      <h2 className="section-title">部署一覧（{departments.length}）</h2>
      {departments.length === 0 ? (
        <div className="empty">
          コンシェルジュ以外の部署がまだありません。
          <br />
          オンボーディング時に業種を選ぶと、該当する担当者部署が編成されます。
        </div>
      ) : (
        <div className="card" style={{ padding: 0 }}>
          <table>
            <thead>
              <tr>
                <th>担当</th>
                <th>フォルダ</th>
                <th>説明</th>
                <th>未完了TODO</th>
                <th>最終更新</th>
                <th>特記</th>
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 500 }}>{d.name}</td>
                  <td className="dim" style={{ fontFamily: "monospace" }}>
                    {d.id}/
                  </td>
                  <td className="dim">{d.description || "-"}</td>
                  <td>
                    <Count n={d.openTodos} warn={d.openTodos >= 5} />
                  </td>
                  <td className="dim">{formatDate(d.todosLatest || d.notesLatest || d.inboxLatest)}</td>
                  <td>
                    {d.hasMonthly && (
                      <span className="badge finance">月次KPI管理</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {recentDecisions.length > 0 && (
        <>
          <h2 className="section-title">直近の意思決定</h2>
          <div className="card" style={{ padding: 0 }}>
            <table>
              <thead>
                <tr>
                  <th>ファイル</th>
                  <th>更新日</th>
                </tr>
              </thead>
              <tbody>
                {recentDecisions.map((d) => (
                  <tr key={d.path}>
                    <td className="dim" style={{ fontFamily: "monospace", fontSize: 12 }}>
                      {d.path}
                    </td>
                    <td className="dim">{formatDate(d.mtime)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function CompanyCard({ companyInfo }) {
  if (!companyInfo) return null;
  const fm = companyInfo.frontmatter || {};
  const body = companyInfo.body || "";

  // Extract simple key-value pairs from body (- **ラベル**: 値)
  const items = [];
  const re = /-\s*\*\*([^*]+)\*\*:\s*(.+)/g;
  let m;
  while ((m = re.exec(body)) !== null) {
    items.push({ label: m[1].trim(), value: m[2].trim() });
  }

  if (items.length === 0 && Object.keys(fm).length === 0) return null;

  return (
    <div className="card">
      <div className="section-title">会社プロフィール</div>
      <div className="profile-grid">
        {items.map((it, i) => (
          <div key={i} className="profile-item">
            <div className="label">{it.label}</div>
            <div className="value">{it.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ConciergeCard({ concierge }) {
  if (!concierge?.exists) return null;
  return (
    <div className="card">
      <div className="section-title">コンシェルジュ</div>
      <div className="profile-grid">
        <div className="profile-item">
          <div className="label">未完了TODO</div>
          <div className="value">{concierge.openTodos ?? 0}</div>
        </div>
        <div className="profile-item">
          <div className="label">TODOs 最終更新</div>
          <div className="value">{formatDate(concierge.todosLatest)}</div>
        </div>
        <div className="profile-item">
          <div className="label">Inbox 最終更新</div>
          <div className="value">{formatDate(concierge.inboxLatest)}</div>
        </div>
        <div className="profile-item">
          <div className="label">Notes 最終更新</div>
          <div className="value">{formatDate(concierge.notesLatest)}</div>
        </div>
      </div>
    </div>
  );
}

function Count({ n, warn }) {
  return <span className={`count ${warn ? "warn" : ""}`}>{n ?? 0}</span>;
}

function formatDate(iso) {
  if (!iso) return "-";
  const d = new Date(iso);
  const today = new Date();
  const days = Math.floor((today - d) / 86400000);
  if (days === 0) return "今日";
  if (days === 1) return "昨日";
  if (days < 30) return `${days}日前`;
  if (days < 365) return `${Math.floor(days / 30)}ヶ月前`;
  return `${Math.floor(days / 365)}年前`;
}
