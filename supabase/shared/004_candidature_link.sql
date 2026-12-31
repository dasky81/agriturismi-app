-- Run only on the shared Viaggi database after 001 and 003.
-- No changes to public, auth, or other network applications.
begin;
create table agriturismi.candidature_link (
 id uuid primary key default gen_random_uuid(),
 proprietario_id uuid not null references agriturismi.profiles(id) on delete cascade,
 email text not null,
 links text[] not null check(cardinality(links) between 1 and 4),
 versione_accordo text not null,
 accordo_at timestamptz not null default now(),
 stato text not null default 'ricevuta' check(stato in ('ricevuta','bozza','da_correggere','approvata','pubblicata')),
 bozza jsonb,
 osservazioni text,
 approvata_at timestamptz,
 struttura_id uuid unique references agriturismi.agriturismi(id) on delete restrict,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now()
);
create index candidature_link_owner on agriturismi.candidature_link(proprietario_id,created_at desc);
alter table agriturismi.candidature_link enable row level security;
revoke all on agriturismi.candidature_link from public,anon,authenticated;
grant select on agriturismi.candidature_link to authenticated;
create policy link_owner_read on agriturismi.candidature_link for select to authenticated using(proprietario_id=(select auth.uid()));
create policy link_admin_read on agriturismi.candidature_link for select to authenticated using((select agri_private.is_admin()));

-- All mutations go through narrowly scoped authenticated functions. Never grant anonymous table writes.
create function agri_private.invia_candidatura_link(p_links text[],p_versione text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); mail text; normalized text[]; result uuid;
begin
 select lower(email) into mail from auth.users where id=uid and email_confirmed_at is not null;
 if uid is null or mail is null then raise exception 'forbidden' using errcode='42501';end if;
 if p_versione is distinct from '2026-12-31.1' or p_links is null or cardinality(p_links) not between 1 and 4
    or exists(select 1 from unnest(p_links) v where v is null or length(v) not between 10 and 500 or v !~* '^https?://[^/@[:space:]<>]+\.[^/@[:space:]<>]+(/|$)' or v ~ '[[:space:]<>]')
 then raise exception 'invalid links or agreement';end if;
 select array_agg(v order by v) into normalized from (select distinct v from unnest(p_links) v) d;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text,0));
 select id into result from agriturismi.candidature_link where proprietario_id=uid and links=normalized limit 1;
 if result is not null then return result;end if;
 if (select count(*) from agriturismi.candidature_link where proprietario_id=uid and created_at>now()-interval '1 day')>=10 then raise exception 'daily limit';end if;
 insert into agriturismi.profiles(id) values(uid) on conflict do nothing;
 update agriturismi.profiles set ruolo='proprietario' where id=uid and ruolo='visitatore';
 insert into agriturismi.host_milestones(user_id,step) values(uid,'link'),(uid,'accordo') on conflict do nothing;
 insert into agriturismi.candidature_link(proprietario_id,email,links,versione_accordo)
 values(uid,mail,normalized,p_versione) returning id into result;
 return result;
end $$;
create function agriturismi.invia_candidatura_link(p_links text[],p_versione text) returns uuid language sql security invoker set search_path='' as $$select agri_private.invia_candidatura_link(p_links,p_versione)$$;

