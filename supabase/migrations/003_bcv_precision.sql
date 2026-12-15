-- Conserva los tres decimales de la tasa BCV indicada por Garage Rock Bar (939,558 Bs/USD).
-- Se puede ejecutar después de las migraciones 001 y 002, incluso si la base ya existía.
alter table public.events
  alter column bcv_rate type numeric(12,3) using bcv_rate::numeric(12,3);

alter table public.orders
  alter column bcv_rate_used type numeric(12,3) using bcv_rate_used::numeric(12,3),
  alter column buyer_phone drop not null;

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

revoke all on function public.create_checkout_order(uuid,text,text,text,text,integer,text,text,text,text[],numeric) from public, anon, authenticated;
grant execute on function public.create_checkout_order(uuid,text,text,text,text,integer,text,text,text,text[],numeric) to service_role;
