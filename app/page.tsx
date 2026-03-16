"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [inputText, setInputText] = useState("");
  const [beforeText, setBeforeText] = useState("");
  const [afterText, setAfterText] = useState("");
  const [loading, setLoading] = useState(false);
  const [docLoading, setDocLoading] = useState(false);
  const [docStatus, setDocStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [pdfName, setPdfName] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExecute = async () => {
    const raw = inputText.trim();
    if (!raw) {
      setError("本文を入力してください。");
      return;
    }
    setError(null);
    setDocError(null);
    setLoading(true);
    setBeforeText(raw);
    setAfterText("");

    try {
      const res = await fetch("/api/correct", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: raw }),
      });
      const data = await res.json();

      if (!res.ok) {
        setAfterText("");
        setError(data.error || `エラー（${res.status}）`);
        return;
      }
      setAfterText(data.corrected ?? "");
    } catch (e) {
      setAfterText("");
      setError(e instanceof Error ? e.message : "通信エラーが発生しました。");
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    setPdfName(f ? f.name : null);
    setDocError(null);
    setDocStatus(null);
  };

  const handlePdfToWord = async () => {
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setDocError("PDFファイルを選択してください。");
      return;
    }
    if (!file.name.toLowerCase().endsWith(".pdf")) {
      setDocError("PDFファイルのみ対応しています。");
      return;
    }
    setDocError(null);
    setDocLoading(true);
    setDocStatus("テキスト抽出中…");

    try {
      const formData = new FormData();
      formData.append("file", file);
      // 実際の進捗はストリーミングしていないため、見た目上のステータス更新
      const statusTimer = window.setTimeout(() => {
        setDocStatus(
          "校正中…（スキャンPDFの場合は画像解析が入るため時間がかかります）"
        );
      }, 1500);
      const res = await fetch("/api/correct-document", {
        method: "POST",
        body: formData,
      });
      window.clearTimeout(statusTimer);

      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setDocError(data.error || `エラー（${res.status}）`);
        return;
      }

      setDocStatus("Wordを生成中…");
      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition");
      const match = disposition?.match(/filename\*?=(?:UTF-8'')?([^;]+)/);
      const filename = match
        ? decodeURIComponent(match[1].replace(/^["']|["']$/g, ""))
        : file.name.replace(/\.pdf$/i, "") + "_校正済み.docx";

      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
      setDocStatus("完了（ダウンロードしました）");
    } catch (e) {
      setDocError(e instanceof Error ? e.message : "通信エラーが発生しました。");
    } finally {
      setDocLoading(false);
      window.setTimeout(() => setDocStatus(null), 3000);
    }
  };

  return (
    <main className="app">
      <header className="header">
        <h1 className="title">看護マニュアル整形ツール</h1>
        <p className="subtitle">
          文章の入力またはPDFのアップロードで、表記・用語ルールに沿った整形ができます
        </p>
      </header>

      <section className="input-section">
        <label htmlFor="manual-input" className="input-label">
          マニュアル本文を入力（テキスト）
        </label>
        <textarea
          id="manual-input"
          className="textarea"
          placeholder="ここに看護マニュアルの文章を貼り付けてください…"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={loading}
        />
        <div style={{ marginTop: "1rem" }}>
          <button
            type="button"
            className="btn-execute"
            onClick={handleExecute}
            disabled={loading}
          >
            {loading ? "校正中…" : "修正実行"}
          </button>
        </div>
        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
        )}
      </section>

      <p className="input-divider">— または —</p>

      <section className="input-section file-section">
        <label className="input-label">PDFを校正してWordでダウンロード</label>
        <div className="file-input-wrap">
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,application/pdf"
            onChange={handleFileChange}
            disabled={docLoading}
            aria-label="PDFファイルを選択"
          />
          <button
            type="button"
            className="btn-download"
            onClick={handlePdfToWord}
            disabled={docLoading || !pdfName}
          >
            {docLoading ? "処理中…" : "PDFを校正してWordで保存"}
          </button>
        </div>
        <p className="file-hint">
          PDFからテキストを抽出して校正し、校正済みのWord文書（.docx）をダウンロードします。テキストが取れない場合はページ画像として解析します。
        </p>
        {docStatus && !docError && (
          <p className="file-hint" aria-live="polite">
            {docStatus}
          </p>
        )}
        {docError && (
          <p className="error-message" role="alert">
            {docError}
          </p>
        )}
      </section>

      <section className="comparison-section">
        <h2 className="comparison-title">比較（Before / After）</h2>
        <p className="file-hint" style={{ marginBottom: "1rem" }}>
          テキストで「修正実行」した場合に表示されます。PDFの場合はWordをダウンロードしてご確認ください。
        </p>
        <div className="comparison-grid">
          <div className="panel panel-before">
            <div className="panel-header">元の文章</div>
            <div
              className={`panel-body ${!beforeText ? "empty" : ""}`}
              aria-label="元の文章"
            >
              {beforeText || "修正実行後にここに表示されます"}
            </div>
          </div>
          <div className="panel panel-after">
            <div className="panel-header">修正後の文章</div>
            <div
              className={`panel-body ${!afterText && !loading ? "empty" : ""}`}
              aria-label="修正後の文章"
            >
              {loading ? "校正中…" : afterText || "修正実行後にここに表示されます"}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
