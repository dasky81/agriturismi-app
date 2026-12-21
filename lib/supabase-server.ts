import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export async function creaClientServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_AGRI_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_AGRI_SUPABASE_KEY!,
    {
      db: { schema: "agriturismi" },
      cookieOptions: { name: "sb-agriturismi-auth-token" },
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Ignorato nei Server Component: solo il proxy può scrivere cookie
          }
        },
      },
    }
  );
}

