import type { Metadata } from "next";
import { creaClientServer } from "@/lib/supabase-server";
import FormCandidaturaLink from "@/components/FormCandidaturaLink";
import FormAggiungi from "./FormAggiungi";
import Link from "next/link";
export const metadata:Metadata={title:"Inserisci il tuo agriturismo gratis — agriturismi.app",description:"Mandaci i link della tua struttura. Prepariamo gratuitamente la tua scheda; pubblichiamo dopo la tua approvazione e la verifica."};
export default async function AggiungiStrutturaPage({searchParams}:{searchParams:Promise<{manuale?:string;errore?:string}>}){
  const params=await searchParams;
  let user:{id:string;email?:string}|null=null;
  try{const sb=await creaClientServer();user=(await sb.auth.getUser()).data.user;}catch{}
  return <div className="bg-[#FAFAF7] min-h-screen py-8 sm:py-12 px-4"><div className="max-w-xl mx-auto">
    {params.manuale==="1"&&user?<><Link href="/aggiungi-struttura" className="block mb-4 text-[#365d43] underline">Preferisci mandarci i link?</Link><FormAggiungi userId={user.id}/></>:<>
      <FormCandidaturaLink emailIniziale={user?.email} riprova={params.errore==="salvataggio"} linkScaduto={params.errore==="link"}/>
      {user&&<p className="text-center mt-4 text-sm"><Link className="underline text-[#365d43]" href="/aggiungi-struttura?manuale=1">Preferisci compilare la scheda autonomamente?</Link></p>}
    </>}
  </div></div>;
}
