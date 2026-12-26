import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured, supabasePublishableKey, supabaseUrl } from "@/lib/supabase/env";

/**
 * Runs before every page and API request to keep the Supabase session fresh. A session token lasts
 * an hour: when it's close to expiring, this swaps it for a new one and writes the new cookies to
 * both the request (for the page about to render) and the response (for the browser).
 *
 * This is not the permission check. Every Route Handler checks who is asking on its own.
 */
export async function proxy(request: NextRequest) {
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
