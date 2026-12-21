# Agriturismi.app — rilancio nazionale SHG
La home include filtri gratuiti per regione, località/nome e servizi. Si mostrano soltanto schede attive e verificate. Se il backend non risponde, la home resta consultabile e dichiara che il catalogo è in aggiornamento.

## Prima della produzione
1. Identificare e verificare il **database originario** configurato nel progetto Vercel agriturismi-app. Non creare un nuovo progetto né eseguire le migrazioni su database di altri portali. Verificare tabelle e policy live contro le migrazioni.
2. Configurare il mittente email e consentire su Supabase Auth il redirect di produzione `https://www.agriturismi.app/auth/callback?next=/aggiungi-struttura`. Verificare la consegna del magic link con un indirizzo autorizzato. Il flusso PKCE richiede lo stesso browser; un template token hash con callback è supportato se configurato.
3. Applicare solo dopo revisione e test su database di prova `012_prelancio_sicurezza.sql`; verificare che un host non possa attribuirsi ruoli elevati, pubblicarsi/auto-verificarsi, leggere le bozze altrui o approvare rivendicazioni. Verificare che un admin effettivo possa effettuare l'approvazione.
4. Controllare i dati societari e le informative; la candidatura è gratuita e rimane privata. Verificare i servizi effettivi e l'indirizzo di supporto.
5. Test end-to-end: email → callback → form → bozza inattiva/non verificata → dashboard → approvazione admin separata. Non pubblicare strutture di prova.
6. Verifica dominio e preview Vercel prima di promuovere la versione.
7. Le funzioni AI a pagamento sono in pausa (ENABLE_PAID_AI assente o diverso da true). Le rotte di generazione editoriale non devono utilizzare un segreto hardcoded. Tracking applicativo disattivato finché non sarà implementato e verificato il consenso.

Nessun database aggiuntivo, nessuna campagna pubblicitaria e nessun dato fittizio introdotti nel rilancio.
