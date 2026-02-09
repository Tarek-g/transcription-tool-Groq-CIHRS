"use client";

import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    try {
      setBusy(true);
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (!res.ok) {
        const payload = await res.json().catch(() => ({}));
        throw new Error(payload?.error || "Invalid password.");
      }

      window.location.href = "/";
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="edge-frame flex items-center justify-center">
      <div className="w-full max-w-md">
        <p className="section-label mb-6 text-center">
          Cairo Institute for Human Rights Studies
        </p>

        <div className="card-surface rounded-2xl p-10 sm:p-12">
          <h1 className="text-3xl font-bold text-[var(--ink)]">
            Secure access
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
            This workspace is restricted. Enter the password to continue.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-5">
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Access password"
              className="neo-input w-full rounded-xl bg-white px-5 py-4 text-base"
              required
            />
            <button
              type="submit"
              disabled={busy}
              className="neo-button w-full rounded-xl px-8 py-4 text-sm uppercase tracking-wider transition disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? "Checking…" : "Continue"}
            </button>
          </form>

          {error && (
            <div className="mt-6 rounded-xl border-2 border-red-600 bg-red-50 px-5 py-4 text-sm text-red-800 shadow-[3px_3px_0_rgba(220,38,38,0.4)]">
              {error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
