import Link from "next/link";
import { cookies } from "next/headers";
import { creaClientServer } from "@/lib/supabase-server";
import HeaderAuth from "./HeaderAuth";

export default async function Header() {
  let utente: { nome: string | null; ruolo: string | null } | null = null;
  try {
    const jar = await cookies();
    if (!jar.getAll().some(c=>c.name.startsWith("sb-") && c.name.includes("auth-token"))) throw new Error("No session");
    const supabase = await creaClientServer();
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profilo } = await supabase.from("profiles").select("nome, ruolo").eq("id", user.id).single();
      utente = { nome: profilo?.nome ?? null, ruolo: profilo?.ruolo ?? null };
    }
  } catch { /* Il catalogo pubblico rimane consultabile durante un guasto di Auth. */ }

  return (
    <header className="sticky top-0 z-50 border-b bg-white" style={{ borderColor: "#DDDDDD" }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 flex items-center justify-between gap-4">

        {/* ── LOGO ─────────────────────────────────────────────── */}
        <Link href="/" className="flex items-center gap-2 shrink-0">
          <svg width="28" height="28" viewBox="0 0 30 30" fill="none" aria-hidden="true">
            <path
              d="M15 2C15 2 5 9 5 18C5 23.5 9.5 28 15 28C20.5 28 25 23.5 25 18C25 9 15 2 15 2Z"
              fill="#2D6A4F"
            />
            <path
              d="M15 2C15 2 15 13 10.5 20"
              stroke="#52B788"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M15 2C15 2 15 15 19.5 21"
              stroke="#52B788"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </svg>
          <div>
            <span className="text-base font-bold tracking-tight text-gray-900 block leading-tight">
              agriturismi.app
            </span>
            <span className="text-[10px] text-gray-400 leading-none">SHG · Network viaggi.app</span>
          </div>
        </Link>

        <nav aria-label="Navigazione principale" className="hidden md:flex flex-1 justify-center gap-6 text-sm font-medium text-[#365d43]">
          <Link href="/#risultati">Agriturismi</Link>
          <Link href="/blog">Magazine</Link>
          <Link href="/per-gestori">Per i gestori</Link>
        </nav>
        <Link href="/registrati?ruolo=proprietario" className="hidden lg:block px-4 py-2.5 rounded-xl font-semibold text-white bg-[#365d43] text-sm whitespace-nowrap">Inserisci gratis il tuo agriturismo</Link>
        {/* ── AUTH DESTRA ──────────────────────────────────── */}
        <HeaderAuth utente={utente} />
      </div>
    </header>
  );
}

