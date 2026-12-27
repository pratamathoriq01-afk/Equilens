import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const oauthErr =
    searchParams.get("error_description") || searchParams.get("error");
  const next = searchParams.get("next") ?? "/";
  const safeNext = next.startsWith("/") && !next.startsWith("//") ? next : "/";

  if (oauthErr) {
    const target = new URL("/", origin);
    target.searchParams.set("auth_error", oauthErr.slice(0, 180));
    return NextResponse.redirect(target);
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (code && url && key) {
    const response = NextResponse.redirect(`${origin}${safeNext}`);
    try {
      const supabase = createServerClient(url, key, {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      });
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return response;
      }
      const errUrl = new URL("/", origin);
      errUrl.searchParams.set("auth_error", error.message.slice(0, 180));
      return NextResponse.redirect(errUrl);
    } catch (err) {
      const errUrl = new URL("/", origin);
      errUrl.searchParams.set(
        "auth_error",
        err instanceof Error ? err.message.slice(0, 180) : "OAuth callback error"
      );
      return NextResponse.redirect(errUrl);
    }
  }

  const fallbackUrl = new URL("/", origin);
  fallbackUrl.searchParams.set("auth_error", "Missing OAuth authorization code");
  return NextResponse.redirect(fallbackUrl);
}
