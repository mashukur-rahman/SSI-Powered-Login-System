"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
import { getSession, getStudentClaims, type StudentSession } from "@/lib/session";

export default function ProfilePage() {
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

  const profileFields = [
    { label: "Student name", value: claims.name },
    { label: "Student ID", value: claims.studentId },
    { label: "Department", value: claims.department },
    { label: "Email", value: claims.email },
  ];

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
          <h1 className="text-2xl font-semibold tracking-tight">Profile</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Claims revealed during your verified login presentation.
          </p>
        </div>

        <dl className="divide-y divide-[var(--border)] rounded-lg border border-[var(--border)] bg-[var(--surface)]">
          {profileFields.map((field) => (
            <div
              key={field.label}
              className="flex flex-col gap-1 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <dt className="text-sm text-[var(--muted)]">{field.label}</dt>
              <dd className="text-sm font-medium">{field.value}</dd>
            </div>
          ))}
        </dl>
      </div>
    </PortalShell>
  );
}
