export type StudentSession = {
  login_id: string;
  revealed: Record<string, string>;
  connection_id?: string;
  logged_in_at: string;
};

const SESSION_KEY = "university_portal_session";

function claimValue(
  revealed: Record<string, string> | undefined,
  keys: string[],
): string {
  if (!revealed) return "—";
  for (const key of keys) {
    if (revealed[key]) return revealed[key];
    const match = Object.entries(revealed).find(
      ([k]) => k === key || k.endsWith(`_${key}`) || k.includes(key),
    );
    if (match?.[1]) return match[1];
  }
  return "—";
}

export function saveSession(session: StudentSession) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

export function getSession(): StudentSession | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(SESSION_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StudentSession;
  } catch {
    return null;
  }
}

export function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getStudentClaims(session: StudentSession | null) {
  const revealed = session?.revealed ?? {};
  return {
    name: claimValue(revealed, [
      "student_name",
      "attr_student_name",
      "name",
    ]),
    studentId: claimValue(revealed, [
      "student_id",
      "attr_student_id",
      "id",
    ]),
    department: claimValue(revealed, [
      "department",
      "attr_department",
      "degree",
    ]),
    email: claimValue(revealed, ["email", "attr_email"]),
  };
}
