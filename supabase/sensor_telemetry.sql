-- Ejecutar en el editor SQL del proyecto Supabase. Esta fase es de un solo
-- administrador; no sustituye un modelo multiempresa.
create table if not exists public.sensor_telemetry (
  id uuid primary key default gen_random_uuid(),
  recorded_at timestamptz not null,
  received_at timestamptz not null default now(),
  source text not null default 'usb' check (source = 'usb'),
  rms_a_unverified double precision not null check (rms_a_unverified >= 0 and rms_a_unverified <= 10000),
  filtered_a_unverified double precision check (filtered_a_unverified >= 0 and filtered_a_unverified <= 10000),
  adc_rail_warning boolean not null,
  missed_samples integer not null check (missed_samples >= 0),
  uptime_ms bigint check (uptime_ms >= 0),
  samples integer check (samples > 0),
  calibrated boolean not null default false check (calibrated = false)
);
create index if not exists sensor_telemetry_recorded_at_idx on public.sensor_telemetry (recorded_at desc);
alter table public.sensor_telemetry enable row level security;
revoke all on public.sensor_telemetry from anon;
grant select, insert on public.sensor_telemetry to authenticated;
drop policy if exists "sensor admin lectura" on public.sensor_telemetry;
create policy "sensor admin lectura" on public.sensor_telemetry for select to authenticated
  using (lower(auth.jwt() ->> 'email') = 'aynitek.group@gmail.com');
drop policy if exists "sensor admin insercion" on public.sensor_telemetry;
create policy "sensor admin insercion" on public.sensor_telemetry for insert to authenticated
  with check (lower(auth.jwt() ->> 'email') = 'aynitek.group@gmail.com');
