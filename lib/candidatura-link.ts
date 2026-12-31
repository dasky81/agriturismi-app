export const VERSIONE_ACCORDO = "2026-12-31.1";
export const COOKIE_CANDIDATURA = "agri_candidatura_link";
export const REGIONI = ["Abruzzo","Basilicata","Calabria","Campania","Emilia-Romagna","Friuli-Venezia Giulia","Lazio","Liguria","Lombardia","Marche","Molise","Piemonte","Puglia","Sardegna","Sicilia","Toscana","Trentino-Alto Adige","Umbria","Valle d'Aosta","Veneto"];

export type CandidaturaInput = { email: string; links: string[]; accetto: true };
export function normalizzaLink(value: unknown): string {
  if(typeof value !== "string" || value.trim().length > 500) throw new Error("Ogni link può contenere al massimo 500 caratteri.");
  const text = value.trim();
  if(!text) return "";
  let url: URL;
  try { url = new URL(text); } catch { throw new Error("Inserisci indirizzi completi, ad esempio https://www.agriturismo.it."); }
  if(!["https:","http:"].includes(url.protocol) || url.username || url.password || !url.hostname.includes(".") || /[\s<>]/.test(text) || /^(localhost|127\.|0\.|10\.|192\.168\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.)/i.test(url.hostname))
    throw new Error("Inserisci solo link pubblici HTTP o HTTPS, senza credenziali.");
  if(url.href.length > 500) throw new Error("Il link è troppo lungo: usa l'indirizzo della pagina senza parametri superflui.");
  return url.href;
}
export function validaCandidatura(value: unknown): CandidaturaInput {
  if(!value || typeof value !== "object") throw new Error("Compila il modulo.");
  const body = value as Record<string, unknown>;
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  if(email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Inserisci un indirizzo email valido.");
  if(body.accetto !== true) throw new Error("Conferma la titolarità e accetta i Termini.");
  if(!Array.isArray(body.links) || body.links.length > 4) throw new Error("Inserisci da uno a quattro link.");
  const links = [...new Set(body.links.map(normalizzaLink).filter(Boolean))].sort();
  if(!links.length) throw new Error("Inserisci almeno un link del tuo agriturismo.");
  return {email,links,accetto:true};
}
