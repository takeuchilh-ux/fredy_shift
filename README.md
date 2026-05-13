# CafeFredy シフト管理アプリ

Next.js + Google Sheets API で構築したシフト管理ウェブアプリです。

## セットアップ

### 1. 依存パッケージのインストール
```bash
npm install
```

### 2. Google Sheets API の設定

1. [Google Cloud Console](https://console.cloud.google.com/) でプロジェクト作成
2. **Google Sheets API** を有効化
3. **サービスアカウント** を作成し、JSONキーをダウンロード
4. 対象のスプレッドシートをサービスアカウントのメールアドレスと**共有**（編集権限）

### 3. 環境変数の設定

`.env.local.example` を `.env.local` にコピーして値を設定:

```bash
cp .env.local.example .env.local
```

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=your-sa@project.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN RSA PRIVATE KEY-----\n...\n-----END RSA PRIVATE KEY-----"
GOOGLE_SPREADSHEET_ID=1xxxxxxxxxxxxxxxxxxxxxxxxxxx
ADMIN_PASSWORD=1111
```

> `GOOGLE_PRIVATE_KEY` はJSONファイル内の `private_key` の値をそのまま貼り付け（改行は `\n` のまま）

### 4. ローカル起動
```bash
npm run dev
```

→ http://localhost:3000 で起動

---

## Vercel へのデプロイ

1. GitHub にプッシュ
2. [Vercel](https://vercel.com) でリポジトリをインポート
3. **Environment Variables** に `.env.local` の4つの値を設定
4. デプロイ完了

---

## 機能

| 機能 | 説明 |
|------|------|
| シフト確認 | 月・週・日ビューでタイムライン表示。役職で色分け |
| シフト提出 | スタッフが1ヶ月分の希望を提出 |
| 設定（管理者） | スタッフ登録・シフト作成・公開・ダッシュボード |

## スプレッドシート構成（自動作成）

| シート名 | 内容 |
|---------|------|
| スタッフ | スタッフ情報 |
| シフト | 管理者作成シフト |
| 希望提出 | スタッフ提出データ |
