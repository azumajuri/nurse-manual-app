# 看護マニュアル整形ツール

Next.js (App Router) で作った看護マニュアル整形用Webアプリです。  
表記・用語ルール定義書・基本ルールに基づく自動校正と、Claude API による整形を実行します。

## 機能

- **テキスト入力** … マニュアル本文を貼り付けて「修正実行」→ 画面上で Before/After 比較
- **PDF対応** … PDFをアップロードして「PDFを校正してWordで保存」→ 校正済みの **Word文書（.docx）** をダウンロード
- **比較画面** … テキストで実行した場合は、左に「元の文章」、右に「修正後の文章」を表示

※PDFはテキストが抽出できる形式のものに限ります。スキャン画像のみのPDFは対応していません。

### 自動校正の内容（資料に基づく）

- 箇条書き・体言止めの文末の句点「。」削除
- 全角数字の半角化、3桁カンマ
- カッコ・句点・読点の統一（全角「（ ）」「。」「、」）
- **レベル1禁止用語の強制置換**（V→静脈、QD→1日1回、エピ→硬膜外麻酔、U→単位 など。`lib/terms.ts` で管理）
- 患者様→患者さん、薬剤名は一般名優先
- **画像挿入アドバイス** … 手順で写真があると分かりやすい箇所に【画像推奨：〇〇の写真】を挿入

## セットアップ

### 1. 依存関係のインストール

```bash
cd nursing-manual-formatter
npm install
```

### 2. Claude API キーの設定

[Anthropic Console](https://console.anthropic.com/) で API キーを取得し、プロジェクト直下に `.env.local` を作成します。

```bash
cp .env.local.example .env.local
# .env.local を開き、ANTHROPIC_API_KEY=sk-ant-... を設定
```

### 3. 起動

```bash
npm run dev
```

ブラウザで [http://localhost:3000](http://localhost:3000) を開いてください。

## 技術スタック

- Next.js 14 (App Router)
- React 18
- TypeScript
- Claude API（claude-3-5-sonnet）… 校正処理
- pdf-parse … PDFからテキスト抽出（`/api/correct-document`）
- docx … 校正結果をWord文書（.docx）として出力
- ルール定義 … `lib/nursing-rules.ts`（システムプロンプト）、`lib/terms.ts`（用語一覧）

## 用語一覧について

「用語一覧.pdf」は画像ベースのためテキスト抽出ができておらず、  
表記・用語ルール定義書および基本ルールの記載＋よくある禁止略語で `lib/terms.ts` を構成しています。  
PDF の内容がテキストで取得できた場合は、`lib/terms.ts` の `LEVEL1_REPLACEMENTS` を差し替えてください。
