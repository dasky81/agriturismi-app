import { cookies } from "next/headers";
import { COOKIE_CANDIDATURA, validaCandidatura, VERSIONE_ACCORDO, type CandidaturaInput } from "@/lib/candidatura-link";
import { creaClientServer } from "@/lib/supabase-server";

type Client = Awaited<ReturnType<typeof creaClientServer>>;
export async function salvaCandidatura(sb: Client, input: CandidaturaInput) {
  const {data,error} = await sb.rpc("invia_candidatura_link", {p_links: input.links, p_versione: VERSIONE_ACCORDO});
  if(error || typeof data !== "string") throw new Error("La richiesta non è ancora stata salvata. Riprova.");
  return data;
}
export async function salvaTemporanea(input: CandidaturaInput) {
  const value = Buffer.from(JSON.stringify(input),"utf8").toString("base64url");
  if(value.length>3500) throw new Error("I link sono troppo lunghi nel complesso. Rimuovi i parametri non necessari.");
  (await cookies()).set(COOKIE_CANDIDATURA,value,{httpOnly:true,secure:process.env.NODE_ENV==="production",sameSite:"lax",path:"/",maxAge:60*60});
}
export async function leggiTemporanea(): Promise<CandidaturaInput|null> {
  const value = (await cookies()).get(COOKIE_CANDIDATURA)?.value;
  if(!value) return null;
  try {return validaCandidatura(JSON.parse(Buffer.from(value,"base64url").toString("utf8")));} catch {return null;}
}
export async function cancellaTemporanea() { (await cookies()).delete(COOKIE_CANDIDATURA); }
