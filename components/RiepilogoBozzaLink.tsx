import type { Bozza } from "@/lib/candidatura-tipi";
export default function RiepilogoBozzaLink({bozza:b}:{bozza:Bozza}){
 return <div className="rounded-xl border border-[#dce4d9] bg-[#FAFAF7] p-4 sm:p-5 space-y-3">
  <h3 className="text-xl font-semibold text-[#263a2d]">{b.nome}</h3>
  <p className="text-sm text-gray-600">{[b.indirizzo,b.comune,b.regione].filter(Boolean).join(" · ")}</p>
  <p className="whitespace-pre-wrap break-words text-gray-700">{b.descrizione}</p>
  {b.sito_web&&<p className="text-sm break-all">Sito web: {b.sito_web}</p>}
  {b.telefono&&<p className="text-sm">Telefono: {b.telefono}</p>}
  {b.email_pubblica&&<p className="text-sm break-all">Email pubblica: {b.email_pubblica}</p>}
 </div>;
}