"use client";
import {useEffect,useState,useMemo,useCallback} from "react";
import {creaClientBrowser} from "@/lib/supabase";
type Utente={id:string;nome:string|null;cognome:string|null;email:string|null;ruolo:string;created_at:string;email_confirmed_at:string|null;last_sign_in_at:string|null;strutture_count:number;interno:boolean};
const date=(v:string|null)=>v?new Date(v).toLocaleString("it-IT",{timeZone:"Europe/Rome",dateStyle:"short",timeStyle:"short"}):"—";
export default function AdminUtenti(){
 const sb=useMemo(()=>creaClientBrowser(),[]);
 const [rows,setRows]=useState<Utente[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(""),[query,setQuery]=useState(""),[filter,setFilter]=useState("tutti"),[internal,setInternal]=useState(true),[busy,setBusy]=useState("");
 const reload=useCallback(async()=>{setLoading(true);const {data,error}=await sb.rpc("admin_users_list");if(error)setError("Impossibile leggere gli utenti. Riprova.");else {setRows((data??[]) as Utente[]);setError("");}setLoading(false);},[sb]);
 useEffect(()=>{void reload()},[reload]);
 const visible=rows.filter(u=>(internal||!u.interno)&&(filter==="tutti"||filter===u.ruolo)&&[u.email,u.nome,u.cognome].join(" ").toLowerCase().includes(query.toLowerCase()));
 async function role(u:Utente,value:string){
  if(u.ruolo==="admin"||u.interno||!["visitatore","proprietario"].includes(value))return;
  if(!confirm("Modificare il ruolo di "+(u.email||"questo utente")+"?"))return;
  setBusy(u.id);setError("");
  const r=await sb.from("profiles").update({ruolo:value}).eq("id",u.id).select("id").single();
  if(r.error)setError("Ruolo non modificato. Riprova.");else setRows(current=>current.map(x=>x.id===u.id?{...x,ruolo:value}:x));
  setBusy("");
 }
 return <div className="space-y-5"><div><h1 className="text-2xl font-semibold">Utenti e gestori</h1><p className="text-sm text-gray-600 mt-1">Account Agriturismi, conferma email, ultimo accesso, ruolo e schede. Gli account degli altri portali non vengono mostrati.</p></div>
 <div className="flex flex-wrap gap-3 items-center"><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Cerca nome o email" className="border rounded-lg p-2.5 bg-white text-sm" aria-label="Cerca utenti"/><select value={filter} onChange={e=>setFilter(e.target.value)} className="border rounded-lg p-2.5 bg-white text-sm" aria-label="Filtra ruolo"><option value="tutti">Tutti i ruoli</option><option value="proprietario">Gestori</option><option value="visitatore">Visitatori</option><option value="admin">Admin</option></select><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={internal} onChange={e=>setInternal(e.target.checked)}/> Includi admin e prove interne</label><button onClick={()=>void reload()} className="px-3 py-2 border rounded-lg bg-white text-sm">Aggiorna</button></div>
 {error&&<p role="alert" className="bg-red-50 p-3 rounded-lg text-red-800 text-sm">{error}</p>}
 <div className="rounded-xl border bg-white overflow-auto">{loading?<p className="p-6">Caricamento…</p>:<><table className="w-full min-w-[790px] text-sm text-left"><thead className="bg-gray-50"><tr>{["Utente","Ruolo","Email verificata","Registrato","Ultimo accesso (network)","Strutture","Modifica ruolo"].map(h=><th key={h} className="p-3 text-xs text-gray-600">{h}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{visible.map(u=><tr key={u.id}><td className="p-3"><strong>{[u.nome,u.cognome].filter(Boolean).join(" ")||"—"}</strong><p className="text-xs text-gray-600">{u.email}</p>{u.interno&&<p className="text-xs text-amber-700">Interno</p>}</td><td className="p-3">{u.ruolo==="admin"?"Super Admin":u.ruolo==="proprietario"?"Gestore":"Visitatore"}</td><td className="p-3">{u.email_confirmed_at?"Sì":"No"}</td><td className="p-3">{date(u.created_at)}</td><td className="p-3">{date(u.last_sign_in_at)}</td><td className="p-3">{u.strutture_count}</td><td className="p-3">{u.interno||u.ruolo==="admin"?<span className="text-xs text-gray-500">Protetto</span>:<select aria-label="Modifica ruolo" value={u.ruolo} disabled={busy===u.id} onChange={e=>void role(u,e.target.value)} className="border rounded-lg p-2"><option value="visitatore">Visitatore</option><option value="proprietario">Gestore</option></select>}</td></tr>)}</tbody></table>{!visible.length&&<p className="p-6 text-sm text-gray-500">Nessun utente corrisponde ai filtri.</p>}</>}</div><p className="text-xs text-gray-500">Visualizzati {visible.length} record (fino a 500 profili recenti). Gli accessi Auth sono condivisi nel network, i profili e le strutture sono separati.</p>
 </div>
}
