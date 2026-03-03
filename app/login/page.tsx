"use client";

import { useState } from "react";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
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
    <main className="v2-shell v2-login-shell">
      <div className="v2-orb v2-orb-a" />
      <div className="v2-orb v2-orb-b" />

      <section className="v2-wrap v2-login-wrap">
        <div className="v2-login-card">
          <p className="v2-kicker">Cairo Institute for Human Rights Studies</p>
          <h1 className="v2-login-title">Secure Access</h1>
          <p className="v2-login-text">
            This workspace is restricted. Enter your password to continue.
          </p>

          <form className="v2-form" onSubmit={handleSubmit}>
            <input
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Access password"
              className="v2-input"
              required
            />

            <button
              type="button"
              className="v2-text-link"
              onClick={() => setShowPassword((v) => !v)}
            >
              {showPassword ? "Hide password" : "Show password"}
            </button>

            <button
              type="submit"
              disabled={busy || !password.trim()}
              className="v2-btn v2-btn-primary"
            >
              {busy ? "Checking..." : "Continue"}
            </button>
          </form>

          {error && <p className="v2-error">{error}</p>}
        </div>
      </section>
    </main>
  );
}
