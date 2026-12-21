-- Apply only to the original Agriturismi.app database after inspecting deployed policies.
-- No data is deleted; draft applications stay private.
begin;

create schema if not exists agri_private;
revoke all on schema agri_private from public, anon;
grant usage on schema agri_private to authenticated;

create or replace function agri_private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists(select 1 from public.profiles where id=(select auth.uid()) and ruolo='admin') $$;
revoke all on function agri_private.is_admin() from public, anon;
grant execute on function agri_private.is_admin() to authenticated;

drop policy if exists "profiles: lettura pubblica" on public.profiles;
drop policy if exists "profiles: selezione privata" on public.profiles;
create policy "profiles: selezione privata" on public.profiles for select to authenticated
using ((select auth.uid())=id or (select agri_private.is_admin()));

-- All roles remain server-managed. Direct client inserts cannot create any privileged role.
create or replace function agri_private.guard_profile()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if current_user in ('authenticated','anon') and not agri_private.is_admin() then
    if TG_OP='INSERT' and new.ruolo <> 'visitatore' then
      raise exception 'Ruolo gestito dal server';
    elsif TG_OP='UPDATE' and (new.ruolo is distinct from old.ruolo or new.id is distinct from old.id) then
      raise exception 'Ruolo e identificativo gestiti dal server';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists agri_guard_profile on public.profiles;
create trigger agri_guard_profile before insert or update on public.profiles
for each row execute function agri_private.guard_profile();

drop policy if exists "agriturismi: lettura attivi" on public.agriturismi;
create policy "agriturismi: lettura attivi" on public.agriturismi for select to anon,authenticated
using (attivo and verificato);
drop policy if exists "agriturismi: lettura propria" on public.agriturismi;
create policy "agriturismi: lettura propria" on public.agriturismi for select to authenticated
using ((select auth.uid())=proprietario_id);
drop policy if exists "agriturismi: lettura admin" on public.agriturismi;
create policy "agriturismi: lettura admin" on public.agriturismi for select to authenticated
using ((select agri_private.is_admin()));
drop policy if exists "agriturismi: inserimento proprio" on public.agriturismi;
create policy "agriturismi: inserimento proprio" on public.agriturismi for insert to authenticated
with check ((select auth.uid())=proprietario_id and not attivo and not verificato);
drop policy if exists "agriturismi: modifica propria" on public.agriturismi;
create policy "agriturismi: modifica propria" on public.agriturismi for update to authenticated
using ((select auth.uid())=proprietario_id)
with check ((select auth.uid())=proprietario_id);
drop policy if exists "agriturismi: modifica admin" on public.agriturismi;
create policy "agriturismi: modifica admin" on public.agriturismi for update to authenticated
using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
alter table public.agriturismi alter column attivo set default false;

create or replace function agri_private.guard_structure()
returns trigger language plpgsql set search_path = ''
as $$
begin
  if current_user in ('authenticated','anon') and not agri_private.is_admin() then
    if TG_OP='INSERT' and (new.attivo or new.verificato) then
      raise exception 'Pubblicazione riservata alla verifica';
    elsif TG_OP='UPDATE' and (new.attivo is distinct from old.attivo or
      new.verificato is distinct from old.verificato or new.proprietario_id is distinct from old.proprietario_id) then
      raise exception 'Pubblicazione, verifica e titolarità gestite dal team';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists agri_guard_structure on public.agriturismi;
create trigger agri_guard_structure before insert or update on public.agriturismi
for each row execute function agri_private.guard_structure();

-- Admin approval updates are explicitly authorized and owner cannot pre-approve claims.
drop policy if exists "rivendicazioni: inserimento proprio" on public.rivendicazioni;
create policy "rivendicazioni: inserimento proprio" on public.rivendicazioni for insert to authenticated
with check ((select auth.uid())=utente_id and stato='pending');
drop policy if exists "rivendicazioni: modifica admin" on public.rivendicazioni;
create policy "rivendicazioni: modifica admin" on public.rivendicazioni for update to authenticated
using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
drop policy if exists "profiles: modifica admin" on public.profiles;
create policy "profiles: modifica admin" on public.profiles for update to authenticated
using ((select agri_private.is_admin())) with check ((select agri_private.is_admin()));
drop policy if exists "Tutti leggono luoghi attivi" on public.network_luoghi;
create policy "Tutti leggono luoghi attivi" on public.network_luoghi for select to anon,authenticated
using (attivo and (dominio_fonte <> 'agriturismi.app' or verificato));
alter view public.network_statistiche set (security_invoker = true);
commit;
