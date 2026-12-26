-- MARSA SMART : schéma, rôles et règles d'accès.
-- À exécuter une seule fois dans Supabase > SQL Editor.
begin;

create schema if not exists private;
revoke all on schema private from public;

create type public.app_role as enum ('super_admin', 'operator', 'analyst', 'visitor');
create type public.cooling as enum ('plates', 'ice');
create type public.session_status as enum ('draft', 'running', 'ended');
create type public.alert_status as enum ('active', 'seen', 'in_progress', 'resolved');

-- Comptes. Le rôle vit ici, jamais dans le navigateur.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  role public.app_role not null default 'visitor',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.crates (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Z0-9][A-Z0-9-]{1,30}$'),
  cooling public.cooling not null,
  notes text,
  published boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.sensors (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 80),
  crate_id uuid not null references public.crates (id),
  position text not null check (position in ('internal', 'fish')),
  onewire_address text unique check (onewire_address ~ '^[0-9A-F]{16}$'),
  field smallint not null check (field between 1 and 8),
  offset_c numeric(4, 2) not null default 0 check (offset_c between -5 and 5),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index sensors_one_field on public.sensors (field) where active;
create unique index sensors_one_position on public.sensors (crate_id, position) where active;

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(name) between 1 and 120),
  status public.session_status not null default 'draft',
  crate_a uuid not null references public.crates (id),
  crate_b uuid not null references public.crates (id),
  started_at timestamptz,
  ended_at timestamptz,
  initial_temp text, ambient_temp text, fish_quantity text, ice_quantity text,
  plates_count smallint check (plates_count >= 0), plates_mass text, exposure text, probe_position text,
  notes text,
  published boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (crate_a <> crate_b),
  check (status = 'draft' or started_at is not null),
  check ((status = 'ended') = (ended_at is not null)),
  check (ended_at is null or ended_at > started_at)
);

create table public.lots (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-Za-z0-9][A-Za-z0-9-]{2,40}$'),
  species text, origin text, zone text, port text,
  caught_at timestamptz, boxed_at timestamptz,
  crate_id uuid references public.crates (id),
  session_id uuid references public.sessions (id),
  weight_kg numeric(8, 2) check (weight_kg > 0),
  destination text, notes text,
  published boolean not null default false,
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (boxed_at is null or caught_at is null or boxed_at >= caught_at)
);
create index lots_session on public.lots (session_id);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id),
  crate_id uuid references public.crates (id),
  type text not null check (type in ('capture','landing','boxing','loading','unloading','departure','arrival','ice','plates','opening','handover','check','note','incident','end')),
  happened_at timestamptz not null,
  comment text,
  published boolean not null default false,
  created_by uuid default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index events_session on public.events (session_id, happened_at);

-- Suivi humain des alertes calculées par le site. `key` évite les doublons.
create table public.alerts (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  session_id uuid not null references public.sessions (id),
  slot text not null check (slot in ('A', 'B')),
  type text not null check (type in ('watch', 'critical', 'low', 'prolonged', 'offline')),
  started_at timestamptz not null,
  ended_at timestamptz,
  extreme_c numeric(5, 2),
  status public.alert_status not null default 'seen',
  comment text,
  corrective_action text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Une seule ligne de réglages. Tout y est public : ne jamais y mettre de clé.
create table public.settings (
  id smallint primary key default 1 check (id = 1),
  mode text not null default 'demo' check (mode in ('demo', 'live')),
  channel_id text check (channel_id ~ '^[0-9]{1,12}$'),
  public_url text check (public_url ~ '^https://[^ ]+$'),
  temp_min numeric(4, 2) not null default 0,
  temp_max numeric(4, 2) not null default 2,
  temp_critical numeric(4, 2) not null default 4,
  interval_s smallint not null default 20 check (interval_s between 15 and 3600),
  offline_after_s smallint not null default 90,
  alert_delay_s smallint not null default 60 check (alert_delay_s between 0 and 3600),
  hysteresis numeric(3, 2) not null default 0.3 check (hysteresis between 0 and 2),
  prolonged_min smallint not null default 30 check (prolonged_min between 1 and 1440),
  updated_at timestamptz not null default now(),
  check (temp_min < temp_max and temp_max < temp_critical),
  check (offline_after_s between interval_s * 2 and 7200)
);
insert into public.settings default values;

create table public.audit_logs (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor uuid,
  actor_email text,
  action text not null,
  resource text not null,
  resource_id text,
  old_value jsonb,
  new_value jsonb
);
create index audit_logs_at on public.audit_logs (at desc);

-- Fonctions internes -------------------------------------------------------

create function private.role() returns public.app_role
language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = auth.uid() and active $$;

create function private.can_read() returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role() in ('super_admin', 'operator', 'analyst'), false) $$;

create function private.can_write() returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role() in ('super_admin', 'operator'), false) $$;

create function private.is_super() returns boolean
language sql stable security definer set search_path = '' as
$$ select coalesce(private.role() = 'super_admin', false) $$;

create function private.touch() returns trigger language plpgsql set search_path = '' as
$$ begin new.updated_at := now(); return new; end $$;

-- Tout nouveau compte est « visiteur », quoi que demande l'inscription.
create function private.new_user() returns trigger language plpgsql security definer set search_path = '' as
$$ begin insert into public.profiles (id, email) values (new.id, coalesce(new.email, '')); return new; end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function private.new_user();

