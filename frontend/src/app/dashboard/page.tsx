"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession, getStudentClaims, type StudentSession } from "@/lib/session";

export default function DashboardPage() {
  const router = useRouter();
  const [session, setSession] = useState<StudentSession | null>(null);

  useEffect(() => {
    const current = getSession();
    if (!current) {
      router.replace("/login");
      return;
    }
    setSession(current);
  }, [router]);

  const claims = getStudentClaims(session);

  if (!session) {
    return (
      <PortalShell>
        <p className="text-sm text-[var(--muted)]">Checking session…</p>
      </PortalShell>
    );
  }

  return (
    <PortalShell>
      <div className="flex flex-col gap-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Signed in with a verified credential presentation.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Welcome
            </p>
            <p className="mt-2 text-lg font-semibold">{claims.name}</p>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Student ID
            </p>
            <p className="mt-2 text-lg font-semibold">{claims.studentId}</p>
          </div>

          <div className="rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5 sm:col-span-2">
            <p className="text-xs font-medium uppercase tracking-wide text-[var(--muted)]">
              Department
            </p>
            <p className="mt-2 text-lg font-semibold">{claims.department}</p>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
