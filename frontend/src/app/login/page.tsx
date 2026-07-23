"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { PageShell } from "@/components/PageShell";
import { getLoginStatus, startLogin } from "@/lib/api";
import { saveSession } from "@/lib/session";

type LoginUiState = "idle" | "starting" | "waiting" | "verified" | "failed";

export default function LoginPage() {
  const router = useRouter();
  const [uiState, setUiState] = useState<LoginUiState>("idle");
  const [loginId, setLoginId] = useState<string | null>(null);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [acapyState, setAcapyState] = useState<string | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval> | null>(null);

  function stopPolling() {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  }

  useEffect(() => {
    return () => stopPolling();
  }, []);

  async function pollStatus(id: string) {
    try {
      const status = await getLoginStatus(id);
      console.log("login status:", status);
      setAcapyState(status.acapy_state ?? status.status);

      if (status.status === "verified") {
        stopPolling();
        saveSession({
          login_id: id,
          revealed: status.revealed ?? {},
          connection_id: status.connection_id,
          logged_in_at: new Date().toISOString(),
        });
        setUiState("verified");
        router.push("/dashboard");
        return;
      }

      if (status.status === "failed") {
        stopPolling();
        setUiState("failed");
        setError(status.error || "Proof verification failed");
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleStartLogin() {
    setError(null);
    setUiState("starting");
    setLoginId(null);
    setConnectionId(null);
    setAcapyState(null);
    stopPolling();

    try {
      const started = await startLogin();
      console.log("login start:", started);
      setLoginId(started.login_id);
      setConnectionId(started.connection_id ?? null);
      setUiState("waiting");

      pollRef.current = setInterval(() => {
        void pollStatus(started.login_id);
      }, 2000);
      void pollStatus(started.login_id);
    } catch (err) {
      setUiState("failed");
      setError(err instanceof Error ? err.message : "Failed to start login");
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-sm text-[var(--muted)]">Student</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Login with Verifiable Credential
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Sends a proof request to your connected wallet. Approve the
            presentation to enter the portal.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleStartLogin()}
          disabled={uiState === "starting" || uiState === "waiting"}
          className="w-fit rounded-md bg-[var(--foreground)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uiState === "starting"
            ? "Sending proof request…"
            : uiState === "waiting"
              ? "Waiting for wallet…"
              : "Login with wallet"}
        </button>

        {(uiState === "waiting" || uiState === "verified") && (
          <div className="rounded-md border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--muted)]">
            <p>
              Proof request sent. Open your wallet and approve the presentation.
            </p>
            {loginId && (
              <p className="mt-2 break-all text-xs">Login ID: {loginId}</p>
            )}
            {connectionId && (
              <p className="mt-1 break-all text-xs">
                Connection: {connectionId}
              </p>
            )}
            {acapyState && (
              <p className="mt-1 text-xs">ACA-Py state: {acapyState}</p>
            )}
          </div>
        )}

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        <div className="flex flex-wrap gap-3 text-sm">
          <Link
            href="/"
            className="text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            ← Home
          </Link>
          <Link
            href="/connect"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Connect wallet first →
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