create function private.keep_one_super() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.role = 'super_admin' and old.active and (new.role <> 'super_admin' or not new.active)
     and not exists (select 1 from public.profiles where id <> old.id and role = 'super_admin' and active) then
    raise exception 'Il doit rester au moins un Super Admin actif.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create function private.check_session() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(2027);
  if (select cooling from public.crates where id = new.crate_a) <> 'plates'
     or (select cooling from public.crates where id = new.crate_b) <> 'ice' then
    raise exception 'La caisse A doit utiliser des plaques et la caisse B de la glace.' using errcode = 'P0001';
  end if;
  if new.status = 'running' and exists (
    select 1 from public.sessions s where s.id <> new.id and s.status = 'running') then
    raise exception 'Une autre session est déjà en cours. Terminez-la d''abord.' using errcode = 'P0001';
  end if;
  return new;
end $$;

create function private.audit() returns trigger language plpgsql security definer set search_path = '' as $$
declare o jsonb; n jsonb; act text;
begin
  o := case when tg_op = 'UPDATE' then to_jsonb(old) - 'updated_at' end;
  n := to_jsonb(new) - 'updated_at';
  if tg_op = 'UPDATE' then
    if o = n then return new; end if;
    -- On ne garde que les champs modifiés.
    select jsonb_object_agg(k.key, k.value), jsonb_object_agg(k.key, n -> k.key) into o, n
      from jsonb_each(o) k where k.value is distinct from n -> k.key;
  end if;
  act := case when tg_op = 'INSERT' then 'create' when n ->> 'archived' = 'true' then 'archive'
              when n ->> 'published' = 'true' then 'publish' else 'update' end;
  insert into public.audit_logs (actor, actor_email, action, resource, resource_id, old_value, new_value)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()), act, tg_table_name, new.id::text, o, n);
  return new;
end $$;

create trigger one_super before update on public.profiles for each row execute function private.keep_one_super();
create trigger check_session before insert or update on public.sessions for each row execute function private.check_session();

do $$ declare t text; begin
  foreach t in array array['profiles','crates','sensors','sessions','lots','events','alerts','settings'] loop
    execute format('create trigger touch before update on public.%I for each row execute function private.touch()', t);
    execute format('create trigger audit after insert or update on public.%I for each row execute function private.audit()', t);
  end loop;
  foreach t in array array['profiles','crates','sensors','sessions','lots','events','alerts','settings','audit_logs'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('revoke all on public.%I from anon, authenticated', t);
  end loop;
end $$;

-- Connexions et exports, que les déclencheurs ne voient pas.
create function public.log_action(kind text) returns void language plpgsql security definer set search_path = '' as $$
begin
  if kind not in ('login', 'export', 'backup') or not private.can_read() then
    raise exception 'Action refusée' using errcode = '42501';
  end if;
  insert into public.audit_logs (actor, actor_email, action, resource)
  values (auth.uid(), (select email from public.profiles where id = auth.uid()), kind, 'admin');
end $$;
revoke all on function public.log_action(text) from public, anon;
grant execute on function public.log_action(text) to authenticated;

grant usage on schema private to anon, authenticated;
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.role(), private.can_read(), private.can_write(), private.is_super() to authenticated;

-- Droits par colonne pour le public : ni notes, ni destination, ni adresses de sondes. --------

grant select (id, code, cooling) on public.crates to anon;
grant select (crate_id, position, field, offset_c, active) on public.sensors to anon;
grant select (id, name, status, crate_a, crate_b, started_at, ended_at, initial_temp, ambient_temp, fish_quantity, ice_quantity, plates_count, plates_mass, exposure, probe_position) on public.sessions to anon;
grant select (id, code, species, origin, zone, port, caught_at, boxed_at, crate_id, session_id) on public.lots to anon;
grant select (id, session_id, crate_id, type, happened_at, comment) on public.events to anon;
grant select on public.settings to anon;

create policy pub on public.crates for select to anon using (published and not archived);
create policy pub on public.sensors for select to anon using (active and crate_id in (select id from public.crates));
create policy pub on public.sessions for select to anon using (published and not archived and status <> 'draft');
create policy pub on public.lots for select to anon using (published and not archived);
create policy pub on public.events for select to anon using (published and session_id in (select id from public.sessions));
create policy pub on public.settings for select to anon using (true);

-- Aucun droit DELETE : on archive, on n'efface pas. ----------------------------------------------

grant select on public.profiles, public.crates, public.sensors, public.sessions, public.lots, public.events, public.alerts, public.settings, public.audit_logs to authenticated;
grant insert, update on public.crates, public.sensors, public.sessions, public.lots, public.events, public.alerts to authenticated;
grant update on public.settings to authenticated;
grant update (full_name, role, active) on public.profiles to authenticated;

do $$ declare t text; begin
  foreach t in array array['crates','sensors','sessions','lots','events','alerts'] loop
    execute format('create policy staff_read on public.%I for select to authenticated using ((select private.can_read()))', t);
    execute format('create policy staff_add on public.%I for insert to authenticated with check ((select private.can_write()))', t);
    execute format('create policy staff_edit on public.%I for update to authenticated using ((select private.can_write())) with check ((select private.can_write()))', t);
  end loop;
end $$;
create policy staff_read on public.settings for select to authenticated using ((select private.can_read()));
create policy super_edit on public.settings for update to authenticated using ((select private.is_super())) with check ((select private.is_super()));
create policy own_or_super on public.profiles for select to authenticated using (id = (select auth.uid()) or (select private.is_super()));
create policy super_edit on public.profiles for update to authenticated using ((select private.is_super())) with check ((select private.is_super()));
create policy super_read on public.audit_logs for select to authenticated using ((select private.is_super()));

-- Le prototype : deux caisses, une sonde chacune. Non publiées par défaut.
insert into public.crates (code, cooling) values ('CAISSE-A', 'plates'), ('CAISSE-B', 'ice');
insert into public.sensors (name, crate_id, position, field)
select 'Sonde ' || right(code, 1), id, 'internal', case code when 'CAISSE-A' then 1 else 2 end from public.crates;

commit;
