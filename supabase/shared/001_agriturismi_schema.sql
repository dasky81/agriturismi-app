-- Shared Viaggi.app database: dedicated Agriturismi schema. No existing public tables or auth triggers modified.
create schema agriturismi;
create schema agri_private;
revoke all on schema agriturismi, agri_private from public, anon, authenticated;
grant usage on schema agriturismi to anon, authenticated;
grant usage on schema agri_private to authenticated;
create table agriturismi.profiles (
  id          uuid        primary key references auth.users(id) on delete cascade,
  nome        text,
  cognome     text,
  avatar_url  text,
  ruolo       text        not null default 'visitatore'
                          check (ruolo in ('visitatore', 'proprietario', 'admin')),
  created_at  timestamptz not null default now()
);

create table agriturismi.agriturismi (
  id               uuid        primary key default gen_random_uuid(),
  slug             text        unique not null,
  nome             text        not null,
  descrizione      text,
  descrizione_ai   text,
  regione          text,
  provincia        text,
  comune           text,
  indirizzo        text,
  lat              float,
  lng              float,
  telefono         text,
  email            text,
  sito_web         text,
  foto_principale  text,
  gallery          text[]      not null default '{}',
  servizi          text[]      not null default '{}',
  tipo_ospitalita  text[]      not null default '{}',
  proprietario_id  uuid        references agriturismi.profiles(id) on delete set null,
  verificato       boolean     not null default false,
  attivo           boolean     not null default true,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create table agriturismi.post (
  id              uuid        primary key default gen_random_uuid(),
  slug            text        unique not null,
  titolo          text        not null,
  contenuto       text,
  excerpt         text,
  cover_url       text,
  autore_id       uuid        references agriturismi.profiles(id) on delete set null,
  agriturismo_id  uuid        references agriturismi.agriturismi(id) on delete set null,
  tags            text[]      not null default '{}',
  pubblicato      boolean     not null default false,
  og_title        text,
  og_description  text,
  og_image        text,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table agriturismi.ricerche_log (
  id                  uuid        primary key default gen_random_uuid(),
  query_utente        text        not null,
  query_interpretata  jsonb,
  risultati_ids       uuid[]      not null default '{}',
  utente_id           uuid        references agriturismi.profiles(id) on delete set null,
  created_at          timestamptz not null default now()
);

create table agriturismi.rivendicazioni (
  id              uuid        primary key default gen_random_uuid(),
  agriturismo_id  uuid        not null references agriturismi.agriturismi(id) on delete cascade,
  utente_id       uuid        not null references agriturismi.profiles(id) on delete cascade,
  stato           text        not null default 'pending'
                              check (stato in ('pending', 'approvata', 'rifiutata')),
  messaggio       text,
  created_at      timestamptz not null default now()
);

create table agriturismi.fonti_dati (
  id              uuid        primary key default gen_random_uuid(),
  agriturismo_id  uuid        not null references agriturismi.agriturismi(id) on delete cascade,
  fonte           text        not null,
  url_fonte       text,
  data_raccolta   date        not null default current_date
);

CREATE TABLE IF NOT EXISTS agriturismi.contatti (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  email text NOT NULL,
  telefono text,
  messaggio text NOT NULL,
  tipo text CHECK (tipo IN ('info','rivendicazione','partnership','altro')) DEFAULT 'info',
  letto boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS agriturismi.preferiti (
  id             uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  utente_id      uuid        NOT NULL REFERENCES agriturismi.profiles(id) ON DELETE CASCADE,
  agriturismo_id uuid        NOT NULL REFERENCES agriturismi.agriturismi(id) ON DELETE CASCADE,
  created_at     timestamptz DEFAULT now(),
  UNIQUE(utente_id, agriturismo_id)
);

CREATE TABLE IF NOT EXISTS agriturismi.visite (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  pagina text NOT NULL,
  agriturismo_id uuid REFERENCES agriturismi.agriturismi(id) ON DELETE CASCADE,
  utente_id uuid REFERENCES agriturismi.profiles(id) ON DELETE SET NULL,
  sessione_id text,
  referrer text,
  user_agent text,
  paese text,
  citta text,
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS agriturismi.recensioni (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  agriturismo_id uuid NOT NULL REFERENCES agriturismi.agriturismi(id) ON DELETE CASCADE,
  utente_id uuid NOT NULL REFERENCES agriturismi.profiles(id) ON DELETE CASCADE,
  voto text NOT NULL CHECK (voto IN ('consiglio', 'non_consiglio')),
  titolo text NOT NULL,
  testo text NOT NULL CHECK (char_length(testo) >= 30),
  risposta_gestore text,
  risposta_at timestamptz,
  moderata boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  UNIQUE(agriturismo_id, utente_id)
);

CREATE TABLE IF NOT EXISTS agriturismi.iscritti_newsletter (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  nome text,
  lat float,
  lng float,
  citta text,
  attivo boolean DEFAULT true,
  fonte text DEFAULT 'widget_weekend',
  created_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS agriturismi.network_luoghi (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  nome text NOT NULL,
  slug text NOT NULL,
  tipo text NOT NULL CHECK (tipo IN (
    'agriturismo', 'cantina', 'ristorante',
    'noleggio', 'campeggio', 'glamping',
    'hotel', 'beb', 'attrazione'
  )),
  dominio_fonte text NOT NULL CHECK (dominio_fonte IN (
    'agriturismi.app', 'cantine.app', 'ristoranti.app',
    'noleggio.app', 'green.camp', 'soggiorni.app',
    'crociera.app', 'viaggi.app'
  )),
  url_scheda text NOT NULL,
  regione text,
  provincia text,
  comune text,
  indirizzo text,
  lat float,
  lng float,
  descrizione text,
  foto_principale text,
  servizi text[] DEFAULT '{}',
  attivo boolean DEFAULT true,
  verificato boolean DEFAULT false,
  record_originale_id uuid,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(dominio_fonte, slug)
);

CREATE TABLE IF NOT EXISTS agriturismi.itinerari (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  utente_id uuid REFERENCES agriturismi.profiles(id),
  destinazione text NOT NULL,
  giorni int NOT NULL,
  tipo_viaggiatore text,
  interessi text[],
  contenuto jsonb NOT NULL,
  strutture_network_usate int DEFAULT 0,
  condivisibile boolean DEFAULT true,
  share_token text UNIQUE DEFAULT encode(extensions.gen_random_bytes(6), 'hex'),
  created_at timestamptz DEFAULT now()
);

alter table agriturismi.agriturismi alter column attivo set default false;
alter table agriturismi.profiles add column telefono text, add column nome_struttura text, add column comune_struttura text;
alter table agriturismi.agriturismi add column tot_recensioni int default 0, add column tot_consigli int default 0;

-- Restrict table access independently of project defaults; all row-level policies are local.
alter table agriturismi.profiles enable row level security;
alter table agriturismi.agriturismi enable row level security;
alter table agriturismi.post enable row level security;
alter table agriturismi.ricerche_log enable row level security;
alter table agriturismi.rivendicazioni enable row level security;
alter table agriturismi.fonti_dati enable row level security;
alter table agriturismi.contatti enable row level security;
alter table agriturismi.preferiti enable row level security;
alter table agriturismi.visite enable row level security;
alter table agriturismi.recensioni enable row level security;
alter table agriturismi.iscritti_newsletter enable row level security;
alter table agriturismi.network_luoghi enable row level security;
alter table agriturismi.itinerari enable row level security;

revoke all on all tables in schema agriturismi from public, anon, authenticated;
grant select on agriturismi.agriturismi, agriturismi.post, agriturismi.fonti_dati, agriturismi.network_luoghi, agriturismi.recensioni, agriturismi.itinerari to anon;
grant insert on agriturismi.contatti, agriturismi.iscritti_newsletter to anon;
grant select,insert,update,delete on all tables in schema agriturismi to authenticated;

create function agri_private.is_admin() returns boolean language sql stable security definer set search_path = '' as $$
 select exists (select 1 from agriturismi.profiles where id=(select auth.uid()) and ruolo='admin')
$$;
revoke all on function agri_private.is_admin() from public,anon;
grant execute on function agri_private.is_admin() to authenticated;
create policy admin_all on agriturismi.profiles for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.agriturismi for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.post for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.ricerche_log for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.rivendicazioni for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.fonti_dati for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.contatti for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.preferiti for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.visite for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.recensioni for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.iscritti_newsletter for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.network_luoghi for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
create policy admin_all on agriturismi.itinerari for all to authenticated using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));

create policy profile_self_read on agriturismi.profiles for select to authenticated using (id=(select auth.uid()));
create policy profile_self_insert on agriturismi.profiles for insert to authenticated with check (id=(select auth.uid()) and ruolo='visitatore' and (select auth.jwt()->>'email') is not null);
create policy profile_self_update on agriturismi.profiles for update to authenticated using (id=(select auth.uid())) with check (id=(select auth.uid()));

create function agri_private.guard_profile() returns trigger language plpgsql set search_path='' as $$
begin
  if current_user in ('authenticated','anon') and not agri_private.is_admin() then
    if TG_OP='UPDATE' and (new.id is distinct from old.id or new.ruolo is distinct from old.ruolo) then
      raise exception 'Ruolo e titolarità gestiti dal team';
    end if;
  end if;
  return new;
end $$;
create trigger guard_profile before update on agriturismi.profiles for each row execute function agri_private.guard_profile();

create policy listing_public on agriturismi.agriturismi for select to anon,authenticated using (attivo and verificato);
create policy listing_owner_read on agriturismi.agriturismi for select to authenticated using (proprietario_id=(select auth.uid()));
create policy listing_owner_insert on agriturismi.agriturismi for insert to authenticated with check (
  proprietario_id=(select auth.uid()) and not attivo and not verificato and length(nome) between 1 and 150
  and length(comune) between 1 and 120 and slug ~ '^[a-z0-9-]{1,90}$');
create policy listing_owner_update on agriturismi.agriturismi for update to authenticated using (proprietario_id=(select auth.uid()) and not attivo and not verificato) with check (proprietario_id=(select auth.uid()) and not attivo and not verificato);
create function agri_private.guard_listing() returns trigger language plpgsql set search_path='' as $$
begin
 if current_user in ('authenticated','anon') and not agri_private.is_admin() then
  if TG_OP='UPDATE' and (new.attivo is distinct from old.attivo or new.verificato is distinct from old.verificato or new.proprietario_id is distinct from old.proprietario_id or new.id is distinct from old.id or new.tot_recensioni is distinct from old.tot_recensioni or new.tot_consigli is distinct from old.tot_consigli) then raise exception 'Verifica e pubblicazione gestite dal team'; end if;
  if TG_OP='INSERT' and (new.attivo or new.verificato or coalesce(new.tot_recensioni,0)<>0 or coalesce(new.tot_consigli,0)<>0) then raise exception 'Candidatura solo privata'; end if;
 end if;
 if TG_OP='UPDATE' then new.updated_at=now(); end if;
 return new;
end $$;
create trigger guard_listing before insert or update on agriturismi.agriturismi for each row execute function agri_private.guard_listing();

-- Role promotion is scoped to the current authenticated owner of a newly saved draft.
create function agri_private.promote_owner() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if new.proprietario_id is not null and new.proprietario_id=(select auth.uid()) and not new.attivo and not new.verificato then
   update agriturismi.profiles set ruolo='proprietario' where id=new.proprietario_id and ruolo='visitatore';
 end if;
 return new;
end $$;
revoke all on function agri_private.promote_owner() from public, anon, authenticated;
create trigger promote_owner after insert on agriturismi.agriturismi for each row execute function agri_private.promote_owner();

create policy post_public on agriturismi.post for select to anon,authenticated using (pubblicato);
create policy post_author_read on agriturismi.post for select to authenticated using (autore_id=(select auth.uid()));
create policy post_author_drafts on agriturismi.post for insert to authenticated with check (autore_id=(select auth.uid()) and not pubblicato);
create policy post_author_update on agriturismi.post for update to authenticated using (autore_id=(select auth.uid()) and not pubblicato) with check (autore_id=(select auth.uid()) and not pubblicato);
create policy post_author_delete on agriturismi.post for delete to authenticated using (autore_id=(select auth.uid()) and not pubblicato);
create policy claim_self_insert on agriturismi.rivendicazioni for insert to authenticated with check (utente_id=(select auth.uid()) and stato='pending' and exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.attivo and a.verificato));
create policy claim_self_read on agriturismi.rivendicazioni for select to authenticated using (utente_id=(select auth.uid()));
create policy source_public on agriturismi.fonti_dati for select to anon,authenticated using (exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.attivo and a.verificato));
create policy contact_public_insert on agriturismi.contatti for insert to anon,authenticated with check (length(nome) between 1 and 160 and length(email) between 3 and 254 and length(messaggio) between 1 and 5000 and not coalesce(letto,false));
create policy favorite_self on agriturismi.preferiti for all to authenticated using (utente_id=(select auth.uid())) with check (utente_id=(select auth.uid()) and exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.attivo and a.verificato));
create policy search_self on agriturismi.ricerche_log for select to authenticated using (utente_id=(select auth.uid()));
create policy visit_owner on agriturismi.visite for select to authenticated using (exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.proprietario_id=(select auth.uid())));
create policy review_public on agriturismi.recensioni for select to anon,authenticated using (moderata and exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.attivo and a.verificato));
create policy review_self_read on agriturismi.recensioni for select to authenticated using (utente_id=(select auth.uid()));
create policy review_self_insert on agriturismi.recensioni for insert to authenticated with check (utente_id=(select auth.uid()) and moderata=false and risposta_gestore is null and risposta_at is null and exists(select 1 from agriturismi.agriturismi a where a.id=agriturismo_id and a.attivo and a.verificato));
create policy newsletter_public_insert on agriturismi.iscritti_newsletter for insert to anon, authenticated with check (length(email) between 3 and 254 and lat is null and lng is null and attivo=true);
create policy network_public on agriturismi.network_luoghi for select to anon,authenticated using (attivo and verificato);
create policy itinerary_public on agriturismi.itinerari for select to anon,authenticated using (condivisibile);

