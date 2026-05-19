import React, { useState } from "react";

export default function KPI({ dashboard }) {
  const [openMonth, setOpenMonth] = useState(null);
  if (!dashboard) return <div className="empty">Loading...</div>;
  if (!dashboard.available) {
    return (
      <div className="banner warn">
        <strong>.concierge/ が見つかりません</strong>
      </div>
    );
  }

  const months = dashboard.finance?.months || [];

  if (months.length === 0) {
    return (
      <div className="empty">
        まだ月次KPIが記録されていません。
        <br />
        Claude Code で <code>/concierge</code> から「先月の数字を整理」とお願いすると、
        <code>finance/monthly/YYYY-MM.md</code> に記録されます。
      </div>
    );
  }

  return (
    <>
      <h2 className="section-title">月次KPI（{months.length} ヶ月分）</h2>
      <div className="card" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              <th>月</th>
              <th>ファイル</th>
              <th>更新日</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {months.map((m) => (
              <React.Fragment key={m.month}>
                <tr>
                  <td style={{ fontWeight: 500 }}>{m.month}</td>
                  <td className="dim" style={{ fontFamily: "monospace", fontSize: 12 }}>
                    {m.path}
                  </td>
                  <td className="dim">{formatDate(m.mtime)}</td>
                  <td>
                    <button
                      className="badge"
                      style={{ cursor: "pointer", border: "none" }}
                      onClick={() =>
                        setOpenMonth(openMonth === m.month ? null : m.month)
                      }
                    >
                      {openMonth === m.month ? "閉じる" : "本文を見る"}
                    </button>
                  </td>
                </tr>
                {openMonth === m.month && (
                  <tr>
                    <td colSpan={4} style={{ background: "var(--bg-elev-2)" }}>
                      <div className="kpi-body">{m.bodyExcerpt}</div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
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
