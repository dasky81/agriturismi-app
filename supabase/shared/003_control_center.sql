-- Agriturismi only: no modifications to Viaggi public schema or shared Auth.
create table agriturismi.host_milestones (
  user_id uuid not null references agriturismi.profiles(id) on delete cascade,
  step text not null check(step in ('link','accordo','bozza')),
  first_at timestamptz not null default now(), primary key(user_id,step)
);
alter table agriturismi.host_milestones enable row level security;
revoke all on agriturismi.host_milestones from public,anon,authenticated;
grant select on agriturismi.host_milestones to authenticated;
create policy milestone_admin on agriturismi.host_milestones for select to authenticated using ((select agri_private.is_admin()));
create table agriturismi.host_events (
  session_id uuid not null,
  event text not null check(event in ('visita','click','email','interno')),
  created_at timestamptz not null default now(),
  primary key(session_id,event)
);
alter table agriturismi.host_events enable row level security;
revoke all on agriturismi.host_events from public,anon,authenticated;
grant insert(session_id,event) on agriturismi.host_events to anon,authenticated;
grant select on agriturismi.host_events to authenticated;
create policy event_insert on agriturismi.host_events for insert to anon,authenticated with check (created_at >= now()-interval '1 minute' and created_at<=now()+interval '1 minute');
create policy event_admin on agriturismi.host_events for select to authenticated using ((select agri_private.is_admin()));
create index agri_events_period on agriturismi.host_events(created_at);
-- On incoming traffic remove expired pseudonymous analytics records.
create function agri_private.prune_host_events() returns trigger language plpgsql security definer set search_path='' as $$
begin
  delete from agriturismi.host_events where created_at < now()-interval '90 days';
  return new;
end $$;
revoke all on function agri_private.prune_host_events() from public,anon,authenticated;
create trigger prune_host_events before insert on agriturismi.host_events for each statement execute function agri_private.prune_host_events();

create function agri_private.host_step(p_step text) returns void language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid();
begin
  if uid is null or p_step not in ('link','accordo') or not exists(select 1 from auth.users where id=uid and email_confirmed_at is not null) then
    raise exception 'forbidden' using errcode='42501';
  end if;
  if not exists(select 1 from agriturismi.profiles where id=uid) then raise exception 'profilo non disponibile'; end if;
  insert into agriturismi.host_milestones(user_id,step) values(uid,p_step) on conflict do nothing;
  if p_step='link' then update agriturismi.profiles set ruolo='proprietario' where id=uid and ruolo='visitatore'; end if;
end $$;
revoke all on function agri_private.host_step(text) from public,anon;
grant execute on function agri_private.host_step(text) to authenticated;
create function agriturismi.record_host_step(p_step text) returns void language sql security invoker set search_path='' as $$select agri_private.host_step(p_step)$$;
revoke all on function agriturismi.record_host_step(text) from public,anon;
grant execute on function agriturismi.record_host_step(text) to authenticated;
create function agri_private.first_draft() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.proprietario_id=(select auth.uid()) and not new.attivo and not new.verificato then
    insert into agriturismi.host_milestones(user_id,step) values(new.proprietario_id,'bozza') on conflict do nothing;
  end if;
  return new;
end $$;
revoke all on function agri_private.first_draft() from public,anon,authenticated;
create trigger first_agri_draft after insert on agriturismi.agriturismi for each row execute function agri_private.first_draft();

create table agriturismi.admin_audit (
 id bigint generated always as identity primary key,
 actor_id uuid references agriturismi.profiles(id) on delete set null,
 action text not null, entity_type text not null, entity_id text,
 created_at timestamptz not null default now()
);
alter table agriturismi.admin_audit enable row level security;
revoke all on agriturismi.admin_audit from public,anon,authenticated;
grant select on agriturismi.admin_audit to authenticated;
create policy audit_admin on agriturismi.admin_audit for select to authenticated using ((select agri_private.is_admin()));
create function agri_private.audit_admin_change() returns trigger language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is not null and agri_private.is_admin() then
  insert into agriturismi.admin_audit(actor_id,action,entity_type,entity_id) values(auth.uid(),lower(TG_OP),TG_TABLE_NAME,case when TG_OP='DELETE' then old.id::text else new.id::text end);
 end if;
 if TG_OP='DELETE' then return old; end if;
 return new;
end $$;
revoke all on function agri_private.audit_admin_change() from public,anon,authenticated;
create trigger agri_listing_audit after insert or update or delete on agriturismi.agriturismi for each row execute function agri_private.audit_admin_change();
create trigger agri_profile_audit after update of ruolo on agriturismi.profiles for each row execute function agri_private.audit_admin_change();
create trigger agri_claim_audit after update on agriturismi.rivendicazioni for each row execute function agri_private.audit_admin_change();
create trigger agri_post_audit after insert or update or delete on agriturismi.post for each row execute function agri_private.audit_admin_change();

