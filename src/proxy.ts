import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { apiError } from "@/lib/api/errors";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

const WRITES = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * A request from another website that would change data through our API, with the visitor's
 * session cookies (cross-site request forgery). The cookies are SameSite=Lax, which already stops
 * most of these; this also stops any that slip past, such as a form posting JSON as plain text.
 * Browsers send `Origin` and `Sec-Fetch-Site` on every such request, and pages can't change them.
 */
function isCrossSiteWrite(request: NextRequest) {
  if (!WRITES.has(request.method) || !request.nextUrl.pathname.startsWith("/api/")) return false;
  if (request.headers.get("sec-fetch-site") === "cross-site") return true;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.headers.get("host");
  } catch {
    return true;
  }
}

/**
 * Runs before every page and API request to keep the Supabase session fresh. A session token lasts
 * an hour: when it's close to expiring, this swaps it for a new one and writes the new cookies to
 * both the request (for the page about to render) and the response (for the browser).
 *
 * This is not the permission check. Every Route Handler checks who is asking on its own.
 */
export async function proxy(request: NextRequest) {
  if (isCrossSiteWrite(request)) {
    return apiError(403, "forbidden", "Requests that change data must come from this site.");
  }
  if (!isSupabaseConfigured) return NextResponse.next({ request });

  // Supabase sends sign-ins to the Site URL (the home page) when the return address isn't on its
  // Redirect URLs list. Nothing on the home page uses the code, so hand it to the callback, which
  // signs the hacker in.
  const { pathname, searchParams } = request.nextUrl;
  if (pathname === "/" && searchParams.has("code")) {
    const callback = new URL("/auth/callback", request.url);
    callback.searchParams.set("code", searchParams.get("code") ?? "");
    return NextResponse.redirect(callback);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet, headers) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // Stops a CDN from caching a response that carries someone's session cookies.
        for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
      },
    },
  });

  // Checks the token, refreshing it when needed. Nothing may run between creating the client and
  // this call, or a hacker can be signed out at random.
  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // Every path except Next.js build files and images, which never need a session.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|icon.svg|apple-icon.png|opengraph-image|images/|docs/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|pdf)$).*)",
  ],
};
