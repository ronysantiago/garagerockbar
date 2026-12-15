import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { notFound } from "next/navigation";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { AdminAttendeesTable } from "@/components/admin-attendees-table";
import type { AttendeeRow } from "@/lib/types";

type Props = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export default async function EventAttendeesPage({ params }: Props) {
  const { id } = await params;
  const supabase = createAdminSupabase();
  const { data: event } = await supabase.from("events").select("id,title,date").eq("id", id).maybeSingle();
  if (!event) notFound();

  const rows: any[] = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from("tickets")
      .select("id,attendee_name,code,checked_in,checked_in_at,orders!inner(id,buyer_name,buyer_email,buyer_phone,payment_method,total_usd,total_bs,status)")
      .eq("event_id", id).eq("orders.status", "confirmed")
      .order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) throw new Error(`No se pudieron cargar los asistentes: ${error.message}`);
    rows.push(...(data || []));
    if (!data || data.length < 1000) break;
  }

  const attendees: AttendeeRow[] = rows.map((ticket) => {
    const order = Array.isArray(ticket.orders) ? ticket.orders[0] : ticket.orders;
    return {
      id: ticket.id, attendee_name: ticket.attendee_name, code: ticket.code,
      checked_in: ticket.checked_in, checked_in_at: ticket.checked_in_at,
      buyer_name: order?.buyer_name || "", buyer_email: order?.buyer_email || "",
      buyer_phone: order?.buyer_phone || "", payment_method: order?.payment_method || "usdt",
      total_usd: Number(order?.total_usd || 0), total_bs: Number(order?.total_bs || 0),
    };
  });

  return <><div className="admin-page-heading"><div><Link href="/admin/eventos" className="back-link"><ArrowLeft size={15} /> Eventos</Link><div className="eyebrow">CONTROL DE ACCESO</div><h1>Asistentes</h1><p>{event.title} · {event.date}</p></div></div><AdminAttendeesTable attendees={attendees} eventId={id} /></>;
}
