-- M1 independiente: aplicar una sola vez en una base Supabase tras revisión.
-- No crea empresas, usuarios, dispositivos ni tokens de ejemplo.
begin;

create table public.lm_companies (
  id uuid primary key default gen_random_uuid(),
  name text not null check (length(trim(name)) between 1 and 120),
  created_at timestamptz not null default now()
);

create table public.lm_memberships (
  company_id uuid not null references public.lm_companies(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('admin', 'operator', 'viewer')),
  primary key (company_id, user_id)
);

create table public.lm_motors (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null references public.lm_companies(id) on delete restrict,
  name text not null check (length(trim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (company_id, id)
);

create table public.lm_devices (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  motor_id uuid not null,
  name text not null check (length(trim(name)) between 1 and 120),
  sample_kind text not null check (sample_kind in ('demo', 'real')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (company_id, id),
  foreign key (company_id, motor_id) references public.lm_motors(company_id, id) on delete restrict
);

-- Tabla separada: ni siquiera los administradores de empresa pueden leer el hash.
create table public.lm_device_credentials (
  device_id uuid primary key references public.lm_devices(id) on delete cascade,
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$')
);

create table public.lm_samples (
  id uuid primary key default gen_random_uuid(),
  company_id uuid not null,
  device_id uuid not null,
  event_id uuid not null,
  sample_kind text not null check (sample_kind in ('demo', 'real')),
  recorded_at timestamptz not null,
  received_at timestamptz not null default now(),
  rms_a_unverified double precision not null check (rms_a_unverified >= 0 and rms_a_unverified <= 10000),
  adc_rail_warning boolean not null,
  missed_samples integer not null check (missed_samples >= 0),
  calibrated boolean not null default false check (calibrated = false),
  unique (device_id, event_id),
  foreign key (company_id, device_id) references public.lm_devices(company_id, id) on delete restrict
);
create index lm_samples_company_recorded_idx on public.lm_samples (company_id, recorded_at desc);
create index lm_memberships_user_company_idx on public.lm_memberships (user_id, company_id);

alter table public.lm_companies enable row level security;
alter table public.lm_memberships enable row level security;
alter table public.lm_motors enable row level security;
alter table public.lm_devices enable row level security;
alter table public.lm_device_credentials enable row level security;
alter table public.lm_samples enable row level security;

revoke all on public.lm_companies, public.lm_memberships, public.lm_motors,
  public.lm_devices, public.lm_device_credentials, public.lm_samples from public, anon, authenticated;
grant select on public.lm_companies, public.lm_memberships, public.lm_motors,
  public.lm_devices, public.lm_samples to authenticated;
grant insert, update, delete on public.lm_motors to authenticated;

create policy lm_memberships_self on public.lm_memberships for select to authenticated
  using (user_id = (select auth.uid()));
create policy lm_companies_read on public.lm_companies for select to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = id and m.user_id = (select auth.uid())));
create policy lm_motors_read on public.lm_motors for select to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = lm_motors.company_id and m.user_id = (select auth.uid())));
create policy lm_motors_insert on public.lm_motors for insert to authenticated
  with check (exists (select 1 from public.lm_memberships m where m.company_id = lm_motors.company_id and m.user_id = (select auth.uid()) and m.role = 'admin'));
create policy lm_motors_update on public.lm_motors for update to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = lm_motors.company_id and m.user_id = (select auth.uid()) and m.role = 'admin'))
  with check (exists (select 1 from public.lm_memberships m where m.company_id = lm_motors.company_id and m.user_id = (select auth.uid()) and m.role = 'admin'));
create policy lm_motors_delete on public.lm_motors for delete to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = lm_motors.company_id and m.user_id = (select auth.uid()) and m.role = 'admin'));
create policy lm_devices_read on public.lm_devices for select to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = lm_devices.company_id and m.user_id = (select auth.uid())));
create policy lm_samples_read on public.lm_samples for select to authenticated
  using (exists (select 1 from public.lm_memberships m where m.company_id = lm_samples.company_id and m.user_id = (select auth.uid())));

-- Única escritura pública de muestras. El propietario de esta función debe ser
-- un rol privilegiado controlado, capaz de escribir las tablas bajo RLS.
create function public.lm_ingest(p_device_id uuid, p_token text, p_batch jsonb)
returns jsonb
language plpgsql security definer
set search_path = pg_catalog
as $$
declare
  v_device public.lm_devices%rowtype;
  v_item jsonb;
  v_inserted integer := 0;
  v_count integer;
begin
  if p_device_id is null or p_token is null or length(p_token) < 32 or length(p_token) > 256
     or p_batch is null or jsonb_typeof(p_batch) <> 'array' then
    raise exception 'Solicitud inválida' using errcode = '22023';
  end if;
  if jsonb_array_length(p_batch) not between 1 and 100 then
    raise exception 'Lote fuera de rango' using errcode = '22023';
  end if;
  select d.* into v_device
    from public.lm_devices d join public.lm_device_credentials c on c.device_id = d.id
    where d.id = p_device_id and d.active
      and c.token_hash = encode(sha256(convert_to(p_token, 'UTF8')), 'hex')
    for share of d, c;
  if not found then
    raise exception 'Dispositivo no autorizado' using errcode = '28000';
  end if;

  for v_item in select value from jsonb_array_elements(p_batch) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item->'event_id') is distinct from 'string'
       or jsonb_typeof(v_item->'recorded_at') is distinct from 'string'
       or jsonb_typeof(v_item->'rms_a_unverified') is distinct from 'number'
       or jsonb_typeof(v_item->'adc_rail_warning') is distinct from 'boolean'
       or jsonb_typeof(v_item->'missed_samples') is distinct from 'number'
       or (v_item->>'missed_samples') !~ '^[0-9]+$' then
      raise exception 'Lectura inválida' using errcode = '22023';
    end if;
    if (v_item->>'recorded_at')::timestamptz > now() + interval '5 minutes'
       or (v_item->>'recorded_at')::timestamptz < now() - interval '7 days' then
      raise exception 'Fecha fuera de rango' using errcode = '22023';
    end if;
    insert into public.lm_samples
      (company_id, device_id, event_id, sample_kind, recorded_at,
       rms_a_unverified, adc_rail_warning, missed_samples)
    values
      (v_device.company_id, v_device.id, (v_item->>'event_id')::uuid, v_device.sample_kind,
       (v_item->>'recorded_at')::timestamptz, (v_item->>'rms_a_unverified')::double precision,
       (v_item->>'adc_rail_warning')::boolean, (v_item->>'missed_samples')::integer)
    on conflict (device_id, event_id) do nothing;
    get diagnostics v_count = row_count;
    v_inserted := v_inserted + v_count;
  end loop;
  return jsonb_build_object('ok', true, 'inserted', v_inserted, 'duplicates', jsonb_array_length(p_batch) - v_inserted);
end;
$$;
revoke all on function public.lm_ingest(uuid, text, jsonb) from public, anon, authenticated;
grant execute on function public.lm_ingest(uuid, text, jsonb) to anon, authenticated;

commit;
