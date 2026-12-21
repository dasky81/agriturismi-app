# Agriturismi.app — rilancio SHG su database condiviso
Il progetto originale Supabase è sospeso. Il limite di due progetti Free è già occupato; il download del dump non è disponibile. Nessun dato del vecchio database viene cancellato. 
Il nuovo schema `agriturismi` di Viaggi.app contiene le tabelle locali ricostruite dalle migrazioni originali; `agri_private` resta non esposto. Non eseguire le migrazioni legacy 001–012 sul database condiviso.
- Applicare `supabase/shared/001_agriturismi_schema.sql` solo se lo schema non esiste; esporre lo schema applicativo nella Data API mantenendo public e graphql_public. Non esporre agri_private.
- Le chiavi Vercel `NEXT_PUBLIC_AGRI_SUPABASE_URL` e `NEXT_PUBLIC_AGRI_SUPABASE_KEY` contengono esclusivamente l'URL pubblico e la chiave pubblicabile. Non utilizzare service_role. Cookie con nome dedicato.
- Supabase Auth condivide l'identità di rete; il profilo Agriturismi viene creato solo al callback o accesso al portale; la candidatura inserisce una struttura privata e promuove il profilo localmente. Il sito Auth predefinito resta Viaggi.app.
- Il catalogo storico del repository si può importare come bozza non verificata e inattiva; escludere il seed di fantasia. Non pubblicare prima della verifica del gestore.
- Consentire redirect di produzione e anteprima limitati al callback. Mittente email esistente Viaggi.app/SHG Travel. Testare la ricezione del link e il rientro, il ruolo e la bozza, poi rimuovere eventuali test interni.
- AI, tracking applicativo e newsletter in pausa in prelancio. Nessun nuovo progetto a pagamento; consumo entro le quote dei servizi esistenti.
- Backup storico: quando disponibile, importare con mapping esplicito degli utenti e deduplicazione delle schede, senza sovrascrivere i record correnti. Non ripristinare auth/storage/pubblici direttamente nel database condiviso.
