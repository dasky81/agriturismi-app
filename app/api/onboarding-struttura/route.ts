import { createClient } from "@supabase/supabase-js";
import { NextRequest, NextResponse } from "next/server";
import { creaClientServer } from "@/lib/supabase-server";
const regioni = ["Abruzzo","Basilicata","Calabria","Campania","Emilia-Romagna","Friuli-Venezia Giulia","Lazio","Liguria","Lombardia","Marche","Molise","Piemonte","Puglia","Sardegna","Sicilia","Toscana","Trentino-Alto Adige","Umbria","Valle d'Aosta","Veneto"];
const s=(value:unknown,max:number)=>typeof value==="string"?value.trim().slice(0,max):"";
export async function POST(request:NextRequest){
  try{
    const auth=await creaClientServer();
    const {data:{user},error:authError}=await auth.auth.getUser();
    if(authError||!user||!user.email_confirmed_at)return NextResponse.json({errore:"Conferma l'email e accedi per continuare."},{status:401});
    const body=await request.json();
    const nome=s(body.nome,150),regione=s(body.regione,70),comune=s(body.comune,120);
    const slug=s(body.slug,90).toLowerCase();
    const sito=s(body.sito_web,600),email=s(body.email,254);
    if(!nome||!regioni.includes(regione)||!comune||!/^[a-z0-9-]+$/.test(slug)||body.conferma_titolare!==true)
      return NextResponse.json({errore:"Compila i dati obbligatori e conferma la titolarità."},{status:400});
    if(sito){try{if(!["http:","https:"].includes(new URL(sito).protocol))throw Error();}catch{return NextResponse.json({errore:"Inserisci un sito web valido."},{status:400});}}
    const sb=createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!,process.env.SUPABASE_SERVICE_ROLE_KEY!,{auth:{persistSession:false}});
    const {data:profilo,error:pe}=await sb.from("profiles").select("id,ruolo").eq("id",user.id).maybeSingle();
    if(pe||!profilo)return NextResponse.json({errore:"Profilo non disponibile. Riprova."},{status:503});
    // Limit duplicate submissions; admin can manage existing applications.
    const {data:existing,error:ee}=await sb.from("agriturismi").select("id,slug").eq("proprietario_id",user.id).ilike("nome",nome.replace(/[%_]/g,"")).eq("comune",comune).limit(1);
    if(ee)return NextResponse.json({errore:"Impossibile verificare la candidatura."},{status:503});
    if(existing?.length){
      if(profilo.ruolo==="visitatore"){
        const {error}=await sb.from("profiles").update({ruolo:"proprietario"}).eq("id",user.id).eq("ruolo","visitatore");
        if(error)return NextResponse.json({errore:"Candidatura salvata ma profilo non aggiornato."},{status:503});
      }
      return NextResponse.json({ok:true,id:existing[0].id,slug:existing[0].slug});
    }
    const tipo=Array.isArray(body.tipo_ospitalita)?body.tipo_ospitalita.filter((v:unknown)=>["agriturismo","camera","appartamento","glamping","B&B"].includes(String(v))).slice(0,5):["agriturismo"];
    const {data,error}=await sb.from("agriturismi").insert({
      nome,regione,comune,slug,provincia:s(body.provincia,100)||null,indirizzo:s(body.indirizzo,250)||null,telefono:s(body.telefono,40)||null,
      email:email||null,sito_web:sito||null,tipo_ospitalita:tipo,proprietario_id:user.id,attivo:false,verificato:false,servizi:[],gallery:[]
    }).select("id,slug").single();
    if(error)return NextResponse.json({errore:"Impossibile salvare la candidatura. Riprova."},{status:503});
    if(profilo.ruolo!=="admin"){
      const {error:roleError}=await sb.from("profiles").update({ruolo:"proprietario"}).eq("id",user.id).eq("ruolo","visitatore");
      if(roleError)return NextResponse.json({errore:"Candidatura salvata, ma profilo non aggiornato. Contatta l’assistenza."},{status:503});
    }
    return NextResponse.json({ok:true,id:data.id,slug:data.slug});
  }catch{return NextResponse.json({errore:"Servizio momentaneamente indisponibile."},{status:503});}
}
