import { creaClientServer } from "@/lib/supabase-server";
import Link from "next/link";
export default async function Analytics(){
 const sb=await creaClientServer();
 const results=await Promise.all([1,7,30,90].map(p_days=>sb.rpc("admin_overview",{p_days})));
 return <section className="space-y-5"><h1 className="text-2xl font-semibold">Visite e statistiche</h1><p className="text-sm text-gray-600">Sessioni uniche con consenso statistico, senza indirizzi IP, account, cookie pubblicitari o servizi esterni. Bot e prove interne identificabili esclusi; le statistiche iniziano dalla nuova attivazione.</p><div className="grid grid-cols-2 lg:grid-cols-4 gap-4">{[1,7,30,90].map((d,i)=><div key={d} className="rounded-xl border bg-white p-5"><p className="text-sm text-gray-600">{d===1?"Ultime 24 ore":`Ultimi ${d} giorni`}</p><p className="text-3xl font-semibold mt-3">{results[i].error?"—":results[i].data?.sessioni??"—"}</p><p className="text-xs text-gray-500">Sessioni</p></div>)}</div><Link href="/admin" className="text-sm font-medium underline">Vedi il percorso delle iscrizioni</Link></section>
}
