"use client";

import { useEffect, useMemo, useState } from "react";

type TranscriptResponse = {
  text: string;
  language?: string;
  duration?: number;
  segments?: Array<{ start: number; end: number; text: string }>;
};

type HelpTab = "limits" | "best-practices" | "errors";

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export default function DemoV2Page() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscriptResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [showApiPanel, setShowApiPanel] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [helpTab, setHelpTab] = useState<HelpTab>("limits");
  const [apiKeyOverride, setApiKeyOverride] = useState<string>("");
  const [apiSaved, setApiSaved] = useState(false);
  const [apiSaveError, setApiSaveError] = useState<string | null>(null);

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("groq_api_key_override")
        : null;
    if (stored) setApiKeyOverride(stored);
  }, []);

  useEffect(() => {
    if (!showHelp) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setShowHelp(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [showHelp]);

  const prettyDuration = useMemo(() => {
    if (!result?.duration) return "-";
    const total = Math.round(result.duration);
    const m = Math.floor(total / 60);
    const s = total % 60;
    return `${m}m ${s}s`;
  }, [result?.duration]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setResult(null);

    if (!file) {
      setError("Please choose an audio file first.");
      return;
    }

    try {
      setBusy(true);
      const form = new FormData();
      form.append("file", file);
      const headers: Record<string, string> = {};
      if (apiKeyOverride.trim()) headers["x-groq-api-key"] = apiKeyOverride.trim();

      const res = await fetch("/api/demo/transcribe", {
        method: "POST",
        body: form,
        headers,
      });

      if (!res.ok) {
        const text = await res.text().catch(() => "");
        let message = `Transcription failed (status ${res.status} ${res.statusText}).`;
        try {
          const payload = JSON.parse(text);
          message = payload?.error || message;
          if (payload?.detail) message = `${message}: ${payload.detail}`;
        } catch {
          if (text) message = `${message}: ${text}`;
        }
        throw new Error(message);
      }

      const data = (await res.json()) as TranscriptResponse;
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/logout", { method: "POST" });
    window.location.href = "/login";
  }

  async function handleCopy() {
    if (!result?.text) return;
    await navigator.clipboard.writeText(result.text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  function handleDownload() {
    if (!result?.text) return;
    const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "transcript.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="v2-shell">
      <div className="v2-orb v2-orb-a" />
      <div className="v2-orb v2-orb-b" />

      <section className="v2-wrap">
        <header className="v2-hero">
          <div className="v2-topbar">
            <p className="v2-kicker">CIHRS - Transcription Workspace</p>
            <div className="v2-topbar-actions">
              <button
                type="button"
                onClick={() => {
                  setHelpTab("limits");
                  setShowHelp(true);
                }}
                className="v2-btn v2-btn-ghost"
              >
                Help
              </button>
              <button
                type="button"
                onClick={() => setShowApiPanel((v) => !v)}
                className="v2-btn v2-btn-ghost"
              >
                YOUR API
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="v2-btn v2-btn-ghost"
              >
                Log out
              </button>
            </div>
          </div>
          <h1>Transcript Studio</h1>
          <p>
            Upload one file, process it with Whisper, and copy or download the
            transcript in one place.
          </p>

          {showApiPanel && (
            <div className="v2-api-panel">
              <input
                type="password"
                value={apiKeyOverride}
                onChange={(e) => setApiKeyOverride(e.target.value)}
                placeholder="Paste your Groq API key"
                className="v2-input"
              />
              <button
                type="button"
                className="v2-btn v2-btn-primary"
                onClick={() => {
                  if (typeof window === "undefined") return;
                  const trimmed = apiKeyOverride.trim();
                  if (!trimmed) {
                    setApiSaved(false);
                    setApiSaveError("Please enter an API key first.");
                    window.setTimeout(() => setApiSaveError(null), 2000);
                    return;
                  }

                  window.sessionStorage.setItem("groq_api_key_override", trimmed);
                  setApiKeyOverride(trimmed);
                  setApiSaveError(null);
                  setApiSaved(true);
                  window.setTimeout(() => setApiSaved(false), 2000);
                }}
              >
                Save Session Key
              </button>
              {apiSaved && (
                <p className="v2-note">API key saved for this session.</p>
              )}
              {apiSaveError && <p className="v2-error">{apiSaveError}</p>}
            </div>
          )}
        </header>

        <div className="v2-grid">
          <article className="v2-card">
            <p className="v2-label">Step 1</p>
            <h2>Upload audio</h2>
            <form className="v2-form" onSubmit={handleSubmit}>
              <input
                type="file"
                accept="audio/*"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
                className="v2-input v2-file"
              />
              {file && (
                <p className="v2-file-meta">
                  {file.name} - {formatFileSize(file.size)}
                </p>
              )}
              <button
                type="submit"
                disabled={!file || busy}
                className="v2-btn v2-btn-primary"
              >
                {busy ? "Transcribing..." : "Generate Transcript"}
              </button>
            </form>
            {error && <p className="v2-error">{error}</p>}
          </article>

          <article className="v2-card">
            <p className="v2-label">Step 2</p>
            <h2>Processing status</h2>
            <div className="v2-metrics">
              <div>
                <span>Language</span>
                <strong>{result?.language ?? "-"}</strong>
              </div>
              <div>
                <span>Duration</span>
                <strong>{prettyDuration}</strong>
              </div>
              <div>
                <span>Segments</span>
                <strong>{result?.segments?.length ?? "-"}</strong>
              </div>
            </div>
          </article>

          <article className="v2-card v2-output">
            <div className="v2-output-head">
              <div>
                <p className="v2-label">Step 3</p>
                <h2>Transcript output</h2>
              </div>
              <div className="v2-mini-actions">
                <button
                  type="button"
                  className="v2-btn v2-btn-outline"
                  disabled={!result?.text}
                  onClick={handleCopy}
                >
                  {copied ? "Copied" : "Copy"}
                </button>
                <button
                  type="button"
                  className="v2-btn v2-btn-primary"
                  disabled={!result?.text}
                  onClick={handleDownload}
                >
                  Download TXT
                </button>
              </div>
            </div>
            <div className="v2-transcript">
              <p>
                {result?.text ||
                  "Transcript preview will appear here when processing completes."}
              </p>
            </div>
          </article>
        </div>
      </section>

      {showHelp && (
        <div
          className="v2-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowHelp(false);
          }}
        >
          <div className="v2-modal">
            <div className="v2-modal-head">
              <h3>Help & Usage Guide</h3>
              <button
                type="button"
                className="v2-modal-close"
                aria-label="Close help dialog"
                onClick={() => setShowHelp(false)}
              >
                Close
              </button>
            </div>

            <div className="v2-help-tabs">
              <button
                type="button"
                className={`v2-help-tab ${helpTab === "limits" ? "is-active" : ""}`}
                onClick={() => setHelpTab("limits")}
              >
                System Limits
              </button>
              <button
                type="button"
                className={`v2-help-tab ${helpTab === "best-practices" ? "is-active" : ""}`}
                onClick={() => setHelpTab("best-practices")}
              >
                Best Setup
              </button>
              <button
                type="button"
                className={`v2-help-tab ${helpTab === "errors" ? "is-active" : ""}`}
                onClick={() => setHelpTab("errors")}
              >
                Common Errors
              </button>
            </div>

            {helpTab === "limits" && (
              <div className="v2-help-content">
                <p>Maximum file size is 25 MB per request.</p>
                <p>Supported formats: MP3, M4A, WAV, WEBM (MP3/M4A recommended).</p>
                <p>Hourly quota: up to 2 hours of processed audio.</p>
                <p>Daily quota: up to 8 hours of processed audio.</p>
                <p>If you hit rate limits, wait 60 minutes before retrying.</p>
                <p>Current system supports one audio file per request only.</p>
              </div>
            )}

            {helpTab === "best-practices" && (
              <div className="v2-help-content">
                <p>Prefer MP3 or M4A to avoid hitting the 25 MB cap quickly.</p>
                <p>Trim long silence at the beginning/end before uploading.</p>
                <p>Use cleaner audio (less noise) for better transcript accuracy.</p>
                <p>If your file is too large, split it outside the app then process each part separately.</p>
                <p>Use YOUR API key panel if you want a temporary session key.</p>
              </div>
            )}

            {helpTab === "errors" && (
              <div className="v2-help-content">
                <p><strong>Unauthorized:</strong> session expired, login again.</p>
                <p><strong>File too large:</strong> keep file under 25 MB.</p>
                <p><strong>Unsupported file type:</strong> use MP3, M4A, WAV, or WEBM.</p>
                <p><strong>Rate Limit:</strong> wait 60 minutes then retry.</p>
                <p><strong>Groq API error:</strong> verify API key and try again.</p>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