-- Public geospatial lookup uses invoker privileges and only sees published locations.
create function agriturismi.network_luoghi_vicini(lat_utente float,lng_utente float,raggio_km float default 50,tipo_filtro text default null)
returns table(id uuid,nome text,tipo text,dominio_fonte text,url_scheda text,comune text,regione text,lat float,lng float,descrizione text,foto_principale text,servizi text[],verificato boolean,distanza_km float)
language sql stable security invoker set search_path='' as $$
 select d.id,d.nome,d.tipo,d.dominio_fonte,d.url_scheda,d.comune,d.regione,d.lat,d.lng,d.descrizione,d.foto_principale,d.servizi,d.verificato,d.dist
 from (select l.*,6371*acos(greatest(-1.0,least(1.0,cos(radians(lat_utente))*cos(radians(l.lat))*cos(radians(l.lng)-radians(lng_utente))+sin(radians(lat_utente))*sin(radians(l.lat))))) as dist
 from agriturismi.network_luoghi l where l.attivo and l.verificato and l.lat is not null and l.lng is not null and (tipo_filtro is null or l.tipo=tipo_filtro)) d
 where d.dist <= least(greatest(raggio_km,0),100) order by d.dist limit 100;
$$;
revoke all on function agriturismi.network_luoghi_vicini(float,float,float,text) from public;
grant execute on function agriturismi.network_luoghi_vicini(float,float,float,text) to anon,authenticated;
create view agriturismi.network_statistiche with (security_invoker=true) as select dominio_fonte,tipo,count(*) totale,count(*) filter(where verificato) verificati,count(*) filter(where attivo) attivi from agriturismi.network_luoghi group by dominio_fonte,tipo;
grant select on agriturismi.network_statistiche to authenticated;
create index agri_published on agriturismi.agriturismi(regione,nome) where attivo and verificato;
create index agri_proprietario on agriturismi.agriturismi(proprietario_id);
-- Original project owner account already exists in Viaggi Auth; role stays only in this schema.
insert into agriturismi.profiles(id,ruolo) select id,'admin' from auth.users where lower(email)='davide.sarrecchia@gmail.com' and email_confirmed_at is not null;
-- No storage bucket or legacy global triggers imported; no data from the unavailable backup imported.