-- Only Agriturismi profiles, NEVER other network accounts. Auth email is joined exclusively for the admin.
create function agri_private.admin_users_list() returns jsonb language plpgsql stable security definer set search_path='' as $$
begin
 if auth.uid() is null or not agri_private.is_admin() then raise exception 'forbidden' using errcode='42501';end if;
 return coalesce((select jsonb_agg(to_jsonb(x) order by x.created_at desc) from (
 select p.id,p.nome,p.cognome,p.ruolo,p.created_at,u.email,u.email_confirmed_at,u.last_sign_in_at,
  (select count(*) from agriturismi.agriturismi a where a.proprietario_id=p.id) as strutture_count,
  (p.ruolo='admin' or coalesce(lower(u.email) ~ '^davide\.sarrecchia(\+[^@]*)?@gmail\.com$',false)) as interno
 from agriturismi.profiles p join auth.users u on u.id=p.id order by p.created_at desc limit 500
 ) x),'[]'::jsonb);
end $$;
revoke all on function agri_private.admin_users_list() from public,anon;
grant execute on function agri_private.admin_users_list() to authenticated;
create function agriturismi.admin_users_list() returns jsonb language sql stable security invoker set search_path='' as $$select agri_private.admin_users_list()$$;
revoke all on function agriturismi.admin_users_list() from public,anon;
grant execute on function agriturismi.admin_users_list() to authenticated;

create function agri_private.admin_overview(p_days integer default 30) returns jsonb language plpgsql security definer set search_path='' as $$
declare since_at timestamptz := now()-make_interval(days=>greatest(1,least(coalesce(p_days,30),90)));
begin
 if auth.uid() is null or not agri_private.is_admin() then raise exception 'forbidden' using errcode='42501';end if;
 delete from agriturismi.host_events where created_at < now()-interval '90 days';
 return (with real_users as (
 select p.* from agriturismi.profiles p join auth.users u on u.id=p.id
 where p.ruolo<>'admin' and not coalesce(lower(u.email) ~ '^davide\.sarrecchia(\+[^@]*)?@gmail\.com$',false)
 ), events as (
 select e.* from agriturismi.host_events e where e.created_at>=since_at and not exists(select 1 from agriturismi.host_events i where i.session_id=e.session_id and i.event='interno')
 ), milestones as (
 select m.* from agriturismi.host_milestones m join real_users p on p.id=m.user_id where m.first_at>=since_at
 ), areas as (
 select coalesce(regione,'Non indicata') as regione,count(*) as totale,
 count(*) filter(where attivo and verificato) as pubblicate,
 count(*) filter(where proprietario_id is not null and not (attivo and verificato)) as candidature
 from agriturismi.agriturismi group by regione
 )
 select jsonb_build_object(
 'sessioni',(select count(*) from events where event='visita'),
 'utenti',(select count(*) from real_users),
 'gestori',(select count(*) from real_users where ruolo='proprietario'),
 'nuovi_gestori',(select count(*) from milestones where step='link'),
 'gestori_senza_struttura',(select count(*) from real_users p where p.ruolo='proprietario' and not exists(select 1 from agriturismi.agriturismi a where a.proprietario_id=p.id)),
 'strutture',(select count(*) from agriturismi.agriturismi),
 'pubblicate',(select count(*) from agriturismi.agriturismi where attivo and verificato),
 'storiche_private',(select count(*) from agriturismi.agriturismi where proprietario_id is null and not (attivo and verificato)),
 'candidature',(select count(*) from agriturismi.agriturismi a join real_users p on a.proprietario_id=p.id where not (attivo and verificato)),
 'rivendicazioni',(select count(*) from agriturismi.rivendicazioni where stato='pending'),
 'contatti',(select count(*) from agriturismi.contatti where not coalesce(letto,false)),
 'articoli',(select count(*) from agriturismi.post where pubblicato),
 'funnel',jsonb_build_array(
 (select count(*) from events where event='click'),(select count(*) from events where event='email'),
 (select count(*) from milestones where step='link'),(select count(*) from milestones where step='accordo'),(select count(*) from milestones where step='bozza')),
 'regioni',coalesce((select jsonb_agg(to_jsonb(areas) order by totale desc,regione) from areas),'[]'::jsonb)
 ));
end $$;
revoke all on function agri_private.admin_overview(integer) from public,anon;
grant execute on function agri_private.admin_overview(integer) to authenticated;
create function agriturismi.admin_overview(p_days integer default 30) returns jsonb language sql security invoker set search_path='' as $$select agri_private.admin_overview(p_days)$$;
revoke all on function agriturismi.admin_overview(integer) from public,anon;
grant execute on function agriturismi.admin_overview(integer) to authenticated;
