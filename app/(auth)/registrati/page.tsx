import FormCandidaturaLink from "@/components/FormCandidaturaLink";
import { creaClientServer } from "@/lib/supabase-server";
export default async function RegistratiPage({searchParams}:{searchParams:Promise<{errore?:string}>}){
  let email="";
  try{const sb=await creaClientServer();const {data:{user}}=await sb.auth.getUser();email=user?.email||"";}catch{}
  const params=await searchParams;
  return <FormCandidaturaLink emailIniziale={email} riprova={params.errore==="salvataggio"} linkScaduto={params.errore==="link"}/>;
}
