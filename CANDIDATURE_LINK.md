# Agriturismi.app — Mandaci i link
## Distribuzione
1. Verificare che il progetto di produzione sia quello già collegato ad agriturismi.app, che la migrazione shared/003_control_center.sql sia applicata e che le quote esistenti di database e SMTP siano sufficienti.
2. Applicare supabase/shared/004_candidature_link.sql al database condiviso Viaggi.app **solo dopo approvazione**. Non applicare le migrazioni legacy, non modificare schema public o Auth, non esporre agri_private.
3. Verificare le regole RLS e le RPC con utenti di test in ambiente separato. Eseguire build Next e test di regressione prima del merge. 
4. Verificare il redirect già configurato /auth/callback?next=/aggiungi-struttura e il magic link reale su telefono/desktop. Il modulo conserva temporaneamente i dati in un cookie tecnico HttpOnly, SameSite=Lax, Secure in produzione, per un'ora. Il link email va aperto nello stesso browser: se il cookie manca o il link è scaduto, il modulo non risulta inviato e va ripetuto. Non si aggiungono servizi a pagamento.
## Processo
- Una candidatura è ricevuta esclusivamente dopo la verifica email e il salvataggio nel DB. Il cookie non è un database. Il contatto di iscrizione non diventa pubblico automaticamente.
- Il Super Admin vede le nuove richieste sotto Candidature via link, esamina manualmente le fonti pubbliche, compila la bozza (nome, descrizione originale, comune, regione, contatti pubblici autorizzati), e può avvisare il gestore tramite un collegamento mailto. Non sono inclusi scraping, importazione automatica di foto o invio automatico di ulteriori email. Le foto autorizzate possono essere aggiunte attraverso le consuete funzioni del portale.
- Il gestore accede alle mie candidature, può approvare o chiedere correzioni. L'amministratore può ripreparare una bozza soltanto dopo richiesta di correzione. La pubblicazione è una transazione separata e richiede conferma esplicita di titolarità e assenza di duplicati. Nessun aggiornamento/overwrite di una scheda esistente: se esiste, seguire il flusso di rivendicazione. 
- Le fonti inviate, l'email, le decisioni e la bozza restano private; solo la scheda approvata con i dati esplicitamente pubblici viene pubblicata.
## Collaudo
- Node 24: \`node --test tests/candidatura-link.test.mjs\`.
- Verificare in preview: utente nuovo, utente già registrato, gestore già autenticato, email errata, link scaduto, browser diverso, 1–4 URL, duplicati, rifiuto termini, errori del DB, retry senza doppione, rientro e lista privata. 
- RLS: anon non può leggere o scrivere, due gestori non vedono candidature reciproche, proprietario non può creare bozza/pubblicarla, admin non può approvare come un diverso gestore, pubblicazione senza approvazione deve fallire, doppio click non duplica. Effettuare prova completa senza schede reali; rimuovere i dati di test in modo controllato.
- Le email di notifica della bozza non sono automatiche per rispettare l'infrastruttura gratuita attuale. La verifica di titolarità è manuale e distinta dal controllo della casella email.
