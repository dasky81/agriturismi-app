import { NextRequest, NextResponse } from "next/server";
import { creaClientServer } from "@/lib/supabase-server";

export async function GET(request:NextRequest){
  const u=new URL(request.url);
  const next=u.searchParams.get("next")==="/aggiungi-struttura"?"/aggiungi-struttura":"/dashboard";
  try{
    const sb=await creaClientServer();
    const code=u.searchParams.get("code");
    const tokenHash=u.searchParams.get("token_hash");
    if(code){
      const {error,data}=await sb.auth.exchangeCodeForSession(code);
      if(!error&&data.user){const {error:profileError}=await sb.from("profiles").upsert({id:data.user.id},{onConflict:"id",ignoreDuplicates:true});if(!profileError)return NextResponse.redirect(new URL(next,u.origin));}
    }else if(tokenHash&&["email","magiclink"].includes(u.searchParams.get("type")??"")){
      const {error,data}=await sb.auth.verifyOtp({token_hash:tokenHash,type:"email"});
      if(!error&&data.user){const {error:profileError}=await sb.from("profiles").upsert({id:data.user.id},{onConflict:"id",ignoreDuplicates:true});if(!profileError)return NextResponse.redirect(new URL(next,u.origin));}
    }
  }catch{ /* no session */ }
  return NextResponse.redirect(new URL("/registrati?errore=link",u.origin));
}
