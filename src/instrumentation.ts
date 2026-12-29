import type { Instrumentation } from "next";

/**
 * Errors that no handler caught, from pages and route handlers (BE-15). Handled errors call
 * `reportError` themselves.
 */
export const onRequestError: Instrumentation.onRequestError = async (error, request, context) => {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { reportError } = await import("@/lib/alerts");
  // The path without its query, which could hold someone's details.
  await reportError(`${request.method} ${context.routePath}`, error);
};
