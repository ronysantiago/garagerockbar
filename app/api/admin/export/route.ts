import { NextResponse } from "next/server";
import Papa from "papaparse";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function GET(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const eventId = new URL(request.url).searchParams.get("eventId");
  if (!eventId || !/^[0-9a-f-]{36}$/i.test(eventId)) return NextResponse.json({ error: "Falta un eventId válido." }, { status: 400 });
  const supabase = createAdminSupabase();

  const tickets: Array<{ id: string; order_id: string; attendee_name: string; code: string; checked_in: boolean; checked_in_at: string | null }> = [];
  for (let offset = 0; ; offset += 1000) {
    const { data, error } = await supabase.from("tickets")
      .select("id,order_id,attendee_name,code,checked_in,checked_in_at")
      .eq("event_id", eventId).order("created_at", { ascending: true }).range(offset, offset + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    tickets.push(...(data || []));
    if (!data || data.length < 1000) break;
  }

  const orderIds = [...new Set(tickets.map((ticket) => ticket.order_id))];
  const orders: Array<{ id: string; buyer_name: string; buyer_email: string | null; buyer_phone: string; payment_method: string; total_usd: number; total_bs: number; status: string }> = [];
  for (let i = 0; i < orderIds.length; i += 500) {
    const { data, error } = await supabase.from("orders")
      .select("id,buyer_name,buyer_email,buyer_phone,payment_method,total_usd,total_bs,status")
      .in("id", orderIds.slice(i, i + 500));
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    orders.push(...(data || []));
  }
  const orderMap = new Map(orders.map((order) => [order.id, order]));
  const { data: event } = await supabase.from("events").select("title").eq("id", eventId).maybeSingle();
  const rows = tickets.filter((ticket) => orderMap.get(ticket.order_id)?.status === "confirmed").map((ticket) => {
    const order = orderMap.get(ticket.order_id)!;
    return {
      evento: event?.title || "",
      codigo: ticket.code,
      nombre_asistente: ticket.attendee_name,
      comprador: order.buyer_name,
      email: order.buyer_email || "",
      telefono: order.buyer_phone,
      metodo_pago: order.payment_method,
      monto_usd: order.total_usd,
      monto_bs: order.total_bs,
      check_in: ticket.checked_in ? "sí" : "no",
      checked_in_at: ticket.checked_in_at || "",
    };
  });

  const columns = ["evento", "codigo", "nombre_asistente", "comprador", "email", "telefono", "metodo_pago", "monto_usd", "monto_bs", "check_in", "checked_in_at"];
  const csv = "\uFEFF" + Papa.unparse(rows, { columns });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="garage-rock-asistentes-${eventId.slice(0, 8)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
