"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { CheckCircle, Link2, Mail } from "lucide-react";
import { validaCandidatura } from "@/lib/candidatura-link";
import { eventAgri, isInternalEmail } from "@/lib/agri-analytics";

const campi = [
  ["Primo link della struttura","https://www.agriturismo.it"],
  ["Secondo link (facoltativo)","https://www.booking.com/…"],
  ["Terzo link (facoltativo)","https://www.instagram.com/…"],
  ["Quarto link (facoltativo)","https://www.facebook.com/…"],
];
export default function FormCandidaturaLink({emailIniziale="",riprova=false,linkScaduto=false}:{emailIniziale?:string;riprova?:boolean;linkScaduto?:boolean}){
  const [email,setEmail]=useState(emailIniziale);
  const [links,setLinks]=useState(["","","",""]);
  const [accetto,setAccetto]=useState(false);
  const [busy,setBusy]=useState(false);
  const [sent,setSent]=useState(false);
  const [errore,setErrore]=useState("");
  const [retry,setRetry]=useState(riprova);
  const router=useRouter();
  async function invia(e:React.FormEvent){
    e.preventDefault(); if(busy)return;
    setErrore("");
    let payload:unknown;
    try {payload=retry?{riprova:true}:validaCandidatura({email,links,accetto});}
    catch(e){setErrore(e instanceof Error?e.message:"Controlla i dati.");return;}
    setBusy(true);
    try{
      const res=await fetch("/api/candidatura-link",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(payload)});
      const data=await res.json();
      if(!res.ok)throw new Error(data.errore||"Invio non riuscito.");
      if(data.ok){router.push("/dashboard/candidature-link");router.refresh();return;}
      if(data.verificaEmail){eventAgri("email",isInternalEmail(email));setSent(true);}
      else throw new Error("Risposta inattesa. Riprova.");
    }catch(e){setErrore(e instanceof Error?e.message:"Invio non riuscito.");}
    finally{setBusy(false);}
  }
  if(sent)return <section className="bg-white border border-[#dce4d9] rounded-3xl p-6 sm:p-9 text-center" role="status">
    <Mail className="mx-auto text-[#365d43] mb-4" size={40}/>
    <h2 className="text-2xl font-bold text-[#263a2d]">Conferma la tua email</h2>
    <p className="mt-4 text-gray-700">Apri il link inviato a <strong className="break-all">{email}</strong> nello stesso browser, entro un'ora. Salveremo automaticamente la candidatura, senza farti ricompilare i link.</p>
    <p className="mt-3 text-sm text-gray-600">Non trovi l’email? Controlla lo spam oppure modifica l’indirizzo e riprova.</p>
    <button className="mt-5 underline text-[#365d43]" onClick={()=>setSent(false)}>Modifica i dati o rinvia il link</button>
  </section>;
  return <section className="bg-white rounded-3xl shadow-sm border border-[#dce4d9] p-5 sm:p-9">
    <div className="flex items-center gap-2 text-[#365d43] font-semibold text-sm"><Link2 size={20}/> Iscrizione gratuita</div>
    <h1 className="text-3xl sm:text-4xl font-serif font-medium text-[#263a2d] mt-3 leading-tight">Mandaci i link.<br/>Alla scheda pensiamo noi.</h1>
    <p className="mt-3 mb-6 text-gray-600">Hai già un sito, una scheda su un portale o una pagina social? Inviaci almeno un link e prepareremo gratuitamente la scheda del tuo agriturismo.</p>
    {linkScaduto&&!retry&&<p role="alert" className="mb-4 p-3 rounded-xl bg-amber-50">Il link non è più utilizzabile. Reinvia il modulo per riceverne uno nuovo.</p>}
    <form className="space-y-4" onSubmit={invia}>
      {retry?<><p className="rounded-xl bg-amber-50 p-4 text-gray-700">L’email è verificata, ma l’ultima candidatura non è ancora stata salvata. Puoi ritentare senza ricompilare il modulo.</p><button type="button" className="underline text-[#365d43]" onClick={()=>setRetry(false)}>Inserisci nuovamente i dati</button></>:<>
        {campi.map(([label,placeholder],i)=><label key={label} className="block font-medium text-sm text-gray-700">{label}{i===0?" *":""}
          <input type="url" required={i===0} maxLength={500} value={links[i]} placeholder={placeholder} autoComplete="url" onChange={e=>setLinks(prev=>prev.map((link,j)=>j===i?e.target.value:link))} className="block w-full mt-1.5 px-4 py-3 rounded-xl border border-gray-300 text-base focus:outline-[#365d43]"/>
        </label>)}
        <label className="block font-medium text-sm text-gray-700">Email del gestore *
          <input type="email" required maxLength={254} autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)} placeholder="info@agriturismo.it" className="block w-full mt-1.5 px-4 py-3 rounded-xl border border-gray-300 text-base focus:outline-[#365d43]"/>
        </label>
        <label className="flex items-start gap-3 text-sm text-gray-700">
          <input type="checkbox" required checked={accetto} onChange={e=>setAccetto(e.target.checked)} className="mt-1 h-5 w-5 shrink-0 accent-[#365d43]"/>
          <span>Confermo di essere il titolare o gestore autorizzato dell’agriturismo, autorizzo la preparazione della scheda dai link forniti e dichiaro di poter autorizzare l’uso dei materiali che fornirò. Accetto i <Link href="/termini" target="_blank" rel="noopener noreferrer" className="underline text-[#365d43]">Termini di servizio</Link> e ho letto l’<Link href="/privacy" target="_blank" rel="noopener noreferrer" className="underline text-[#365d43]">informativa privacy</Link>.</span>
        </label>
      </>}
      {errore&&<p role="alert" className="bg-red-50 text-red-800 rounded-xl p-3 text-sm">{errore}</p>}
      <button disabled={busy} type="submit" className="w-full bg-[#365d43] text-white rounded-xl py-4 font-bold disabled:opacity-50">{busy?"Invio in corso…":retry?"Riprova il salvataggio":"Invia i link e crea la mia scheda gratis"}</button>
    </form>
    <div className="mt-5 space-y-2 text-sm text-gray-600">
      {["Nessun abbonamento e nessuna commissione","Conferma via email, senza password","La scheda resta privata fino alla tua approvazione e alla verifica del team"].map(t=><p key={t} className="flex items-start gap-2"><CheckCircle size={16} className="shrink-0 mt-0.5 text-[#365d43]"/>{t}</p>)}
    </div>
    <p className="text-center text-sm text-gray-500 mt-6">Hai già un account? <Link href="/login" className="underline text-[#365d43]">Accedi</Link> · <Link href="/rivendica-scheda" className="underline text-[#365d43]">Rivendica una scheda esistente</Link></p>
  </section>;
}
