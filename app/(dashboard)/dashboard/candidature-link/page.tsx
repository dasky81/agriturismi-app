"use client";
import {useCallback,useEffect,useState} from "react";
import Link from "next/link";
import {creaClientBrowser} from "@/lib/supabase";
import {STATO,type CandidaturaLink} from "@/lib/candidatura-tipi";
import RiepilogoBozzaLink from "@/components/RiepilogoBozzaLink";
function Richiesta({r,refresh}:{r:CandidaturaLink;refresh:()=>Promise<void>}){
 const [note,setNote]=useState("");
 const [busy,setBusy]=useState(false);
 const [errore,setErrore]=useState("");
 async function decidi(approva:boolean){
  if(approva&&!confirm("Confermi che i dati della bozza sono corretti e autorizzi la pubblicazione dopo la verifica?"))return;
  if(!approva&&!note.trim()){setErrore("Descrivi quali correzioni desideri.");return;}
  setBusy(true);setErrore("");
  try{const {error}=await creaClientBrowser().rpc("esito_candidatura_link",{p_id:r.id,p_approva:approva,p_note:approva?"":note});if(error)throw error;await refresh();}
  catch{setErrore("Non è stato possibile salvare la decisione. Riprova.");}finally{setBusy(false);}
 }
 return <article className="bg-white p-5 rounded-xl border border-gray-200 space-y-4">
  <div><p className="font-bold text-[#365d43]">{STATO[r.stato]}</p><p className="text-sm text-gray-500">Richiesta del {new Date(r.created_at).toLocaleDateString("it-IT")}</p></div>
  <ul className="list-disc pl-5 text-sm text-gray-600 space-y-1">{r.links.map(url=><li key={url} className="break-all">{url}</li>)}</ul>
  {r.bozza&&<RiepilogoBozzaLink bozza={r.bozza}/>}
  {r.stato==="ricevuta"&&<p>Abbiamo ricevuto i tuoi link. Il nostro team preparerà la scheda privata per te.</p>}
  {r.stato==="bozza"&&<>
    <p>Controlla i dati: la scheda non verrà pubblicata prima della tua approvazione e della verifica del team.</p>
    <button type="button" disabled={busy} onClick={()=>decidi(true)} className="block w-full px-4 py-3 bg-[#365d43] rounded-xl text-white font-semibold disabled:opacity-50">Approvo la scheda</button>
    <label className="block text-sm font-medium">Vuoi chiedere una correzione?<textarea value={note} onChange={e=>setNote(e.target.value)} maxLength={1500} rows={3} className="block w-full border rounded-lg p-3 mt-1 text-base" placeholder="Indica cosa desideri modificare"/></label>
    <button type="button" disabled={busy} onClick={()=>decidi(false)} className="block w-full px-4 py-3 rounded-xl border font-semibold disabled:opacity-50">Invia richiesta di correzione</button>
  </>}
  {r.stato==="da_correggere"&&<p className="whitespace-pre-wrap">Correzioni richieste: {r.osservazioni}</p>}
  {r.stato==="approvata"&&<p>Approvazione registrata. Il team verificherà la titolarità prima di pubblicare.</p>}
  {r.stato==="pubblicata"&&<p>La scheda è stata pubblicata. <Link className="underline" href="/dashboard">Vai alla tua dashboard</Link>.</p>}
  {errore&&<p role="alert" className="bg-red-50 text-red-800 p-3 rounded-lg">{errore}</p>}
 </article>;
}
export default function CandidatureGestore(){
 const [rows,setRows]=useState<CandidaturaLink[]>([]);
 const [loading,setLoading]=useState(true);
 const [errore,setErrore]=useState("");
 const carica=useCallback(async()=>{try{const sb=creaClientBrowser();const {data:{user}}=await sb.auth.getUser();if(!user)throw Error();const {data,error}=await sb.from("candidature_link").select("*").eq("proprietario_id",user.id).order("created_at",{ascending:false});if(error)throw error;setRows((data||[]) as CandidaturaLink[]);setErrore("");}catch{setErrore("Non è stato possibile caricare le richieste. Riprova.");}finally{setLoading(false);}},[]);
 useEffect(()=>{void carica();},[carica]);
 return <section className="max-w-2xl space-y-5"><h1 className="text-3xl font-semibold text-[#263a2d]">Le mie candidature</h1>
 {loading?<p>Caricamento…</p>:errore?<p role="alert">{errore}</p>:rows.length===0?<p>Nessuna candidatura via link ricevuta.</p>:rows.map(r=><Richiesta key={r.id+":"+r.stato} r={r} refresh={carica}/>)}
 <Link className="inline-block px-4 py-3 border rounded-xl font-medium text-[#365d43]" href="/aggiungi-struttura">Invia i link di un altro agriturismo</Link>
 </section>;
}
