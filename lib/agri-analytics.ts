"use client";
export const consentKey="agri_analytics";
export const testKey="agri_internal_test";
export function isInternalEmail(email:string){return /^davide\.sarrecchia(?:\+[^@]*)?@gmail\.com$/i.test(email.trim());}
export function eventAgri(event:"visita"|"click"|"email",internal=false){
 try{
  if(process.env.NEXT_PUBLIC_VERCEL_ENV&&process.env.NEXT_PUBLIC_VERCEL_ENV!=="production")return;
  if(!document.cookie.split("; ").includes(consentKey+"=1"))return;
  const session=sessionStorage.getItem("agri_stat_session")||crypto.randomUUID();
  sessionStorage.setItem("agri_stat_session",session);
  const isInternal=internal||sessionStorage.getItem(testKey)==="1";
  if(isInternal)sessionStorage.setItem(testKey,"1");
  const payload=JSON.stringify({session,event:isInternal?"interno":event});
  void fetch("/api/statistiche",{method:"POST",headers:{"Content-Type":"application/json"},body:payload,keepalive:true}).catch(()=>{});
 }catch{/* statistica opzionale: mai bloccare la navigazione */}
}
