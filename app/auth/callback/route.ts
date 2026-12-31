import { NextRequest, NextResponse } from "next/server";
import { creaClientServer } from "@/lib/supabase-server";
import { leggiTemporanea, salvaCandidatura, cancellaTemporanea } from "@/lib/candidatura-link-server";
export async function GET(request:NextRequest){
 const u=new URL(request.url);
 const hostFlow=u.searchParams.get("next")==="/aggiungi-struttura";
 try{
  const sb=await creaClientServer();
  const code=u.searchParams.get("code"),tokenHash=u.searchParams.get("token_hash");
  const result=code?await sb.auth.exchangeCodeForSession(code):tokenHash&&["email","magiclink"].includes(u.searchParams.get("type")??"")?await sb.auth.verifyOtp({token_hash:tokenHash,type:"email"}):null;
  if(result&&!result.error&&result.data.user){
   if(hostFlow){
    const pending=await leggiTemporanea();
    if(pending&&result.data.user.email_confirmed_at&&result.data.user.email?.toLowerCase()===pending.email){
     try{await salvaCandidatura(sb,pending);await cancellaTemporanea();return NextResponse.redirect(new URL("/dashboard/candidature-link",u.origin));}
     catch{return NextResponse.redirect(new URL("/aggiungi-struttura?errore=salvataggio",u.origin));}
    }
   }
   const id=result.data.user.id;
   const {error:pe}=await sb.from("profiles").upsert({id},{onConflict:"id",ignoreDuplicates:true});
   if(!pe){
    const {data:p}=await sb.from("profiles").select("ruolo").eq("id",id).maybeSingle();
    if(p?.ruolo==="admin")return NextResponse.redirect(new URL("/admin",u.origin));
    if(hostFlow){await sb.rpc("record_host_step",{p_step:"link"});return NextResponse.redirect(new URL("/aggiungi-struttura",u.origin));}
    return NextResponse.redirect(new URL("/dashboard",u.origin));
   }
  }
 }catch{/* no session */}
 return NextResponse.redirect(new URL("/registrati?errore=link",u.origin));
}