-- Save a complete draft for the owner. Its source links remain private and are never fetched automatically.
create function agri_private.prepara_candidatura_link(p_id uuid,p_bozza jsonb) returns void language plpgsql security definer set search_path='' as $$
declare req agriturismi.candidature_link%rowtype; nome text; comune text; regione text; descr text; sito text; indirizzo text; telefono text; email_pubblica text;
begin
 if auth.uid() is null or not agri_private.is_admin() then raise exception 'forbidden' using errcode='42501';end if;
 select * into req from agriturismi.candidature_link where id=p_id for update;
 if not found or req.stato not in ('ricevuta','da_correggere') then raise exception 'invalid state';end if;
 nome:=btrim(coalesce(p_bozza->>'nome','')); comune:=btrim(coalesce(p_bozza->>'comune','')); regione:=btrim(coalesce(p_bozza->>'regione',''));
 descr:=btrim(coalesce(p_bozza->>'descrizione','')); sito:=btrim(coalesce(p_bozza->>'sito_web',''));
 indirizzo:=btrim(coalesce(p_bozza->>'indirizzo','')); telefono:=btrim(coalesce(p_bozza->>'telefono','')); email_pubblica:=btrim(coalesce(p_bozza->>'email_pubblica',''));
 if length(nome) not between 1 and 150 or length(comune) not between 1 and 120 or length(descr) not between 20 and 6000 or
 regione not in ('Abruzzo','Basilicata','Calabria','Campania','Emilia-Romagna','Friuli-Venezia Giulia','Lazio','Liguria','Lombardia','Marche','Molise','Piemonte','Puglia','Sardegna','Sicilia','Toscana','Trentino-Alto Adige','Umbria','Valle d''Aosta','Veneto')
 or length(sito)>500 or (sito<>'' and (sito !~* '^https?://[^/@[:space:]<>]+\.[^/@[:space:]<>]+(/|$)' or sito ~ '[[:space:]<>]'))
 or length(indirizzo)>250 or length(telefono)>40 or length(email_pubblica)>254 or (email_pubblica<>'' and email_pubblica !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$')
 then raise exception 'invalid draft';end if;
 update agriturismi.candidature_link set bozza=jsonb_build_object('nome',nome,'comune',comune,'regione',regione,'descrizione',descr,'sito_web',sito,'indirizzo',indirizzo,'telefono',telefono,'email_pubblica',email_pubblica),
 stato='bozza',osservazioni=null,approvata_at=null,updated_at=now() where id=p_id;
 insert into agriturismi.host_milestones(user_id,step) values(req.proprietario_id,'bozza') on conflict do nothing;
end $$;
create function agriturismi.prepara_candidatura_link(p_id uuid,p_bozza jsonb) returns void language sql security invoker set search_path='' as $$select agri_private.prepara_candidatura_link(p_id,p_bozza)$$;

create function agri_private.esito_candidatura_link(p_id uuid,p_approva boolean,p_note text) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid:=auth.uid(); req agriturismi.candidature_link%rowtype;
begin
 if uid is null then raise exception 'forbidden' using errcode='42501';end if;
 select * into req from agriturismi.candidature_link where id=p_id and proprietario_id=uid for update;
 if not found or req.stato<>'bozza' or req.bozza is null or p_approva is null then raise exception 'invalid state';end if;
 if p_approva then update agriturismi.candidature_link set stato='approvata',approvata_at=now(),osservazioni=null,updated_at=now() where id=p_id;
 else
  if length(btrim(coalesce(p_note,''))) not between 1 and 1500 then raise exception 'notes required';end if;
  update agriturismi.candidature_link set stato='da_correggere',osservazioni=btrim(p_note),updated_at=now() where id=p_id;
 end if;
end $$;
create function agriturismi.esito_candidatura_link(p_id uuid,p_approva boolean,p_note text) returns void language sql security invoker set search_path='' as $$select agri_private.esito_candidatura_link(p_id,p_approva,p_note)$$;

-- Publication inserts exactly the approved draft, once, only following explicit admin verification.
create function agri_private.pubblica_candidatura_link(p_id uuid,p_verifica boolean) returns uuid language plpgsql security definer set search_path='' as $$
declare req agriturismi.candidature_link%rowtype; listing uuid; slug text; b jsonb;
begin
 if auth.uid() is null or not agri_private.is_admin() or p_verifica is distinct from true then raise exception 'forbidden' using errcode='42501';end if;
 select * into req from agriturismi.candidature_link where id=p_id for update;
 if not found then raise exception 'not found';end if;
 if req.stato='pubblicata' then return req.struttura_id;end if;
 if req.stato<>'approvata' or req.approvata_at is null or req.bozza is null then raise exception 'approval required';end if;
 b:=req.bozza;
 -- Do not overwrite or duplicate an existing physical structure with the same name and municipality.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(lower(btrim(b->>'nome'))||'|'||lower(btrim(b->>'comune')),1));
 if exists(select 1 from agriturismi.agriturismi a where lower(btrim(a.nome))=lower(btrim(b->>'nome')) and lower(btrim(a.comune))=lower(btrim(b->>'comune'))) then raise exception 'existing listing: review manually';end if;
 slug:=trim(both '-' from left(regexp_replace(lower(b->>'nome'), '[^a-z0-9]+','-','g'),50));
 if slug='' then slug:='agriturismo';end if;
 slug:=slug||'-'||replace(req.id::text,'-','');
 insert into agriturismi.agriturismi(nome,comune,regione,descrizione,sito_web,indirizzo,telefono,email,slug,proprietario_id,attivo,verificato,tipo_ospitalita)
 values(b->>'nome',b->>'comune',b->>'regione',b->>'descrizione',nullif(b->>'sito_web',''),nullif(b->>'indirizzo',''),nullif(b->>'telefono',''),nullif(b->>'email_pubblica',''),slug,req.proprietario_id,true,true,array['agriturismo'])
 returning id into listing;
 update agriturismi.candidature_link set stato='pubblicata',struttura_id=listing,updated_at=now() where id=p_id;
 return listing;
end $$;
create function agriturismi.pubblica_candidatura_link(p_id uuid,p_verifica boolean) returns uuid language sql security invoker set search_path='' as $$select agri_private.pubblica_candidatura_link(p_id,p_verifica)$$;
revoke all on function agri_private.invia_candidatura_link(text[],text),agriturismi.invia_candidatura_link(text[],text),agri_private.prepara_candidatura_link(uuid,jsonb),agriturismi.prepara_candidatura_link(uuid,jsonb),agri_private.esito_candidatura_link(uuid,boolean,text),agriturismi.esito_candidatura_link(uuid,boolean,text),agri_private.pubblica_candidatura_link(uuid,boolean),agriturismi.pubblica_candidatura_link(uuid,boolean) from public,anon,authenticated;
grant execute on function agri_private.invia_candidatura_link(text[],text),agriturismi.invia_candidatura_link(text[],text),agri_private.prepara_candidatura_link(uuid,jsonb),agriturismi.prepara_candidatura_link(uuid,jsonb),agri_private.esito_candidatura_link(uuid,boolean,text),agriturismi.esito_candidatura_link(uuid,boolean,text),agri_private.pubblica_candidatura_link(uuid,boolean),agriturismi.pubblica_candidatura_link(uuid,boolean) to authenticated;
create trigger agri_link_audit after insert or update on agriturismi.candidature_link for each row execute function agri_private.audit_admin_change();
commit;
