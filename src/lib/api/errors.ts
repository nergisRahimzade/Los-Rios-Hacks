/**
 * The one error shape every Route Handler sends, as docs/api-contract.md describes:
 *
 *   { "error": { "code": "not-signed-in", "message": "Sign in to continue." } }
 *
 * Screens decide what to show from `code`. `message` is for people reading logs.
 */
export type ApiErrorCode =
  /** 400: the body or query is malformed. A bug in the caller, not something a hacker fixes. */
  | "invalid-request"
  /** 401: no session, or it expired. */
  | "not-signed-in"
  /** 403: signed in, but not allowed. For example a hacker on an admin endpoint. */
  | "forbidden"
  /** 403: applications aren't open (too early or too late). */
  | "closed"
  /** 404: nothing at this id, or nothing this account may see there. */
  | "not-found"
  /** 409: the application was already submitted, so it can't change. */
  | "locked"
  /** 409: decisions changed after the admin confirmed them, so nothing was released (BE-11). */
  | "changed"
  /** 413 or 415: the resume is too big or isn't a PDF. */
  | "file-too-large"
  | "not-a-pdf"
  /** 422: answers are missing or break a rule. `fields` says which, by question id. */
  | "incomplete"
  /** 429: too many requests (BE-13). */
  | "rate-limited"
  /** 500: something broke on our side. */
  | "server-error";

export type ApiErrorBody = {
  error: { code: ApiErrorCode; message: string; fields?: Record<string, string> };
};

export function apiError(
  status: number,
  code: ApiErrorCode,
  message: string,
  fields?: Record<string, string>,
): Response {
  const body: ApiErrorBody = { error: { code, message, ...(fields && { fields }) } };
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

/** A JSON answer that no browser or CDN keeps, since it's about one account. */
export const apiJson = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
