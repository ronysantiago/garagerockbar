-- Garage Rock Bar · esquema inicial
-- Ejecutar en Supabase SQL Editor antes del seed.

create extension if not exists pgcrypto;

create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text not null default '',
  lineup text not null default '',
  flyer_url text,
  date date not null,
  time time without time zone not null default '21:00',
  price_usd numeric(10,2) not null default 0 check (price_usd >= 0),
  capacity integer not null default 300 check (capacity >= 0),
  bcv_rate numeric(12,3) not null default 0 check (bcv_rate >= 0),
  payment_methods jsonb not null default '{}'::jsonb,
  status text not null default 'draft' check (status in ('draft','published')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  public_code text not null unique,
  event_id uuid not null references public.events(id) on delete restrict,
  buyer_name text not null,
  buyer_email text,
  buyer_phone text,
  quantity integer not null check (quantity between 1 and 1000),
  total_usd numeric(10,2) not null check (total_usd >= 0),
  total_bs numeric(14,2) not null default 0 check (total_bs >= 0),
  bcv_rate_used numeric(12,3) not null default 0 check (bcv_rate_used >= 0),
  payment_method text not null check (payment_method in ('usdt','bs')),
  reference text not null,
  receipt_url text,
  status text not null default 'pending' check (status in ('pending','confirmed','rejected')),
  verified_by text,
  verified_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  event_id uuid not null references public.events(id) on delete restrict,
  attendee_name text not null,
  code text not null unique,
  checked_in boolean not null default false,
  checked_in_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create index if not exists events_public_date_idx on public.events(status, date, time);
create index if not exists orders_event_status_idx on public.orders(event_id, status);
create index if not exists orders_created_at_idx on public.orders(created_at desc);
create index if not exists orders_public_code_idx on public.orders(public_code);
create index if not exists tickets_event_idx on public.tickets(event_id);
create index if not exists tickets_order_idx on public.tickets(order_id);
create index if not exists tickets_code_idx on public.tickets(code);

create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists events_set_updated_at on public.events;
create trigger events_set_updated_at before update on public.events
for each row execute function public.set_updated_at();

-- RLS: el cliente público solo puede consultar eventos publicados.
-- Escrituras y datos personales pasan exclusivamente por el servidor (service role).
alter table public.events enable row level security;
alter table public.orders enable row level security;
alter table public.tickets enable row level security;
alter table public.settings enable row level security;

drop policy if exists "Public can read published events" on public.events;
create policy "Public can read published events" on public.events
for select to anon, authenticated using (status = 'published');

revoke all on public.events, public.orders, public.tickets, public.settings from anon, authenticated;
grant select on public.events to anon, authenticated;
grant all on public.events, public.orders, public.tickets, public.settings to service_role;

-- Buckets. Flyers públicos; comprobantes privados.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('flyers', 'flyers', true, 4194304, array['image/jpeg','image/png','image/webp','image/svg+xml']),
  ('receipts', 'receipts', false, 4194304, array['image/jpeg','image/png','image/webp','application/pdf']),
  ('imports', 'imports', false, 104857600, array['application/zip','application/x-zip-compressed'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Flyers are publicly readable" on storage.objects;
create policy "Flyers are publicly readable" on storage.objects
for select to anon, authenticated using (bucket_id = 'flyers');

-- Checkout atómico: bloquea el evento, verifica cupos y calcula montos en servidor.
create or replace function public.create_checkout_order(
  p_event_id uuid,
  p_public_code text,
  p_buyer_name text,
  p_buyer_email text,
  p_buyer_phone text,
  p_quantity integer,
  p_payment_method text,
  p_reference text,
  p_receipt_url text,
  p_attendees text[],
  p_bcv_rate_used numeric default 0
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_event public.events%rowtype;
  v_sold integer;
  v_order_id uuid;
  v_rate numeric(12,3);
  v_total_usd numeric(10,2);
  v_total_bs numeric(14,2);
  v_attendee text;
  v_ticket_code text;
begin
  if p_payment_method not in ('usdt','bs') then raise exception 'INVALID_PAYMENT_METHOD'; end if;
  if p_quantity < 1 or p_quantity > 10 then raise exception 'INVALID_QUANTITY'; end if;
  if coalesce(array_length(p_attendees, 1), 0) <> p_quantity then raise exception 'ATTENDEE_COUNT_MISMATCH'; end if;
  if exists (select 1 from unnest(p_attendees) as attendee(name) where length(trim(name)) < 2) then raise exception 'INVALID_ATTENDEE'; end if;

  select * into v_event from public.events
  where id = p_event_id and status = 'published' and date >= (now() at time zone 'America/Caracas')::date
  for update;
  if not found then raise exception 'EVENT_NOT_AVAILABLE'; end if;
  if v_event.price_usd <= 0 then raise exception 'PRICE_NOT_CONFIGURED'; end if;

  select coalesce(sum(quantity), 0)::integer into v_sold
  from public.orders where event_id = p_event_id and status in ('pending','confirmed');
  if v_event.capacity - v_sold < p_quantity then raise exception 'CAPACITY_EXCEEDED'; end if;

  v_rate := coalesce(nullif(v_event.bcv_rate, 0), nullif(p_bcv_rate_used, 0), 0);
  if p_payment_method = 'bs' and v_rate <= 0 then raise exception 'BCV_RATE_NOT_CONFIGURED'; end if;
  v_total_usd := round(v_event.price_usd * p_quantity, 2);
  v_total_bs := round(v_total_usd * v_rate, 2);

  insert into public.orders (
    public_code, event_id, buyer_name, buyer_email, buyer_phone, quantity,
    total_usd, total_bs, bcv_rate_used, payment_method, reference,
    receipt_url, status
  ) values (
    p_public_code, p_event_id, trim(p_buyer_name), nullif(lower(trim(p_buyer_email)), ''), nullif(trim(p_buyer_phone), ''), p_quantity,
    v_total_usd, v_total_bs, v_rate, p_payment_method, trim(p_reference),
    p_receipt_url, 'pending'
  ) returning id into v_order_id;

  foreach v_attendee in array p_attendees loop
    v_ticket_code := 'GRB-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10));
    insert into public.tickets(order_id, event_id, attendee_name, code)
    values (v_order_id, p_event_id, trim(v_attendee), v_ticket_code);
  end loop;
  return v_order_id;
end;
$$;

-- Importación histórica: no reserva de nuevo la capacidad y registra la orden como confirmada.
create or replace function public.admin_import_order(
  p_event_id uuid,
  p_public_code text,
  p_buyer_name text,
  p_buyer_email text,
  p_buyer_phone text,
  p_quantity integer,
  p_total_usd numeric,
  p_bcv_rate_used numeric,
  p_payment_method text,
  p_reference text,
  p_receipt_url text,
  p_attendees text[]
)
returns uuid
language plpgsql
security definer
set search_path = public, extensions
as $$
declare
  v_order_id uuid;
  v_total_bs numeric(14,2);
  v_attendee text;
  v_ticket_code text;
begin
  if p_quantity < 1 or p_quantity > 1000 then raise exception 'INVALID_QUANTITY'; end if;
  if coalesce(array_length(p_attendees, 1), 0) <> p_quantity then raise exception 'ATTENDEE_COUNT_MISMATCH'; end if;
  if p_total_usd < 0 then raise exception 'INVALID_AMOUNT'; end if;
  if p_payment_method not in ('usdt','bs') then raise exception 'INVALID_PAYMENT_METHOD'; end if;
  v_total_bs := round(coalesce(p_total_usd, 0) * coalesce(p_bcv_rate_used, 0), 2);

  insert into public.orders (
    public_code, event_id, buyer_name, buyer_email, buyer_phone, quantity,
    total_usd, total_bs, bcv_rate_used, payment_method, reference,
    receipt_url, status, verified_by, verified_at
  ) values (
    p_public_code, p_event_id, trim(p_buyer_name), nullif(lower(trim(p_buyer_email)), ''), trim(p_buyer_phone), p_quantity,
    round(p_total_usd, 2), v_total_bs, coalesce(p_bcv_rate_used,0), p_payment_method,
    coalesce(nullif(trim(p_reference),''),'IMPORTACIÓN MANUAL'), p_receipt_url,
    'confirmed', 'import_manual', now()
  ) returning id into v_order_id;

  foreach v_attendee in array p_attendees loop
    v_ticket_code := 'GRB-' || upper(substr(encode(gen_random_bytes(8), 'hex'), 1, 10));
    insert into public.tickets(order_id, event_id, attendee_name, code)
    values (v_order_id, p_event_id, trim(v_attendee), v_ticket_code);
  end loop;
  return v_order_id;
end;
$$;

create or replace function public.admin_verify_order(
  p_order_id uuid,
  p_new_status text,
  p_verified_by text
)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare v_updated integer;
begin
  if p_new_status not in ('confirmed','rejected') then raise exception 'INVALID_STATUS'; end if;
  update public.orders
  set status = p_new_status, verified_by = p_verified_by, verified_at = now()
  where id = p_order_id and status = 'pending';
  get diagnostics v_updated = row_count;
  if v_updated = 0 then raise exception 'ORDER_ALREADY_PROCESSED'; end if;
  return true;
end;
$$;

create or replace function public.admin_checkin_ticket(p_ticket_id uuid)
returns boolean
language plpgsql security definer set search_path = public
as $$
declare v_status text; v_updated integer;
begin
  select o.status into v_status
  from public.tickets t join public.orders o on o.id = t.order_id
  where t.id = p_ticket_id;
  if v_status is null then raise exception 'TICKET_NOT_FOUND'; end if;
  if v_status <> 'confirmed' then raise exception 'ORDER_NOT_CONFIRMED'; end if;
  update public.tickets set checked_in = true, checked_in_at = coalesce(checked_in_at, now())
  where id = p_ticket_id and checked_in = false;
  get diagnostics v_updated = row_count;
  return v_updated > 0;
end;
$$;

revoke all on function public.create_checkout_order(uuid,text,text,text,text,integer,text,text,text,text[],numeric) from public, anon, authenticated;
revoke all on function public.admin_import_order(uuid,text,text,text,text,integer,numeric,numeric,text,text,text,text[]) from public, anon, authenticated;
revoke all on function public.admin_verify_order(uuid,text,text) from public, anon, authenticated;
revoke all on function public.admin_checkin_ticket(uuid) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid,text,text,text,text,integer,text,text,text,text[],numeric) to service_role;
grant execute on function public.admin_import_order(uuid,text,text,text,text,integer,numeric,numeric,text,text,text,text[]) to service_role;
grant execute on function public.admin_verify_order(uuid,text,text) to service_role;
grant execute on function public.admin_checkin_ticket(uuid) to service_role;
