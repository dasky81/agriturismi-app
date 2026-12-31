import Link from "next/link";
import { creaClientServer } from "@/lib/supabase-server";
import { ArrowUpRight, Users, Building2, BarChart2, ShieldCheck, Mail, FileCheck, Newspaper } from "lucide-react";

type Overview = {
  sessioni:number; utenti:number; gestori:number; nuovi_gestori:number; gestori_senza_struttura:number;
  strutture:number; pubblicate:number; storiche_private:number; candidature:number; rivendicazioni:number;
  contatti:number; articoli:number; funnel:number[];
  regioni:{regione:string; totale:number; pubblicate:number; candidature:number}[];
};
const labels=["Clic su Inserisci la tua struttura","Email di accesso richiesta","Primo rientro dal link","Primo accordo accettato","Prima bozza salvata"];
const number=(v:number)=>new Intl.NumberFormat("it-IT").format(v);

export const dynamic="force-dynamic";
export default async function AdminPanoramica({searchParams}:{searchParams:Promise<{days?:string}>}) {
  const requested=Number((await searchParams).days||30);
  const days=[1,7,30,90].includes(requested)?requested:30;
  const sb=await creaClientServer();
  const {data,error}=await sb.rpc("admin_overview",{p_days:days});
  const m=data as Overview|null;
  const {count:linkCount,error:linkError}=await sb.from("candidature_link").select("id",{count:"exact",head:true}).neq("stato","pubblicata");
  const period=days===1?"Ultime 24 ore":`Ultimi ${days} giorni`;
  return <div className="max-w-[1450px] mx-auto space-y-6">
    <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
      <div><p className="text-sm font-semibold text-[#52715b]">Agriturismi.app · SHG Travel</p><h1 className="text-3xl sm:text-4xl font-semibold tracking-tight text-[#233b2a] mt-1">Super Admin</h1><p className="mt-2 text-sm text-gray-600">Visite, iscrizioni e gestione del portale.</p></div>
      <div className="flex flex-wrap gap-1 items-center bg-white border border-gray-200 rounded-xl p-1 shadow-sm" aria-label="Periodo statistiche">
        {[1,7,30,90].map(d=><Link aria-current={days===d?"page":undefined} key={d} href={`/admin?days=${d}`} className={`text-sm rounded-lg font-medium px-3 py-2 ${days===d?"bg-[#253e2c] text-white":"text-gray-600 hover:bg-gray-100"}`}>{d===1?"24 h":`${d} gg`}</Link>)}
      </div>
    </div>
    {error||!m?<div role="alert" className="p-5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900">Dati temporaneamente non disponibili. <Link href={`/admin?days=${days}`} className="underline">Riprova</Link>.</div>:<>
      <section><Link href="/admin/candidature-link" className="flex items-center justify-between gap-3 mb-5 bg-white border border-[#dce4dc] rounded-xl p-4 shadow-sm hover:border-[#759580]"><div><p className="font-semibold text-[#263e2b]">Candidature via link</p><p className="text-xs text-gray-500">Richieste da elaborare o da approvare</p></div><p className="text-2xl font-semibold text-[#263e2b]">{linkError?"—":number(linkCount??0)}</p></Link><h2 className="text-lg font-semibold mb-3">Visite e iscrizioni <span className="text-sm font-normal text-gray-500">· {period}</span></h2>
      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        {[
          {label:"Sessioni",value:m.sessioni,note:"Con consenso statistico",icon:BarChart2,href:"/admin/analytics"},
          {label:"Nuovi gestori",value:m.nuovi_gestori,note:"Primo accesso dal link",icon:Users,href:"/admin/utenti"},
          {label:"Gestori totali",value:m.gestori,note:`${m.gestori_senza_struttura} senza struttura`,icon:Users,href:"/admin/utenti"},
          {label:"Candidature private",value:m.candidature,note:"Gestori reali, non pubblicate",icon:FileCheck,href:"/admin/strutture"},
          {label:"Schede pubblicate",value:m.pubblicate,note:`${m.strutture} schede complessive`,icon:Building2,href:"/admin/strutture"},
          {label:"Catalogo storico",value:m.storiche_private,note:"Private, senza gestore",icon:Building2,href:"/admin/strutture"},
          {label:"Rivendicazioni",value:m.rivendicazioni,note:"In attesa di decisione",icon:ShieldCheck,href:"/admin/rivendicazioni"},
          {label:"Contatti non letti",value:m.contatti,note:"Richieste di assistenza",icon:Mail,href:"/admin/contatti"}
        ].map(({label,value,note,icon:Icon,href})=><Link key={label} href={href} className="group bg-white border border-[#dce4dc] rounded-xl p-4 sm:p-5 shadow-sm hover:border-[#759580] transition">
          <div className="flex items-start justify-between gap-2"><Icon size={20} className="text-[#52715b]"/><ArrowUpRight size={15} className="text-gray-400 group-hover:text-[#253e2c]"/></div>
          <p className="text-3xl font-semibold text-[#263e2b] mt-4 tabular-nums">{number(value)}</p><p className="font-semibold text-sm text-gray-800 mt-1">{label}</p><p className="text-xs text-gray-500 mt-1">{note}</p>
        </Link>)}
      </div></section>
      <section className="bg-white border border-[#dce4dc] rounded-xl p-5 sm:p-6">
        <h2 className="text-xl font-semibold text-[#263e2b]">Percorso di iscrizione gestori</h2>
        <p className="text-sm text-gray-600 mt-1 mb-5">I primi due passaggi contano sessioni con consenso; gli altri account unici. Amministratori e prove interne identificabili sono esclusi.</p>
        <div className="space-y-4">{labels.map((label,i)=>{
          const value=m.funnel[i]; const max=Math.max(1,...m.funnel);
          return <div key={label} className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_36px] sm:grid-cols-[minmax(175px,1fr)_2fr_48px] gap-3 items-center">
            <span className="text-sm font-medium">{label}</span><div className="h-2.5 bg-[#e8efe7] rounded-full overflow-hidden"><div className="bg-[#52715b] h-full rounded-full" style={{width:`${value/max*100}%`}}/></div><span className="text-right font-semibold tabular-nums">{number(value)}</span>
          </div>})}</div>
        <p className="text-xs text-gray-500 mt-5">Conteggi dal nuovo sistema, non retroattivi. L’accordo viene registrato all’invio del modulo, prima del salvataggio; non indica una pubblicazione.</p>
        <Link href="/registrati?ruolo=proprietario&test=1" className="inline-flex mt-4 text-sm text-[#365d43] font-medium underline">Avvia una prova interna (usa un alias del tuo Gmail)</Link>
      </section>
      <div className="grid lg:grid-cols-[1.4fr_1fr] gap-4">
        <section className="rounded-xl bg-white border border-[#dce4dc] p-5"><h2 className="font-semibold text-lg mb-4">Strutture per regione</h2>
          <div className="overflow-auto"><table className="w-full text-sm text-left"><thead className="bg-[#f4f6f3] text-gray-600"><tr>{["Regione","Totali","Pubblicate","Candidature"].map(h=><th key={h} className="py-2 px-2 font-medium whitespace-nowrap">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">
          {m.regioni.map(r=><tr key={r.regione}><td className="px-2 py-2 font-medium">{r.regione}</td><td className="px-2">{r.totale}</td><td className="px-2">{r.pubblicate}</td><td className="px-2">{r.candidature}</td></tr>)}</tbody></table>{!m.regioni.length&&<p className="p-5 text-gray-500">Nessuna struttura.</p>}</div>
        </section>
        <section className="bg-white border border-[#dce4dc] rounded-xl p-5"><h2 className="font-semibold text-lg mb-4">Gestione portale</h2>
          {[
           ["Utenti e gestori","/admin/utenti",`${m.utenti} utenti reali`],["Candidature via link","/admin/candidature-link","Prepara e fai approvare le bozze"],["Strutture e approvazioni","/admin/strutture","Verifica manuale prima della pubblicazione"],
           ["Rivendicazioni","/admin/rivendicazioni","Gestisci le richieste di titolarità"],["Magazine","/admin/blog",`${m.articoli} articoli pubblicati`],
           ["Recensioni","/admin/recensioni","Moderazione"],["Network","/admin/network","Luoghi e portali collegati"],["Registro attività","/admin/audit","Modifiche amministrative"]
          ].map(([label,href,note])=><Link key={href} href={href} className="flex items-center justify-between gap-3 border-b border-gray-100 py-3 last:border-none hover:text-[#365d43]"><div><p className="text-sm font-semibold">{label}</p><p className="text-xs text-gray-500">{note}</p></div><ArrowUpRight size={16}/></Link>)}
        </section>
      </div>
    </>}
    <div className="text-xs text-gray-500 flex gap-2 items-center"><Newspaper size={14}/> Database condiviso Viaggi.app · dati Agriturismi separati · nessun servizio analytics esterno.</div>
  </div>;
}
