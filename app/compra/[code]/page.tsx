import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock3, Ticket, XCircle } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getPublicOrder } from "@/lib/data";
import { formatBs, formatUSD } from "@/lib/utils";

type Props = { params: Promise<{ code: string }> };
export const dynamic = "force-dynamic";
export default async function OrderPage({ params }: Props) {
  const { code } = await params;
  let result = null;
  try { result = await getPublicOrder(code); } catch { result = null; }
  if (!result) notFound();
  const { order, tickets } = result;
  const status = String(order.status);
  const event = Array.isArray(order.events) ? order.events[0] : order.events;
  return <><SiteHeader/><main className="order-confirm-page wrap"><div className="order-confirm-card">
    <div className={`order-status-icon order-${status}`}>{status === "confirmed" ? <CheckCircle2 size={34}/> : status === "rejected" ? <XCircle size={34}/> : <Clock3 size={34}/>}</div>
    <div className="eyebrow">ORDEN {order.public_code}</div>
    <h1>{status === "confirmed" ? "¡TU ENTRADA ESTÁ LISTA!" : status === "rejected" ? "PAGO NO APROBADO" : "PAGO EN VERIFICACIÓN"}</h1>
    <p className="order-intro">{status === "confirmed" ? "El equipo de Garage Rock Bar confirmó tu pago. Conserva los códigos de tus entradas para el ingreso." : status === "rejected" ? "La orden fue rechazada. Contacta al establecimiento para revisar el motivo y los siguientes pasos." : "Recibimos tu comprobante. El equipo revisará el pago y actualizará el estado de esta orden."}</p>
    <div className="order-summary"><div><span>Evento</span><b>{event?.title || "Garage Rock Bar"}</b></div><div><span>Entradas</span><b>{order.quantity}</b></div><div><span>Total</span><b>{formatUSD(Number(order.total_usd))} · {formatBs(Number(order.total_bs))}</b></div><div><span>Método</span><b>{String(order.payment_method).toUpperCase()}</b></div></div>
    <div className="ticket-list-heading"><Ticket size={17}/><b>{tickets.length} {tickets.length === 1 ? "entrada generada" : "entradas generadas"}</b></div>
    <div className="issued-tickets">{tickets.map((ticket: { attendee_name: string; code: string },i:number)=><div className="issued-ticket" key={ticket.code}><div><small>ASISTENTE {String(i+1).padStart(2,"0")}</small><b>{ticket.attendee_name}</b></div><code>{ticket.code}</code><span className={status === "confirmed" ? "ticket-valid" : status === "rejected" ? "ticket-rejected" : "ticket-pending"}>{status === "confirmed" ? "VÁLIDO" : status === "rejected" ? "RECHAZADO" : "PENDIENTE"}</span></div>)}</div>
    <div className="form-warning">{status === "confirmed" ? "Presenta el código individual de cada entrada en la puerta. Cada código permite un solo check-in." : "Los códigos aún no habilitan el ingreso. Espera la confirmación del equipo del bar."}</div>
    <Link href="/" className="button button-primary button-full">Volver a Garage Rock Bar</Link>
  </div></main><SiteFooter/></>;
}
