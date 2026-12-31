"use client";
import {useCallback,useEffect,useState} from "react";
import {creaClientBrowser} from "@/lib/supabase";
import {normalizzaLink,REGIONI} from "@/lib/candidatura-link";
import {STATO,VUOTA,type CandidaturaLink,type Bozza} from "@/lib/candidatura-tipi";
import RiepilogoBozzaLink from "@/components/RiepilogoBozzaLink";

const campi: {key:keyof Bozza;label:string;max:number;required?:boolean}[]=[
 {key:"nome",label:"Nome dell’agriturismo",max:150,required:true},
 {key:"comune",label:"Comune",max:120,required:true},
 {key:"indirizzo",label:"Indirizzo pubblico",max:250},
 {key:"sito_web",label:"Sito ufficiale",max:500},
 {key:"telefono",label:"Telefono pubblico",max:40},
 {key:"email_pubblica",label:"Email pubblica autorizzata",max:254},
];
function LinkFonte({url}:{url:string}){
 try{const valid=normalizzaLink(url);if(!valid)throw Error();return <a href={valid} target="_blank" rel="noopener noreferrer" className="underline text-[#365d43] break-all">{url}</a>;}
 catch{return <span className="break-all">{url}</span>;}
}
function Scheda({r,refresh}:{r:CandidaturaLink;refresh:()=>Promise<void>}){
 const [bozza,setBozza]=useState<Bozza>(r.bozza||VUOTA);
 const [busy,setBusy]=useState(false);
 const [errore,setErrore]=useState("");
 const modificabile=r.stato==="ricevuta"||r.stato==="da_correggere";
 async function salva(e:React.FormEvent){
  e.preventDefault();setBusy(true);setErrore("");
  try{
   const sb=creaClientBrowser();
   const {error}=await sb.rpc("prepara_candidatura_link",{p_id:r.id,p_bozza:{...bozza,sito_web:normalizzaLink(bozza.sito_web)}});
   if(error)throw new Error("Non è stato possibile salvare la bozza. Controlla tutti i campi e riprova.");
   await refresh();
  }catch(e){setErrore(e instanceof Error?e.message:"Errore.");}finally{setBusy(false);}
 }
 async function pubblica(){
  if(!confirm("Confermi la titolarità, la correttezza dei dati, i diritti sui contenuti e l'assenza di schede duplicate? Verrà pubblicata la bozza approvata."))return;
  setBusy(true);setErrore("");
  try{const {error}=await creaClientBrowser().rpc("pubblica_candidatura_link",{p_id:r.id,p_verifica:true});if(error)throw new Error("Pubblicazione non riuscita. Controlla la titolarità, lo stato e l'eventuale scheda già esistente.");await refresh();}
  catch(e){setErrore(e instanceof Error?e.message:"Errore.");}finally{setBusy(false);}
 }
 const subject=encodeURIComponent("La bozza del tuo agriturismo su agriturismi.app");
 const mailBody=encodeURIComponent("La bozza è pronta. Accedi con la tua email a https://agriturismi.app/dashboard/candidature-link per controllare e approvare i contenuti.");
 return <article className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
  <div className="flex flex-wrap gap-2 justify-between"><div><h2 className="font-bold text-lg break-all">{r.email}</h2><p className="text-xs text-gray-500">{new Date(r.created_at).toLocaleString("it-IT")}</p></div><span className="text-sm rounded-full bg-[#e8efe7] text-[#263a2d] px-3 py-1 self-start">{STATO[r.stato]}</span></div>
  <div><h3 className="font-semibold text-sm mb-1">Link del gestore (privati)</h3><ul className="space-y-1 text-sm list-disc pl-5">{r.links.map(url=><li key={url}><LinkFonte url={url}/></li>)}</ul></div>
  {r.osservazioni&&<p className="bg-amber-50 p-3 rounded-xl whitespace-pre-wrap">Correzioni richieste: {r.osservazioni}</p>}
  {modificabile?<form className="space-y-3" onSubmit={salva}>
    <p className="text-sm text-gray-600">Verifica le fonti e prepara un testo originale. Non copiare foto o altri materiali senza autorizzazione. L’email di iscrizione non diventa pubblica automaticamente.</p>
    <div className="grid sm:grid-cols-2 gap-3">
    {campi.map(c=><label key={c.key} className="text-sm font-medium">{c.label}<input required={c.required} maxLength={c.max} type={c.key==="sito_web"?"url":c.key==="email_pubblica"?"email":"text"} value={bozza[c.key]} onChange={e=>setBozza(prev=>({...prev,[c.key]:e.target.value}))} className="block border rounded-lg p-2 mt-1 w-full text-base"/></label>)}
    <label className="text-sm font-medium">Regione<select required value={bozza.regione} onChange={e=>setBozza(p=>({...p,regione:e.target.value}))} className="block border rounded-lg p-2 mt-1 w-full text-base"><option value="">Seleziona</option>{REGIONI.map(v=><option key={v}>{v}</option>)}</select></label>
    </div>
    <label className="block text-sm font-medium">Descrizione originale<textarea required minLength={20} maxLength={6000} rows={5} value={bozza.descrizione} onChange={e=>setBozza(p=>({...p,descrizione:e.target.value}))} className="block border rounded-lg p-3 mt-1 w-full text-base"/></label>
    <button disabled={busy} className="bg-[#365d43] text-white px-5 py-3 rounded-xl font-semibold disabled:opacity-50">Salva bozza per approvazione</button>
  </form>:r.bozza&&<RiepilogoBozzaLink bozza={r.bozza}/>}
  {r.stato==="bozza"&&<a href={"mailto:"+r.email+"?subject="+subject+"&body="+mailBody} className="inline-block underline text-[#365d43] font-medium">Avvisa il gestore via email</a>}
  {r.stato==="approvata"&&<button disabled={busy} onClick={pubblica} className="bg-[#365d43] text-white px-5 py-3 rounded-xl font-semibold disabled:opacity-50">Verifica e pubblica</button>}
  {errore&&<p role="alert" className="bg-red-50 text-red-800 rounded-xl p-3">{errore}</p>}
 </article>;
}
export default function CandidatureAdmin(){
 const [rows,setRows]=useState<CandidaturaLink[]>([]);
 const [loading,setLoading]=useState(true);
 const [errore,setErrore]=useState("");
 const carica=useCallback(async()=>{try{const {data,error}=await creaClientBrowser().from("candidature_link").select("*").order("created_at",{ascending:false});if(error)throw error;setRows((data||[]) as CandidaturaLink[]);setErrore("");}catch{setErrore("Impossibile caricare le candidature. Verifica che il database sia aggiornato.");}finally{setLoading(false);}},[]);
 useEffect(()=>{void carica();},[carica]);
 return <section className="max-w-4xl space-y-5"><div><h1 className="text-3xl font-semibold text-[#263a2d]">Candidature via link</h1><p className="text-gray-600 mt-2">Prepara le schede richieste dai gestori e pubblica solo dopo la loro approvazione e la verifica.</p></div>
 {loading?<p>Caricamento…</p>:errore?<p role="alert">{errore}</p>:rows.length===0?<p className="p-5 bg-white rounded-xl">Nessuna candidatura via link ricevuta.</p>:rows.map(r=><Scheda key={r.id+":"+r.stato} r={r} refresh={carica}/>)}
 </section>;
}
