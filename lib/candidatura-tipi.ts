export type Bozza={nome:string;comune:string;regione:string;descrizione:string;sito_web:string;indirizzo:string;telefono:string;email_pubblica:string};
export type CandidaturaLink={id:string;proprietario_id:string;email:string;links:string[];stato:"ricevuta"|"bozza"|"da_correggere"|"approvata"|"pubblicata";bozza:Bozza|null;osservazioni:string|null;approvata_at:string|null;created_at:string;struttura_id:string|null};
export const STATO={ricevuta:"Ricevuta · da preparare",bozza:"Bozza pronta · in attesa di approvazione",da_correggere:"Correzioni richieste",approvata:"Approvata dal gestore · verifica finale",pubblicata:"Pubblicata"};
export const VUOTA:Bozza={nome:"",comune:"",regione:"",descrizione:"",sito_web:"",indirizzo:"",telefono:"",email_pubblica:""};
