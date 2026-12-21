"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { accedi, accediConGoogle } from "@/lib/auth";
import { creaClientBrowser } from "@/lib/supabase";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [linkInviato,setLinkInviato]=useState(false);
  const [errore, setErrore] = useState("");
  const [caricamento, setCaricamento] = useState(false);
  const [googleCaricamento, setGoogleCaricamento] = useState(false);
  const [controlloSessione, setControlloSessione] = useState(true);

  async function destinazione(){
    const sb=creaClientBrowser();
    const {data:{user}}=await sb.auth.getUser();
    if(!user)return null;
    const {data:p}=await sb.from("profiles").select("ruolo").eq("id",user.id).maybeSingle();
    if(p?.ruolo==="admin")return "/admin";
    return new URLSearchParams(window.location.search).get("redirect")==="/aggiungi-struttura"?"/aggiungi-struttura":"/dashboard";
  }
  useEffect(() => {
    void destinazione().then(path=>{if(path)router.replace(path);else setControlloSessione(false)}).catch(()=>setControlloSessione(false));
  }, [router]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (caricamento) return;
    setErrore("");
    setCaricamento(true);

    const { error } = await accedi(email, password);

    if (error) {
      setErrore("Email o password non corretti.");
      setCaricamento(false);
      return;
    }

    router.replace(await destinazione() || "/dashboard");
    router.refresh();
  }

  async function handleGoogle() {
    if (googleCaricamento) return;
    setGoogleCaricamento(true);
    const redirectTo = `${window.location.origin}/auth/callback`;
    const { error } = await accediConGoogle(redirectTo);
    if (error) {
      setErrore("Errore durante l'accesso con Google.");
      setGoogleCaricamento(false);
    }
  }

  if (controlloSessione) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="w-6 h-6 border-2 border-[#2D6A4F] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8">
      <h1 className="text-2xl font-bold text-gray-900 mb-1">Accedi</h1>
      <p className="text-sm text-gray-500 mb-6">
        Non hai un account?{" "}
        <Link
          href="/registrati"
          className="font-medium hover:underline"
          style={{ color: "#2D6A4F" }}
        >
          Accedi con link email
        </Link>
      </p>

      <form onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-4">
        <div>
          <label
            htmlFor="email"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Email
          </label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:border-transparent transition"
            placeholder="nome@esempio.it"
          />
        </div>

        <div>
          <label
            htmlFor="password"
            className="block text-sm font-medium text-gray-700 mb-1"
          >
            Password
          </label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            autoComplete="current-password"
            className="w-full px-4 py-3 rounded-xl border border-gray-200 text-sm focus:outline-none focus:ring-2 focus:ring-[#2D6A4F] focus:border-transparent transition"
            placeholder="••••••••"
          />
        </div>

        {errore && (
          <p className="text-sm text-red-600 bg-red-50 px-4 py-3 rounded-lg">
            {errore}
          </p>
        )}

        <button
          type="submit"
          disabled={caricamento}
          className="w-full py-3 rounded-xl font-semibold text-white text-sm transition-opacity hover:opacity-90 active:opacity-80 disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          style={{ backgroundColor: "#2D6A4F" }}
        >
          {caricamento && <Loader2 size={16} className="animate-spin" />}
          {caricamento ? "Accesso in corso…" : "Accedi"}
        </button>
      </form>

      <button type="button" disabled={caricamento||!email} onClick={async()=>{setCaricamento(true);setErrore("");try{const {error}=await creaClientBrowser().auth.signInWithOtp({email:email.trim().toLowerCase(),options:{shouldCreateUser:false,emailRedirectTo:window.location.origin+"/auth/callback"}});if(error)throw error;setLinkInviato(true)}catch{setErrore("Impossibile inviare il link. Controlla l’indirizzo o riprova.")}finally{setCaricamento(false)}}} className="mt-4 w-full border rounded-xl py-3 text-sm font-medium disabled:opacity-50">Accedi tramite link email</button>
      {linkInviato&&<p role="status" className="text-sm text-green-800 mt-2">Controlla la tua email e apri il link nello stesso browser.</p>}
      <div className="relative my-5">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-100" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-white px-3 text-xs text-gray-400">oppure</span>
        </div>
      </div>

      <button
        onClick={() => void handleGoogle()}
        disabled={googleCaricamento}
        className="w-full py-3 rounded-xl font-medium text-sm text-gray-700 border border-gray-200 hover:bg-gray-50 transition-colors flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {googleCaricamento ? (
          <Loader2 size={16} className="animate-spin" />
        ) : (
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 0 1-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
              fill="#4285F4"
            />
            <path
              d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z"
              fill="#34A853"
            />
            <path
              d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
              fill="#FBBC05"
            />
            <path
              d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
              fill="#EA4335"
            />
          </svg>
        )}
        Accedi con Google
      </button>
    </div>
  );
}

