import { NextRequest, NextResponse } from "next/server";
import { creaClientServer } from "@/lib/supabase-server";
import { validaCandidatura } from "@/lib/candidatura-link";
import { salvaCandidatura, salvaTemporanea, cancellaTemporanea, leggiTemporanea } from "@/lib/candidatura-link-server";

export async function POST(request: NextRequest) {
  const origin = request.headers.get("origin");
  if(!origin || origin!==request.nextUrl.origin) return NextResponse.json({errore:"Richiesta non valida."},{status:403});
  let body: unknown;
  try { body = await request.json(); } catch {return NextResponse.json({errore:"Modulo non valido."},{status:400});}
  try {
    const sb = await creaClientServer();
    const {data:{user}} = await sb.auth.getUser();
    const riprova = !!body && typeof body==="object" && (body as Record<string,unknown>).riprova===true;
    let input;
    try {
      input = riprova ? await leggiTemporanea() : validaCandidatura(body);
      if(!input) throw new Error("Il modulo è scaduto. Reinserisci i link.");
    } catch(e) {return NextResponse.json({errore:e instanceof Error?e.message:"Modulo non valido."},{status:400});}
    if(user?.email_confirmed_at && user.email?.toLowerCase()===input.email){
      const id = await salvaCandidatura(sb,input);
      await cancellaTemporanea();
      return NextResponse.json({ok:true,id});
    }
    if(riprova) return NextResponse.json({errore:"Accedi con l'email usata nel modulo."},{status:401});
    try {await salvaTemporanea(input);} catch(e) {return NextResponse.json({errore:e instanceof Error?e.message:"Modulo non valido."},{status:400});}
    const {error} = await sb.auth.signInWithOtp({email:input.email,options:{shouldCreateUser:true,emailRedirectTo:request.nextUrl.origin+"/auth/callback?next=/aggiungi-struttura"}});
    if(error) {await cancellaTemporanea();return NextResponse.json({errore:"Non è stato possibile inviare il link. Riprova tra qualche minuto."},{status:429});}
    return NextResponse.json({verificaEmail:true});
  } catch {return NextResponse.json({errore:"Servizio momentaneamente indisponibile. Riprova senza reinserire i dati."},{status:503});}
}
