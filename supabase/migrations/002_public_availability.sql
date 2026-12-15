-- Vista pública de disponibilidad: expone únicamente conteos agregados, nunca datos personales.
create or replace view public.event_availability as
select
  e.id as event_id,
  e.capacity,
  greatest(e.capacity - coalesce(sum(o.quantity) filter (where o.status in ('pending','confirmed')), 0)::integer, 0) as remaining_capacity
from public.events e
left join public.orders o on o.event_id = e.id
where e.status = 'published'
group by e.id, e.capacity;

grant select on public.event_availability to anon, authenticated;


-- Resumen agregado para el panel; nunca se expone a anon ni authenticated.
create or replace view public.admin_order_stats as
select
  coalesce(sum(quantity) filter (where status = 'confirmed'), 0)::bigint as confirmed_tickets,
  coalesce(sum(total_usd) filter (where status = 'confirmed'), 0)::numeric(14,2) as confirmed_revenue
from public.orders;

revoke all on public.admin_order_stats from anon, authenticated;
grant select on public.admin_order_stats to service_role;
