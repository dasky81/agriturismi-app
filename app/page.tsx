import Link from "next/link";
import Image from "next/image";
import { createClient } from "@supabase/supabase-js";
import { Search, MapPin, Waves, Utensils, Wine, Baby, Mountain, PawPrint, Leaf } from "lucide-react";
import AgriCard from "@/components/AgriCard";
import type { Agriturismo } from "@/types";

const regioni = ["Abruzzo","Basilicata","Calabria","Campania","Emilia-Romagna","Friuli-Venezia Giulia","Lazio","Liguria","Lombardia","Marche","Molise","Piemonte","Puglia","Sardegna","Sicilia","Toscana","Trentino-Alto Adige","Umbria","Valle d'Aosta","Veneto"];
const esperienze = [
  {nome:"Tutte", value:"", icon:Leaf},
  {nome:"Piscina", value:"piscina", icon:Waves},
  {nome:"Cucina tipica", value:"ristorante", icon:Utensils},
  {nome:"Degustazioni", value:"degustazione vini", icon:Wine},
  {nome:"Famiglie", value:"area giochi bambini", icon:Baby},
  {nome:"Natura e trekking", value:"trekking", icon:Mountain},
  {nome:"Animali ammessi", value:"animali ammessi", icon:PawPrint},
];
const destinazioni = [
  {nome:"Toscana", descrizione:"Colline, borghi e poderi", image:"photo-1500382017468-9049fed747ef"},
  {nome:"Umbria", descrizione:"Il cuore verde d’Italia", image:"photo-1504279577054-acfeccf8fc52"},
  {nome:"Puglia", descrizione:"Masserie e campagne mediterranee", image:"photo-1543362906-acfc16c67564"},
  {nome:"Trentino-Alto Adige", descrizione:"Montagna, sentieri e natura", image:"photo-1464822759023-fed622ff2c3b"},
];
function str(v:string|string[]|undefined) { return typeof v==="string"?v.trim():""; }
function url(q:string, regione:string, servizio:string) {
  const p = new URLSearchParams();
  if(q)p.set("q",q); if(regione)p.set("regione",regione); if(servizio)p.set("servizio",servizio);
  return "/"+(p.size?"?"+p.toString():"")+"#risultati";
}
export default async function Home({searchParams}:{searchParams:Promise<{q?:string;regione?:string;servizio?:string}>}) {
  const params=await searchParams;
  const q=str(params.q).slice(0,100);
  const regione=regioni.includes(str(params.regione))?str(params.regione):"";
  const servizio=esperienze.some(e=>e.value===str(params.servizio))?str(params.servizio):"";
  let strutture:Agriturismo[]=[];
  let errore=false;
  try {
    const sb=createClient(process.env.NEXT_PUBLIC_AGRI_SUPABASE_URL!,process.env.NEXT_PUBLIC_AGRI_SUPABASE_KEY!,{
      db:{schema:"agriturismi"}, auth:{persistSession:false,autoRefreshToken:false},
      global:{fetch:(input,init)=>fetch(input,{...init,signal:AbortSignal.timeout(6000)})}
    });
    let query=sb.from("agriturismi").select("id,slug,nome,regione,provincia,comune,foto_principale,servizi,tipo_ospitalita,verificato,attivo").eq("attivo",true).eq("verificato",true);
    if(regione)query=query.eq("regione",regione);
    if(servizio)query=query.contains("servizi",[servizio]);
    const term=q.replace(/[^\p{L}\p{N}\s'-]/gu,"").trim();
    if(term)query=query.or(["nome","comune","regione","provincia"].map(c=>c+".ilike.%"+term+"%").join(","));
    const {data,error}=await query.order("nome").limit(24);
    if(error)errore=true; else strutture=(data??[]) as Agriturismo[];
  } catch { errore=true; }
  const filtri=Boolean(q||regione||servizio);
  return (
    <main className="bg-[#fbfaf6] text-[#263a2d] flex-1">
      <section className="max-w-[1460px] mx-auto px-4 sm:px-8 pt-5 sm:pt-8">
        <div className="relative min-h-[440px] md:min-h-[490px] overflow-hidden rounded-[26px] bg-[#2b4935] isolate">
          <Image src="https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1800&q=85" fill priority sizes="100vw" className="object-cover object-center -z-20" alt="Campagna di colline e campi al tramonto"/>
          <div className="absolute inset-0 bg-gradient-to-r from-[#152b1d]/95 via-[#213e28]/65 to-[#1d3924]/10 -z-10"/>
          <div className="relative flex min-h-[440px] md:min-h-[490px] flex-col justify-center items-start px-7 sm:px-14 lg:px-20 py-14 text-white">
            <p className="text-sm font-bold tracking-[0.18em] uppercase text-[#e1ebce] mb-5">Viaggia nell'Italia rurale</p>
            <h1 className="font-serif font-normal text-[3rem] leading-[1.05] sm:text-6xl lg:text-7xl max-w-3xl tracking-tight">La campagna,<br/>come piace a te.</h1>
            <p className="text-lg sm:text-xl leading-relaxed text-white/90 max-w-lg mt-5">Agriturismi, cucina del territorio e soggiorni nella natura. Scopri l’Italia, a contatto con chi la vive.</p>
            <form action="/#risultati" className="mt-8 bg-white/95 text-[#263a2d] shadow-xl p-3 rounded-2xl flex flex-col md:flex-row gap-2 w-full max-w-[820px]">
              <label className="flex-1 px-2 py-1 min-w-0"><span className="block text-xs font-semibold text-[#566654]">Destinazione</span><input name="q" defaultValue={q} placeholder="Comune o nome agriturismo" className="bg-transparent outline-none w-full py-2 text-base" /></label>
              <label className="md:border-l border-t md:border-t-0 border-[#dce3db] flex-1 px-2 py-1"><span className="block text-xs font-semibold text-[#566654]">Regione</span><select name="regione" defaultValue={regione} className="outline-none w-full bg-transparent py-2 text-base"><option value="">Tutta Italia</option>{regioni.map(r=><option key={r}>{r}</option>)}</select></label>
              {servizio&&<input type="hidden" name="servizio" value={servizio}/>}
              <button type="submit" className="bg-[#365d43] hover:bg-[#244b33] text-white rounded-xl flex items-center justify-center gap-2 px-7 py-4 font-semibold"><Search size={19}/> Cerca</button>
            </form>
            <Link href="/registrati?ruolo=proprietario" className="mt-5 text-white font-semibold underline underline-offset-4">Gestisci un agriturismo? Mandaci i link, la scheda è gratis</Link>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-8 pt-10">
        <nav aria-label="Filtra per esperienza" className="flex gap-2 overflow-auto pb-3">
          {esperienze.map(({nome,value,icon:Icon})=><Link key={nome} href={url(q,regione,value)} aria-current={servizio===value?"true":undefined} className={"inline-flex gap-2.5 items-center shrink-0 rounded-full px-5 py-3.5 border text-sm font-medium "+(servizio===value?"bg-[#365d43] text-white border-[#365d43]":"bg-white border-[#e4e6de] hover:border-[#365d43]")}><Icon size={19}/>{nome}</Link>)}
        </nav>

        <div id="risultati" className="scroll-mt-24 pt-9 pb-12">
          <div className="flex flex-wrap gap-3 justify-between items-end mb-6">
            <div><h2 className="font-serif text-3xl sm:text-4xl">{filtri?"Risultati della ricerca":"Scopri gli agriturismi"}</h2><p className="mt-2 text-[#657261]">{errore?"Catalogo in aggiornamento":filtri?(regione||q||"Tutta Italia"):"Schede pubblicate dopo verifica"}</p></div>
            {filtri&&<Link href="/#risultati" className="text-sm underline underline-offset-4">Azzera filtri</Link>}
          </div>
          {errore||!strutture.length?<div className="rounded-2xl border border-[#dfe5da] bg-white p-8 sm:p-12 text-center">
            <Leaf size={32} className="mx-auto text-[#567c5b] mb-4"/>
            <h3 className="font-semibold text-xl">{errore?"Stiamo preparando il catalogo":filtri?"Nessuna struttura verificata per questa ricerca":"Il portale è in preparazione"}</h3>
            <p className="max-w-xl mx-auto mt-3 mb-6 text-[#657261]">{errore?"La consultazione delle strutture è temporaneamente indisponibile.":filtri?"Prova un’altra destinazione o rimuovi i filtri.":"Stiamo costruendo una rete di agriturismi in tutta Italia. I gestori possono candidare la propria struttura."}</p>
            <Link className="inline-flex px-6 py-3.5 bg-[#365d43] text-white rounded-xl font-semibold" href="/registrati?ruolo=proprietario">Mandaci i link della tua struttura</Link>
          </div>:<>
            <p className="text-sm text-[#657261] mb-5">{strutture.length===24?"Prime 24 strutture":strutture.length+" strutture trovate"}</p>
            <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">{strutture.map(a=><AgriCard key={a.id} agriturismo={a}/>)}</div>
          </>}
        </div>

        <section className="pb-14">
          <h2 className="font-serif text-3xl sm:text-4xl">L’Italia da riscoprire</h2>
          <p className="mt-2 mb-6 text-[#657261]">Lasciati ispirare dai territori. Le immagini rappresentano il paesaggio e non singole strutture.</p>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {destinazioni.map(d=><Link key={d.nome} href={url("",d.nome,"")} className="group relative aspect-[3/4] sm:aspect-[4/5] overflow-hidden rounded-2xl isolate bg-[#3b5436] text-white">
              <Image src={"https://images.unsplash.com/"+d.image+"?w=600&q=80"} alt="" fill sizes="(max-width: 700px) 50vw, 25vw" className="object-cover -z-20 group-hover:scale-105 duration-300 transition-transform"/>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent -z-10"/>
              <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6"><MapPin size={18} className="mb-2"/><h3 className="font-serif text-xl sm:text-2xl">{d.nome}</h3><p className="text-sm text-white/85 mt-1">{d.descrizione}</p></div>
            </Link>)}
          </div>
        </section>

        <section className="bg-[#263f2e] text-white p-8 sm:p-12 rounded-3xl mb-16 flex flex-col lg:flex-row gap-8 items-start lg:items-center justify-between">
          <div className="max-w-2xl"><h2 className="text-3xl sm:text-4xl font-serif">Il tuo agriturismo merita di essere scoperto.</h2><p className="text-lg mt-4 text-white/80">Mandaci i link del sito, dei portali o dei social. La tua scheda la prepariamo noi, gratuitamente. Nessuna commissione sulle richieste dirette.</p></div>
          <Link href="/registrati?ruolo=proprietario" className="shrink-0 rounded-xl bg-[#e6ebd9] text-[#263f2e] px-7 py-4 font-bold">Invia i link gratis</Link>
        </section>
      </section>
    </main>
  );
}
