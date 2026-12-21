import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

export async function proxy(request: NextRequest) {
  const risposta = NextResponse.next({ request });

  const pathname = request.nextUrl.pathname;
  const protetta = /^\/(dashboard|admin)(\/|$)/.test(pathname);
  const loginUrl = new URL("/login", request.url);
  loginUrl.searchParams.set("redirect", pathname);
  if (!request.cookies.getAll().some(c => c.name.startsWith("sb-agriturismi-auth-token"))) {
    return protetta ? NextResponse.redirect(loginUrl) : risposta;
  }
  try {
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_AGRI_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_AGRI_SUPABASE_KEY!,
    {
      db: { schema: "agriturismi" },
      cookieOptions: { name: "sb-agriturismi-auth-token" },
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          cookiesToSet.forEach(({ name, value, options }) =>
            risposta.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Refresh della sessione: necessario perché i Server Component leggano la sessione aggiornata
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (protetta && !user) return NextResponse.redirect(loginUrl);
  } catch {
    return protetta ? NextResponse.redirect(loginUrl) : risposta;
  }

  return risposta;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|.*\\.(?:png|jpg|jpeg|gif|svg|ico|webp)$).*)",
  ],
};

