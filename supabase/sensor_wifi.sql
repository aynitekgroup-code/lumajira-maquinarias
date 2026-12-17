-- Recepción Wi-Fi del prototipo LumaRetrofit Mini.
-- Ejecutar en el editor SQL del proyecto Lumajiracontrol (iqdthjimoxrzgqrqjhlq).
-- El token del dispositivo no se guarda en la base ni en este archivo: solo su hash SHA-256.

alter table public.sensor_telemetry
  add column if not exists device_id text;

alter table public.sensor_telemetry
  drop constraint if exists sensor_telemetry_source_check;
alter table public.sensor_telemetry
  add constraint sensor_telemetry_source_check check (source in ('usb', 'wifi'));

create table if not exists public.sensor_devices (
  id text primary key,
  token_hash text not null check (token_hash ~ '^[0-9a-f]{64}$'),
  activo boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.sensor_devices enable row level security;
revoke all on public.sensor_devices from public, anon, authenticated;

insert into public.sensor_devices (id, token_hash)
values (
  'lumaretrofit-01',
  'd644b7570cbbbc4efe8adf64f10d4f0c2c6f20a187045e6ebcb457b875173cdc'
)
on conflict (id) do update
  set token_hash = excluded.token_hash,
      activo = true;

create or replace function public.sensor_ingest(p_device_id text, p_token text, p_batch jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public, pg_catalog
as $$
declare
  v_hash text;
  v_item jsonb;
  v_recorded timestamptz;
  v_rms double precision;
  v_filtered double precision;
  v_adc boolean;
  v_missed integer;
  v_samples integer;
  v_uptime bigint;
  v_inserted integer := 0;
begin
  if p_device_id is null or p_token is null or p_batch is null
     or jsonb_typeof(p_batch) <> 'array' then
    raise exception 'Solicitud inválida' using errcode = '22023';
  end if;
  if jsonb_array_length(p_batch) < 1 or jsonb_array_length(p_batch) > 100 then
    raise exception 'Lote fuera de rango' using errcode = '22023';
  end if;

  select token_hash into v_hash
    from public.sensor_devices
   where id = p_device_id and activo = true;
  if v_hash is null
     or v_hash <> encode(sha256(convert_to(p_token, 'UTF8')), 'hex') then
    raise exception 'Dispositivo no autorizado' using errcode = '28000';
  end if;

  for v_item in select value from jsonb_array_elements(p_batch) loop
    if coalesce(jsonb_typeof(v_item), 'missing') <> 'object' then
      raise exception 'Lectura inválida' using errcode = '22023';
    end if;

    if coalesce(jsonb_typeof(v_item->'rms_a_unverified'), 'missing') <> 'number' then
      raise exception 'rms_a_unverified inválido' using errcode = '22023';
    end if;
    v_rms := (v_item->>'rms_a_unverified')::double precision;
    if v_rms < 0 or v_rms > 10000 then
      raise exception 'rms_a_unverified fuera de rango' using errcode = '22023';
    end if;

    v_filtered := null;
    if v_item ? 'filtered_a_unverified'
       and coalesce(jsonb_typeof(v_item->'filtered_a_unverified'), 'null') <> 'null' then
      if jsonb_typeof(v_item->'filtered_a_unverified') <> 'number' then
        raise exception 'filtered_a_unverified inválido' using errcode = '22023';
      end if;
      v_filtered := (v_item->>'filtered_a_unverified')::double precision;
      if v_filtered < 0 or v_filtered > 10000 then
        raise exception 'filtered_a_unverified fuera de rango' using errcode = '22023';
      end if;
    end if;

    if coalesce(jsonb_typeof(v_item->'adc_rail_warning'), 'missing') <> 'boolean' then
      raise exception 'adc_rail_warning inválido' using errcode = '22023';
    end if;
    v_adc := (v_item->>'adc_rail_warning')::boolean;

    if coalesce(jsonb_typeof(v_item->'missed_samples'), 'missing') <> 'number'
       or (v_item->>'missed_samples') !~ '^[0-9]+$' then
      raise exception 'missed_samples inválido' using errcode = '22023';
    end if;
    v_missed := (v_item->>'missed_samples')::integer;

    if v_item ? 'uptime_ms'
       and coalesce(jsonb_typeof(v_item->'uptime_ms'), 'null') <> 'null' then
      if jsonb_typeof(v_item->'uptime_ms') <> 'number'
         or (v_item->>'uptime_ms') !~ '^[0-9]+$' then
        raise exception 'uptime_ms inválido' using errcode = '22023';
      end if;
      v_uptime := (v_item->>'uptime_ms')::bigint;
    else
      v_uptime := null;
    end if;

    if v_item ? 'samples'
       and coalesce(jsonb_typeof(v_item->'samples'), 'null') <> 'null' then
      if jsonb_typeof(v_item->'samples') <> 'number'
         or (v_item->>'samples') !~ '^[0-9]+$' then
        raise exception 'samples inválido' using errcode = '22023';
      end if;
      v_samples := (v_item->>'samples')::integer;
      if v_samples <= 0 then
        raise exception 'samples inválido' using errcode = '22023';
      end if;
    else
      v_samples := null;
    end if;

    v_recorded := null;
    if v_item ? 'recorded_at'
       and coalesce(jsonb_typeof(v_item->'recorded_at'), 'null') = 'string' then
      begin
        v_recorded := (v_item->>'recorded_at')::timestamptz;
      exception when others then
        v_recorded := null;
      end;
    end if;
    if v_recorded is null
       or v_recorded > now() + interval '5 minutes'
       or v_recorded < now() - interval '7 days' then
      v_recorded := now();
    end if;

    insert into public.sensor_telemetry (
      recorded_at, source, device_id, rms_a_unverified, filtered_a_unverified,
      adc_rail_warning, missed_samples, uptime_ms, samples, calibrated
    ) values (
      v_recorded, 'wifi', p_device_id, v_rms, v_filtered,
      v_adc, v_missed, v_uptime, v_samples, false
    );
    v_inserted := v_inserted + 1;
  end loop;

  return jsonb_build_object('ok', true, 'inserted', v_inserted);
end;
$$;

revoke all on function public.sensor_ingest(text, text, jsonb) from public;
grant execute on function public.sensor_ingest(text, text, jsonb) to anon, authenticated;
