"use client";

import { useEffect, useMemo, useState } from "react";

type TranscriptResponse = {
  text: string;
  language?: string;
  duration?: number;
  segments?: Array<{ start: number; end: number; text: string }>;
};

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<TranscriptResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [showApiPanel, setShowApiPanel] = useState(false);
  const [apiKeyOverride, setApiKeyOverride] = useState<string>("");

  useEffect(() => {
    const stored =
      typeof window !== "undefined"
        ? window.sessionStorage.getItem("groq_api_key_override")
        : null;
    if (stored) setApiKeyOverride(stored);
  }, []);

  const prettyDuration = useMemo(() => {
    if (!result?.duration) return null;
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
      if (apiKeyOverride.trim()) {
        headers["x-groq-api-key"] = apiKeyOverride.trim();
      }
      const res = await fetch("/api/transcribe", {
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
          if (payload?.detail) {
            message = `${message}: ${payload.detail}`;
          }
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

  return (
    <div className="edge-frame">
      <div className="mx-auto max-w-5xl">

        {/* ── Top Bar ──────────────────────────── */}
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="section-label">
            Cairo Institute for Human Rights Studies
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setShowApiPanel((v) => !v)}
              className="neo-outline rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition"
            >
              YOUR API
            </button>
            <button
              onClick={handleLogout}
              className="neo-outline rounded-full px-5 py-2 text-xs font-semibold uppercase tracking-wider transition"
            >
              Log out
            </button>
          </div>
        </div>
        {showApiPanel && (
          <div className="card-surface rounded-2xl px-6 py-5 mb-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <p className="section-label mb-1">Temporary API key</p>
                <p className="text-xs text-[var(--muted)]">
                  This applies to this session only and won’t be saved
                  permanently.
                </p>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setApiKeyOverride("");
                    if (typeof window !== "undefined") {
                      window.sessionStorage.removeItem(
                        "groq_api_key_override"
                      );
                    }
                  }}
                  className="neo-outline rounded-full px-4 py-2 text-xs font-semibold uppercase tracking-wider transition"
                >
                  Clear
                </button>
              </div>
            </div>
            <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="password"
                value={apiKeyOverride}
                onChange={(e) => setApiKeyOverride(e.target.value)}
                placeholder="Paste your Groq API key"
                className="neo-input w-full rounded-xl bg-white px-4 py-3 text-sm text-[var(--ink)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (typeof window !== "undefined") {
                    const trimmed = apiKeyOverride.trim();
                    if (trimmed) {
                      window.sessionStorage.setItem(
                        "groq_api_key_override",
                        trimmed
                      );
                      setApiKeyOverride(trimmed);
                    }
                  }
                }}
                className="neo-button rounded-xl px-6 py-3 text-xs uppercase tracking-wider"
              >
                Save for session
              </button>
            </div>
          </div>
        )}

        {/* ── Hero Header ──────────────────────── */}
        <header className="card-surface rounded-2xl px-8 py-10 sm:px-12 sm:py-14 mb-8">
          <h1 className="text-3xl font-bold leading-tight text-[var(--ink)] sm:text-5xl lg:text-6xl">
            Audio Transcription Desk
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-[var(--muted)] sm:text-lg"></p>
          <div className="mt-6 flex flex-wrap gap-3">
            <span className="step-chip">1 Upload</span>
            <span className="step-chip">2 Generate</span>
            <span className="step-chip">3 Copy</span>
          </div>
        </header>

        {/* ── Bento Grid ───────────────────────── */}
        <section className="grid gap-6 lg:grid-cols-12">

          {/* ── Upload Card (large) ────────────── */}
          <div className="card-surface rounded-2xl p-8 sm:p-10 lg:col-span-7">
            <p className="section-label mb-6">Step 1 — Upload audio file</p>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <input
                  type="file"
                  accept="audio/*"
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  className="file-input neo-input w-full rounded-xl bg-white px-5 py-4 text-sm text-[var(--ink)] file:mr-4 file:rounded-full file:border-2 file:border-[var(--accent)] file:bg-[var(--accent)] file:px-5 file:py-2 file:text-sm file:font-semibold file:text-white file:!text-white"
                />
                <p className="mt-3 text-xs leading-5 text-[var(--muted)]">
                  Supported: m4a, mp3, wav, webm. Maximum size: 25 MB per file.
                </p>
              </div>
              <button
                type="submit"
                disabled={busy}
                className="neo-button w-full rounded-xl px-8 py-4 text-sm uppercase tracking-wider disabled:cursor-not-allowed disabled:opacity-50"
              >
                {busy ? "Transcribing…" : "Step 2 — Generate transcript"}
              </button>
            </form>

            {error && (
              <div className="mt-6 rounded-xl border-2 border-red-600 bg-red-50 px-5 py-4 text-sm text-red-800 shadow-[3px_3px_0_rgba(220,38,38,0.4)]">
                {error}
              </div>
            )}
          </div>

          {/* ── Right Column ───────────────────── */}
          <div className="flex flex-col gap-6 lg:col-span-5">

            {/* ── Status Card ──────────────────── */}
            <div className="card-surface rounded-2xl p-8 flex-1">
              <p className="section-label mb-4">Status overview</p>
              <p className="text-sm leading-relaxed text-[var(--muted)] mb-5">
                File processing, language detection, and segment count appear
                here after transcription.
              </p>
              <div className="flex flex-wrap gap-3">
                <span className="stat-chip">
                  Language: {result?.language ?? "–"}
                </span>
                <span className="stat-chip">
                  Duration: {prettyDuration ?? "–"}
                </span>
                <span className="stat-chip">
                  Segments: {result?.segments?.length ?? "–"}
                </span>
              </div>
            </div>

            {/* ── Format Card ──────────────────── */}
            <div className="card-surface rounded-2xl p-8">
              <p className="section-label mb-3">Output format</p>
              <p className="text-sm leading-relaxed text-[var(--ink)]"></p>
            </div>
          </div>

          {/* ── Transcript Output (full width) ── */}
          <div className="card-surface rounded-2xl p-8 sm:p-10 lg:col-span-12">
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div className="flex items-center gap-3">
                <h2 className="text-2xl font-bold text-[var(--ink)]">
                  Transcript output
                </h2>
                {result?.text && (
                  <span className="neo-badge rounded-full px-3 py-1 text-xs font-bold uppercase tracking-widest">
                    Ready
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={handleCopy}
                disabled={!result?.text}
                className="neo-outline rounded-full px-6 py-2.5 text-xs uppercase tracking-widest transition disabled:cursor-not-allowed disabled:opacity-40"
              >
                {copied ? "Copied ✓" : "Step 3 — Copy"}
              </button>
            </div>
            <div className="transcript-box min-h-[240px] rounded-xl p-6">
              <pre className="whitespace-pre-wrap text-sm leading-7 text-[var(--ink)]">
                {result?.text ||
                  "Transcript will appear here once processing is complete."}
              </pre>
            </div>
          </div>

          {/* ── Instructions (full width) ─────── */}
          <div className="card-surface rounded-2xl p-8 sm:p-10 lg:col-span-12">
            <h2 className="text-2xl font-bold text-[var(--ink)] mb-4">
              How to Use &amp; System Limits
            </h2>
            <p className="text-sm leading-relaxed text-[var(--muted)] mb-6">
              To ensure successful transcription and avoid errors, please follow
              these guidelines when uploading your audio files:
            </p>

            <div className="space-y-6">
              <div>
                <p className="section-label mb-3">1. File Size Limit (Crucial)</p>
                <ul className="list-disc pl-5 text-base font-semibold leading-7 text-[var(--ink)]">
                  <li>Maximum Size: 25 MB per file.</li>
                  <li>
                    Action: If your file exceeds 25 MB, the system will reject
                    it. Please split longer recordings into smaller parts before
                    uploading.
                  </li>
                  <li>
                    Recommended Formats: Use MP3 or M4A files. Avoid
                    uncompressed WAV files as they hit the size limit very
                    quickly.
                  </li>
                </ul>
              </div>

              <div>
                <p className="section-label mb-3">2. Usage Quotas</p>
                <ul className="list-disc pl-5 text-base font-semibold leading-7 text-[var(--ink)]">
                  <li>Hourly Limit: You can process up to 2 hours of audio content every hour.</li>
                  <li>Daily Limit: You can process up to 8 hours of audio content every 24 hours.</li>
                  <li>
                    Wait Time: If you receive a &quot;Rate Limit&quot; error,
                    please wait 60 minutes before uploading the next batch.
                  </li>
                </ul>
              </div>

              <div>
                <p className="section-label mb-3">3. Uploading Best Practices</p>
                <ul className="list-disc pl-5 text-base font-semibold leading-7 text-[var(--ink)]">
                  <li>One by One: Upload files sequentially. Do not flood the system with more than 20 files in a single minute.</li>
                  <li>
                    Check Duration: Even if a file is short (e.g., 10 minutes),
                    ensure it is still under the 25 MB size limit.
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border-2 border-[var(--ink)]/20 bg-white/70 px-5 py-4 text-sm text-[var(--muted)] shadow-[3px_3px_0_rgba(15,23,42,0.15)]">
                <strong className="text-[var(--ink)]">Note:</strong> These
                limits are reset automatically. If a transcription fails due to
                limits, please try again later.
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
