"use client";
import { useState } from "react";
import Link from "next/link";
import { creaClientBrowser } from "@/lib/supabase";
import { Mail, CheckCircle } from "lucide-react";

export default function RegistratiPage(){
  const [email,setEmail]=useState("");
  const [accettato,setAccettato]=useState(false);
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [errore,setErrore]=useState("");
  async function submit(e:React.FormEvent){
    e.preventDefault(); if(busy||!accettato)return;
    setErrore("");setBusy(true);
    try{
      const {error}=await creaClientBrowser().auth.signInWithOtp({
        email:email.trim().toLowerCase(),
        options:{shouldCreateUser:true,emailRedirectTo:window.location.origin+"/auth/callback?next=/aggiungi-struttura"}
      });
      if(error)throw error;
      setSent(true);
    }catch{setErrore("Il link non è stato inviato. Verifica l’indirizzo o riprova fra qualche minuto.");}
    finally{setBusy(false);}
  }
  return <section className="bg-white rounded-3xl shadow-sm border border-[#dce4d9] p-6 sm:p-9">
    {sent?<div className="text-center" role="status"><CheckCircle size={46} className="mx-auto text-[#365d43] mb-5"/><h1 className="text-2xl font-bold mb-3">Controlla la tua casella email</h1><p className="text-gray-600">È stato richiesto un link per <strong>{email}</strong>. Aprilo nello stesso browser per accedere e inserire i dati del tuo agriturismo.</p><button className="mt-6 underline text-[#365d43]" onClick={()=>setSent(false)}>Modifica indirizzo email</button></div>:<>
      <Mail className="text-[#365d43] mb-4" size={30}/>
      <h1 className="text-3xl font-serif text-[#263a2d] font-medium">Inserisci il tuo agriturismo</h1>
      <p className="text-base text-gray-600 mt-3 mb-6">La candidatura è gratuita e aperta ai gestori di tutte le regioni italiane. Ti invieremo un link di accesso: nessuna password da ricordare.</p>
      <form className="space-y-5" onSubmit={submit}>
        <label className="block text-sm font-medium">Email del gestore<input value={email} onChange={e=>setEmail(e.target.value)} type="email" required autoComplete="email" maxLength={254} placeholder="info@agriturismo.it" className="block w-full mt-2 border border-gray-300 p-3.5 rounded-xl text-base outline-[#365d43]"/></label>
        <label className="flex items-start gap-3 text-sm text-gray-600"><input type="checkbox" required checked={accettato} onChange={e=>setAccettato(e.target.checked)} className="w-5 h-5 mt-0.5 accent-[#365d43] shrink-0"/><span>Accetto i <Link href="/termini" target="_blank" className="underline">Termini di servizio</Link> e ho letto l'<Link href="/privacy" target="_blank" className="underline">informativa privacy</Link>. Confermo di essere un gestore o rappresentante autorizzato.</span></label>
        {errore&&<p role="alert" className="p-3 bg-red-50 text-red-800 rounded-xl text-sm">{errore}</p>}
        <button type="submit" className="w-full bg-[#365d43] font-bold text-white py-4 rounded-xl disabled:opacity-50" disabled={busy||!accettato}>{busy?"Invio in corso…":"Ricevi il link di accesso"}</button>
      </form>
      <p className="mt-5 text-sm text-gray-600 text-center">Hai già un account con password? <Link href="/login" className="underline text-[#365d43]">Accedi</Link></p>
      <p className="text-sm text-gray-500 text-center mt-4">La scheda non verrà pubblicata prima della verifica.</p>
    </>}
  </section>;
}
