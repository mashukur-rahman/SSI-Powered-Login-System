"use client";

import { useState } from "react";
import Link from "next/link";
import { PageShell } from "@/components/PageShell";
import { createDidSetup, offerCredential } from "@/lib/api";

type StudentForm = {
  student_name: string;
  student_id: string;
  department: string;
  email: string;
};

const initialForm: StudentForm = {
  student_name: "",
  student_id: "",
  department: "",
  email: "",
};

type SetupState = "idle" | "loading" | "ready" | "error";

export default function IssuePage() {
  const [form, setForm] = useState<StudentForm>(initialForm);
  const [submitted, setSubmitted] = useState(false);
  const [issueError, setIssueError] = useState<string | null>(null);
  const [issuing, setIssuing] = useState(false);
  const [setupState, setSetupState] = useState<SetupState>("idle");
  const [setupError, setSetupError] = useState<string | null>(null);
  const [credDefId, setCredDefId] = useState<string | null>(null);
  const [connectionId, setConnectionId] = useState<string | null>(null);
  const [setupRunning, setSetupRunning] = useState(false);

  async function runCreateDid() {
    setSetupRunning(true);
    setSetupState("loading");
    setSetupError(null);

    try {
      const data = await createDidSetup();
      console.log("createdid response:", data);
      console.log("Updated values:", {
        issuer_did: data.issuer_did,
        schema_id: data.schema_id,
        credential_definition_id: data.credential_definition_id,
        connection_id: data.connection_id,
      });
      setCredDefId(data.credential_definition_id);
      setConnectionId(data.connection_id);
      setSetupState("ready");
      return true;
    } catch (err) {
      setCredDefId(null);
      setConnectionId(null);
      setSetupState("error");
      setSetupError(
        err instanceof Error ? err.message : "Failed to run /createdid setup",
      );
      return false;
    } finally {
      setSetupRunning(false);
    }
  }

  function updateField(field: keyof StudentForm, value: string) {
    setForm((prev) => ({ ...prev, [field]: value }));
    setSubmitted(false);
    setIssueError(null);
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIssueError(null);
    setSubmitted(false);

    if (setupState !== "ready") {
      setIssueError('Run "Create DID / setup" once before issuing.');
      return;
    }

    setIssuing(true);
    try {
      const result = await offerCredential(form);
      console.log("offerCredential response:", result);
      setSubmitted(true);
    } catch (err) {
      setIssueError(
        err instanceof Error ? err.message : "Failed to issue credential",
      );
    } finally {
      setIssuing(false);
    }
  }

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <div>
          <p className="text-sm text-[var(--muted)]">Issuer · Step 2</p>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight">
            Issue Student ID
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Click setup once to load issuer DID / schema / cred def, then fill
            the form and issue.
          </p>
        </div>

        <div className="flex flex-col gap-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => void runCreateDid()}
              disabled={setupRunning}
              className="rounded-md bg-[var(--foreground)] px-4 py-2 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {setupRunning
                ? "Running setup…"
                : setupState === "ready"
                  ? "Run setup again"
                  : "Create DID / setup"}
            </button>
            <span className="text-[var(--muted)]">
              {setupState === "idle" && "Not run yet"}
              {setupState === "loading" && "Calling /createdid…"}
              {setupState === "ready" && "Setup ready"}
              {setupState === "error" && "Setup failed"}
            </span>
          </div>

          {setupState === "ready" && (
            <div className="text-[var(--accent)]">
              {credDefId && (
                <p className="break-all text-xs text-[var(--muted)]">
                  Credential definition: {credDefId}
                </p>
              )}
              {connectionId && (
                <p className="mt-1 break-all text-xs text-[var(--muted)]">
                  Connection ID: {connectionId}
                </p>
              )}
            </div>
          )}

          {setupState === "error" && (
            <p className="text-red-700">{setupError}</p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-col gap-4 rounded-lg border border-[var(--border)] bg-[var(--surface)] p-5"
        >
          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Student name</span>
            <input
              required
              value={form.student_name}
              onChange={(e) => updateField("student_name", e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              placeholder="Ada Lovelace"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Student ID</span>
            <input
              required
              value={form.student_id}
              onChange={(e) => updateField("student_id", e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              placeholder="20251234"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Department</span>
            <input
              required
              value={form.department}
              onChange={(e) => updateField("department", e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              placeholder="Computer Science"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-sm">
            <span className="font-medium">Email</span>
            <input
              required
              type="email"
              value={form.email}
              onChange={(e) => updateField("email", e.target.value)}
              className="rounded-md border border-[var(--border)] bg-[var(--background)] px-3 py-2 outline-none focus:border-[var(--accent)]"
              placeholder="ada@university.edu"
            />
          </label>

          <button
            type="submit"
            disabled={setupRunning || issuing || setupState !== "ready"}
            className="mt-2 rounded-md bg-[var(--accent)] px-5 py-2.5 text-sm font-medium text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {issuing ? "Issuing..." : "Issue credential"}
          </button>
        </form>

        {issueError && (
          <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
            {issueError}
          </p>
        )}

        {submitted && (
          <p className="rounded-md border border-[var(--border)] bg-[var(--accent-soft)] px-4 py-3 text-sm text-[var(--accent)]">
            Credential offer sent to the connected wallet. Approve it in the
            holder wallet to store the Student ID.
          </p>
        )}

        <div className="flex gap-3 text-sm">
          <Link
            href="/connect"
            className="text-[var(--muted)] hover:text-[var(--foreground)]"
          >
            ← Connect wallet
          </Link>
          <Link href="/login" className="font-medium text-[var(--accent)] hover:underline">
            Go to student login →
          </Link>
        </div>
      </div>
    </PageShell>
  );
}
