"use client";

import { useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { createConnectionInvitation } from "@/lib/api";

export default function ConnectPage() {
  const [qrImage, setQrImage] = useState<string | null>(null);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generateInvitation() {
    setLoading(true);
    setError(null);

    try {
      const data = await createConnectionInvitation();
      setQrImage(data.img);
      setConnectionId(data.conn_id);
    } catch (err) {
      setQrImage(null);
      setConnectionId(null);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to generate connection invitation",
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-sm text-[var(--muted)]">Issuer · Step 1</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Connect wallet
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Generate an invitation QR code. The student scans it with their
            holder wallet to establish a DIDComm connection.
          </p>
        </div>

        <button
          type="button"
          onClick={generateInvitation}
          disabled={loading}
          className="w-fit rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? "Generating..."
            : qrImage
              ? "Regenerate QR code"
              : "Generate QR code"}
        </button>

        {error && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {error}
          </p>
        )}

        {qrImage && (
          <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-6">
            <img
              src={qrImage}
              alt="Wallet connection invitation QR code"
              className="h-64 w-64 rounded bg-white"
            />
            {connectionId ? (
              <p className="break-all text-center text-xs text-[var(--muted)]">
                Connection ID: {connectionId}
              </p>
            ) : (
              <p className="text-center text-xs text-[var(--muted)]">
                Scan with your wallet. Connection ID updates after the handshake
                completes.
              </p>
            )}
          </div>
        )}

        <div className="flex gap-3 text-sm">
          <Link href="/" className="text-[var(--muted)] hover:text-[var(--foreground)]">
            ← Home
          </Link>
          <Link
            href="/issue"
            className="font-medium text-[var(--accent)] hover:underline"
          >
            Next: Issue Student ID →
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
