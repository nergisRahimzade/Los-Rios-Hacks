import type { ApiErrorBody, ApiErrorCode } from "./errors";

/** Thrown by `apiFetch` for any answer that isn't 2xx. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: ApiErrorCode,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function isErrorBody(body: unknown): body is ApiErrorBody {
  return typeof body === "object" && body !== null && "error" in body;
}

/**
 * Calls one of our Route Handlers from the browser. The session cookie goes along on its own.
 * Returns the parsed JSON, or undefined for a 204. Throws `ApiError` for an error answer, and the
 * browser's own error when the network fails.
 */
export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const isForm = init.body instanceof FormData;
  const response = await fetch(path, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(init.body && !isForm && { "Content-Type": "application/json" }),
      ...init.headers,
    },
    cache: "no-store",
  });
  if (response.status === 204) return undefined as T;

  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body as T;
  if (isErrorBody(body)) {
    const { code, message, fields } = body.error;
    throw new ApiError(response.status, code, message, fields);
  }
  throw new ApiError(response.status, "server-error", `Request failed with ${response.status}.`);
}
