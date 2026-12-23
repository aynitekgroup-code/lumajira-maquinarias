-- Piloto de un sensor. Ejecutar en el proyecto existente de LumaControl.
-- Estas son observaciones humanas, no estados detectados por el sensor.
create table if not exists public.sensor_pilot_observations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id),
  machine_name text not null check (char_length(trim(machine_name)) between 1 and 80),
  observed_state text not null check (observed_state in ('apagada', 'espera', 'trabajando')),
  source text not null check (source in ('wifi', 'usb')),
  started_at timestamptz not null,
  ended_at timestamptz not null,
  created_at timestamptz not null default now(),
  check (ended_at > started_at and ended_at <= started_at + interval '24 hours')
);
create index if not exists sensor_pilot_owner_created_idx
  on public.sensor_pilot_observations (owner_id, created_at desc);
alter table public.sensor_pilot_observations enable row level security;
revoke all on public.sensor_pilot_observations from public, anon;
grant select, insert on public.sensor_pilot_observations to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'sensor_pilot_observations' and policyname = 'pilot_admin_select') then
    create policy pilot_admin_select on public.sensor_pilot_observations for select to authenticated
      using (owner_id = auth.uid() and lower(auth.jwt() ->> 'email') = 'aynitek.group@gmail.com');
  end if;
  if not exists (select 1 from pg_policies where schemaname = 'public'
                 and tablename = 'sensor_pilot_observations' and policyname = 'pilot_admin_insert') then
    create policy pilot_admin_insert on public.sensor_pilot_observations for insert to authenticated
      with check (owner_id = auth.uid() and lower(auth.jwt() ->> 'email') = 'aynitek.group@gmail.com');
  end if;
end $$;
