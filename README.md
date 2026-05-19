# cc-concierge-dashboard

Web ダッシュボード for [cc-concierge](https://github.com/texia-Inc/cc-concierge) — 中小企業の社長向け仮想エージェントチーム。

ブラウザで会社プロフィール・各担当部署の状況・月次KPIを俯瞰できます。

## スクリーンショット

> 画像は `docs/screenshots/` に配置すると README から参照できます。
> `npx cc-concierge-dashboard` でブラウザを開いて、Overview タブと 月次KPI タブを撮影してください。

<!--
![Overview タブ](docs/screenshots/overview.png)
![月次KPI タブ](docs/screenshots/kpi.png)
-->

## できること

### Overview タブ
- **会社プロフィール**: 業種・規模・直近の悩み・作成日
- **コンシェルジュの状況**: 未完了TODO、TODO/Inbox/Notes 最終更新
- **部署一覧**: 業種別に編成された各担当者（営業/経理/人事/マーケ/業種特有）と未完了TODO数
- **直近の意思決定**: `concierge/notes/*decisions*.md` を新しい順に最大10件

### 月次KPI タブ
- `finance/monthly/YYYY-MM.md` の月次データを新しい順に一覧
- 行クリックで KPI 本文（表）を展開表示

cc-studio-dashboard との違い:
- **スキャン&インポート機能は無し**（部署は業種で自動編成済み）
- 代わりに月次KPIビューが中心
- 落ち着いた色合い（暖色系）で経営者向け

## インストール

```bash
npx cc-concierge-dashboard
```

または:

```bash
npm install -g cc-concierge-dashboard
cc-concierge-dashboard
```

## 使い方

`.concierge/` がある（または上位）ディレクトリで実行:

```bash
cd ~/my-business
npx cc-concierge-dashboard
```

ブラウザが自動で `http://localhost:3941` を開きます。

### オプション

```
cc-concierge-dashboard [options]

  -p, --port <number>  ポート番号（デフォルト: 3941）
  -d, --dir <path>     .concierge/ を探すディレクトリ（デフォルト: cwd）
  --no-open            ブラウザを自動で開かない
  -h, --help           ヘルプ
  -v, --version        バージョン
```

## 必要なもの

- Node.js 18+
- Claude Code で `cc-concierge` プラグインで `.concierge/` を作成済み

## アーキテクチャ

- **CLI** (`bin/cli.js`) — Express サーバを起動、ブラウザを開く
- **Server** (`server/`)
  - `server.js` — Express ルーティング、SSE による即時反映
  - `scanner.js` — `.concierge/` の会社情報・各部署・月次KPIを構造化データに
  - `parser.js` — Markdown + フロントマター解析
  - `watcher.js` — chokidar によるファイル変化監視
- **Frontend** (`src/`)
  - React 19 + Vite ビルド
  - Overview タブ + 月次KPI タブ

## 関連プロジェクト

- [cc-concierge](https://github.com/texia-Inc/cc-concierge) — このダッシュボードと組になる Claude Code プラグイン
- [cc-studio-dashboard](https://github.com/texia-Inc/cc-studio-dashboard) — 個人開発者向けの姉妹ダッシュボード
- [cc-company](https://github.com/Shin-sibainu/cc-company) — 元祖となった汎用プラグイン

## ライセンス

MIT
