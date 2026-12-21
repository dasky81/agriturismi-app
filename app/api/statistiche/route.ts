import {NextRequest,NextResponse} from "next/server";
import {creaClientServer} from "@/lib/supabase-server";
const uuid=/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
export async function POST(req:NextRequest){
 try{
  if(process.env.VERCEL_ENV!=="production"||req.cookies.get("agri_analytics")?.value!=="1")return NextResponse.json({ok:true});
  if(!["https://www.agriturismi.app","https://agriturismi.app"].includes(req.headers.get("origin")||"")||Number(req.headers.get("content-length")||0)>1000)return NextResponse.json({ok:false},{status:403});
  if(/bot|crawl|spider|slurp|headless|lighthouse|python|curl|wget|postman|facebookexternalhit/i.test(req.headers.get("user-agent")||""))return NextResponse.json({ok:true});
  const body=await req.json();
  if(!uuid.test(String(body.session))||!["visita","click","email","interno"].includes(body.event))return NextResponse.json({ok:false},{status:400});
  const sb=await creaClientServer();
  let event=body.event;
  if(req.cookies.getAll().some(c=>c.name.startsWith("sb-agriturismi-auth-token"))){
   const {data:{user}}=await sb.auth.getUser();
   if(user){
    const {data:p}=await sb.from("profiles").select("ruolo").eq("id",user.id).maybeSingle();
    if(p?.ruolo==="admin"||/^davide\.sarrecchia(?:\+[^@]*)?@gmail\.com$/i.test(user.email||""))event="interno";
   }
  }
  const {error}=await sb.from("host_events").insert({session_id:body.session,event});
  if(error&&error.code!=="23505")return NextResponse.json({ok:false},{status:503});
  return NextResponse.json({ok:true});
 }catch{return NextResponse.json({ok:false},{status:400});}
}
