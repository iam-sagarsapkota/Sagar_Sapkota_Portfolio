/**
 * Typed fetch wrapper. Same-origin only; session cookie is HttpOnly and the
 * CSRF token is echoed from its cookie in X-CSRFToken (never localStorage).
 */

export interface ApiErrorBody {
  error: { code: string; message: string; fields?: Record<string, unknown> };
}

export class ApiError extends Error {
  status: number;
  code: string;
  fields?: Record<string, unknown>;

  constructor(status: number, body: Partial<ApiErrorBody> | null) {
    super(
      body?.error?.message ??
        (status === 413
          ? "The upload is too large. Files must be 5 MB or smaller."
          : `Request failed (${status})`),
    );
    this.status = status;
    this.code = body?.error?.code ?? "error";
    this.fields = body?.error?.fields;
  }

  /** First message for a field, for form error display. */
  fieldMessage(name: string): string | undefined {
    const value = this.fields?.[name];
    if (Array.isArray(value)) return String(value[0]);
    if (typeof value === "string") return value;
    return undefined;
  }
}

export function readCsrfToken(): string {
  const cookies = document.cookie.split(";").map((c) => c.trim());
  for (const name of ["__Host-csrftoken=", "csrftoken="]) {
    const hit = cookies.find((c) => c.startsWith(name));
    if (hit) return decodeURIComponent(hit.slice(name.length));
  }
  return "";
}

let csrfReady: Promise<void> | null = null;
export function ensureCsrf(): Promise<void> {
  if (readCsrfToken()) return Promise.resolve();
  csrfReady ??= fetch("/api/v1/auth/csrf/", { credentials: "same-origin" }).then(() => undefined);
  return csrfReady;
}

type Method = "GET" | "POST" | "PATCH" | "PUT" | "DELETE";

export async function api<T>(
  path: string,
  options: { method?: Method; body?: unknown; signal?: AbortSignal } = {},
): Promise<T> {
  const method = options.method ?? "GET";
  const headers: Record<string, string> = { Accept: "application/json" };
  let body: BodyInit | undefined;

  if (method !== "GET") {
    await ensureCsrf();
    headers["X-CSRFToken"] = readCsrfToken();
  }
  if (options.body instanceof FormData) {
    body = options.body;
  } else if (options.body !== undefined) {
    headers["Content-Type"] = "application/json";
    body = JSON.stringify(options.body);
  }

  const res = await fetch(`/api/v1${path}`, {
    method,
    headers,
    body,
    credentials: "same-origin",
    signal: options.signal,
  });
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data as T;
}
