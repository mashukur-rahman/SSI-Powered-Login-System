export const BACKEND_URL =
  process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:9999";

async function parseJson<T>(response: Response): Promise<T> {
  const text = await response.text();
  const contentType = response.headers.get("content-type") || "";

  if (!contentType.includes("application/json")) {
    throw new Error(
      `Backend returned non-JSON (${response.status}). Is the API running on ${BACKEND_URL}? ` +
        text.slice(0, 120).replace(/\s+/g, " "),
    );
  }

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error(
      `Invalid JSON from backend (${response.status}): ${text.slice(0, 120)}`,
    );
  }
}

export type ConnectionResponse = {
  img: string;
  conn_id: string | null;
};

export async function createConnectionInvitation(): Promise<ConnectionResponse> {
  const response = await fetch(`${BACKEND_URL}/newConnection`);
  const data = await parseJson<ConnectionResponse>(response);

  if (!response.ok) {
    throw new Error(`Backend returned ${response.status}`);
  }

  return data;
}

export type CreateDidResponse = {
  message: string;
  issuer_did: string;
  schema_id: string;
  credential_definition_id: string;
  connection_id: string | null;
};

export async function createDidSetup(): Promise<CreateDidResponse> {
  const response = await fetch(`${BACKEND_URL}/createdid`);
  const data = await parseJson<CreateDidResponse & { error?: string }>(response);

  if (!response.ok) {
    throw new Error(data?.error || `Backend returned ${response.status}`);
  }

  return data;
}

export type OfferCredentialPayload = {
  student_name: string;
  student_id: string;
  department: string;
  email: string;
};

export type OfferCredentialResponse = {
  message: string;
  connection_id?: string;
  credential_definition_id?: string;
  cred_ex_id?: string;
  error?: string;
};

export async function offerCredential(
  payload: OfferCredentialPayload,
): Promise<OfferCredentialResponse> {
  const response = await fetch(`${BACKEND_URL}/offerCredential`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

  const data = await parseJson<OfferCredentialResponse>(response);

  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : JSON.stringify(data?.error ?? `Backend returned ${response.status}`),
    );
  }

  return data;
}

export type LoginStartResponse = {
  login_id: string;
  status: string;
  connection_id?: string | null;
  credential_definition_id?: string;
  schema_id?: string | null;
  message?: string;
  error?: string;
};

export type LoginStatusResponse = {
  login_id: string;
  status: "pending" | "verified" | "failed" | string;
  connection_id?: string;
  revealed?: Record<string, string>;
  error?: string | null;
  acapy_state?: string;
};

export async function startLogin(): Promise<LoginStartResponse> {
  const response = await fetch(`${BACKEND_URL}/auth/login/start`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
  });

  const data = await parseJson<LoginStartResponse>(response);

  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : JSON.stringify(data?.error ?? `Backend returned ${response.status}`),
    );
  }

  return data;
}

export async function getLoginStatus(
  loginId: string,
): Promise<LoginStatusResponse> {
  const response = await fetch(
    `${BACKEND_URL}/auth/login/status/${encodeURIComponent(loginId)}`,
  );

  const data = await parseJson<LoginStatusResponse>(response);

  if (!response.ok) {
    throw new Error(
      typeof data?.error === "string"
        ? data.error
        : JSON.stringify(data?.error ?? `Backend returned ${response.status}`),
    );
  }

  return data;
}
