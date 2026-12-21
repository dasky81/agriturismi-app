import { createBrowserClient } from "@supabase/ssr";

const url = process.env.NEXT_PUBLIC_AGRI_SUPABASE_URL!;
const anonKey = process.env.NEXT_PUBLIC_AGRI_SUPABASE_KEY!;

export function creaClientBrowser() {
  return createBrowserClient(url, anonKey, { db: { schema: "agriturismi" }, cookieOptions: { name: "sb-agriturismi-auth-token" } });
}

