import Link from "next/link";
import { PageShell } from "@/components/PageShell";

export default function HomePage() {
  return (
    <PageShell>
      <div className="flex flex-1 flex-col justify-center gap-10">
        <div className="max-w-xl">
          <p className="text-sm font-medium text-[var(--accent)]">BRACU Demo</p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            University Portal
          </h1>
          <p className="mt-3 text-[var(--muted)]">
            Issue a Student ID Verifiable Credential, then log in by presenting
            it from a wallet — no password.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-base font-semibold">Issuer tools</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Connect a student wallet and issue a Student ID credential.
            </p>
            <div className="mt-5 flex flex-col gap-2">
              <Link
                href="/connect"
                className="rounded-md bg-[var(--accent)] px-4 py-2.5 text-center text-sm font-medium text-white hover:opacity-90"
              >
                1. Connect wallet
              </Link>
              <Link
                href="/issue"
                className="rounded-md border border-[var(--border)] px-4 py-2.5 text-center text-sm font-medium hover:bg-[var(--accent-soft)]"
              >
                2. Issue Student ID
              </Link>
            </div>
          </section>

          <section className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <h2 className="text-base font-semibold">Student portal</h2>
            <p className="mt-2 text-sm text-[var(--muted)]">
              Scan a proof-request QR and access protected pages after
              verification.
            </p>
            <div className="mt-5">
              <Link
                href="/login"
                className="block rounded-md bg-[var(--foreground)] px-4 py-2.5 text-center text-sm font-medium text-white hover:opacity-90"
              >
                Login with wallet
              </Link>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}
