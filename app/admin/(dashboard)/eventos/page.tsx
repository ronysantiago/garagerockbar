import Link from "next/link";
import { Plus, CalendarDays, Pencil, Users, Ticket } from "lucide-react";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { EventRecord } from "@/lib/types";
import { eventDateLabel, formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminEventsPage() {
  const supabase = createAdminSupabase();
  const { data: eventData } = await supabase.from("events").select("*").order("date", { ascending: true });
  const events = (eventData || []) as EventRecord[];

  const ticketCounts = new Map<string, { confirmed: number; pending: number }>();
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from("orders").select("event_id,quantity,status").in("status", ["pending", "confirmed"]).range(offset, offset + 999);
    if (error) break;
    for (const order of data || []) {
      const current = ticketCounts.get(order.event_id) || { confirmed: 0, pending: 0 };
      if (order.status === "confirmed") current.confirmed += Number(order.quantity || 0);
      else current.pending += Number(order.quantity || 0);
      ticketCounts.set(order.event_id, current);
    }
    if (!data || data.length < 1000) break;
  }

  return <>
    <div className="admin-page-heading">
      <div><div className="eyebrow">PROGRAMACIÓN</div><h1>Eventos</h1><p>Administra conciertos, precios, capacidad, flyers y entradas vendidas.</p></div>
      <Link href="/admin/eventos/nuevo" className="button button-primary"><Plus size={16}/> Nuevo evento</Link>
    </div>
    <div className="admin-event-list">
      {events.map((event) => {
        const counts = ticketCounts.get(event.id) || { confirmed: 0, pending: 0 };
        return <article className="admin-event-row" key={event.id}>
          <div className="admin-event-thumb">{event.flyer_url ? <img src={event.flyer_url} alt="Flyer del evento"/> : <CalendarDays size={22}/>}</div>
          <div className="admin-event-main">
            <span className={`status-chip ${event.status === "published" ? "status-confirmed" : "status-pending"}`}>{event.status === "published" ? "Publicado" : "Borrador"}</span>
            <h3>{event.title}</h3>
            <small>{eventDateLabel(event.date,event.time,true)} · {event.slug}</small>
          </div>
          <div className="admin-event-values">
            <b>{Number(event.price_usd) > 0 ? formatUSD(Number(event.price_usd)) : "Precio sin configurar"}</b>
            <small><Ticket size={12} /> {counts.confirmed} confirmadas</small>
            <small>{counts.pending} pendientes · {counts.confirmed + counts.pending} solicitadas</small>
          </div>
          <div className="admin-event-actions">
            <Link href={`/admin/eventos/${event.id}/asistentes`} className="icon-action" title="Asistentes confirmados"><Users size={16}/></Link>
            <Link href={`/admin/eventos/${event.id}`} className="icon-action" title="Editar evento"><Pencil size={16}/></Link>
          </div>
        </article>;
      })}
      {events.length === 0 && <div className="empty-admin">No hay eventos todavía. Crea el primero o ejecuta el seed de Supabase.</div>}
    </div>
  </>;
}
