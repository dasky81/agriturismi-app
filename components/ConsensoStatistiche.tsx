"use client";
import {useEffect,useState} from "react";
import {usePathname} from "next/navigation";
import Link from "next/link";
import {consentKey,eventAgri,testKey} from "@/lib/agri-analytics";
export default function ConsensoStatistiche(){
 const path=usePathname();
 const [choice,setChoice]=useState<string|null>(null);
 const [open,setOpen]=useState(false);
 const hidden=/^\/(admin|dashboard|auth|api)(\/|$)/.test(path);
 useEffect(()=>{
  if(hidden)return;
  const existing=document.cookie.split("; ").find(x=>x.startsWith(consentKey+"="))?.split("=")[1];
  setChoice(existing||null);setOpen(!existing);
  if(new URLSearchParams(location.search).get("test")==="1"){try{sessionStorage.setItem(testKey,"1")}catch{}}
  if(existing==="1")eventAgri("visita");
 },[path,hidden]);
 useEffect(()=>{
  if(hidden)return;
  const click=(e:MouseEvent)=>{
    const a=(e.target as HTMLElement|null)?.closest("a");
    if(a){const u=new URL(a.href,location.href);if(u.origin===location.origin&&u.pathname==="/registrati"&&u.searchParams.get("ruolo")==="proprietario")eventAgri("click",u.searchParams.get("test")==="1")}
  };
  document.addEventListener("click",click);return()=>document.removeEventListener("click",click);
 },[hidden]);
 function save(v:string){document.cookie=consentKey+"="+v+"; Path=/; Max-Age=15552000; SameSite=Lax; Secure";setChoice(v);setOpen(false);if(v==="1")eventAgri("visita");else try{sessionStorage.removeItem("agri_stat_session")}catch{}}
 if(hidden)return null;
 return <>{open?<aside role="region" aria-label="Preferenze statistiche" className="fixed bottom-4 left-4 right-4 sm:left-auto sm:max-w-sm z-50 bg-white border border-gray-200 rounded-xl shadow-xl p-4 text-sm">
 <strong>Statistiche facoltative</strong><p className="text-gray-600 mt-1 mb-3">Con il tuo consenso contiamo sessioni e passaggi di iscrizione, senza pubblicità o profilazione. <Link href="/cookie" className="underline">Cookie policy</Link>.</p>
 <div className="flex gap-2"><button onClick={()=>save("0")} className="flex-1 border rounded-lg px-3 py-2 font-medium">Solo necessari</button><button onClick={()=>save("1")} className="flex-1 bg-[#365d43] text-white rounded-lg px-3 py-2 font-medium">Accetta statistiche</button></div>
 </aside>:choice!==null?<div className="bg-white py-2 text-center"><button onClick={()=>setOpen(true)} className="text-xs underline text-gray-500">Preferenze statistiche</button></div>:null}</>;
}
