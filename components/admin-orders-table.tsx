"use client";
import { useMemo, useState } from "react";
import { Check, ExternalLink, Search, X, UploadCloud } from "lucide-react";
import type { OrderRecord, OrderStatus } from "@/lib/types";
import { formatBs, formatUSD, eventDateLabel } from "@/lib/utils";

export function AdminOrdersTable({ orders }: { orders: OrderRecord[] }) {
  const [items, setItems] = useState(orders);
  const [status, setStatus] = useState("pending");
  const [eventFilter, setEventFilter] = useState("all");
  const [query, setQuery] = useState("");
  const eventOptions = Array.from(new Map(items.map((o) => [o.event_id, o.events?.title || "Evento"])).entries());
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const filtered = useMemo(() => items.filter((o) => (status === "all" || o.status === status) &&
    (eventFilter === "all" || o.event_id === eventFilter) &&
    [o.buyer_name, o.buyer_email, o.buyer_phone, o.reference, o.public_code, o.events?.title || ""].join(" ").toLowerCase().includes(query.toLowerCase())), [items,status,eventFilter,query]);

  async function verify(orderId: string, newStatus: OrderStatus) {
    setBusy(orderId); setError("");
    try {
      const response = await fetch("/api/admin/verify", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId, status: newStatus }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo actualizar.");
      setItems((current) => current.map((o) => o.id === orderId ? { ...o, status: newStatus } : o));
    } catch (e) { setError(e instanceof Error ? e.message : "Error al verificar."); }
    finally { setBusy(null); }
  }
  async function uploadReceipt(orderId: string, file: File) {
    setBusy(orderId); setError("");
    try {
      const body = new FormData(); body.set("orderId", orderId); body.set("receipt", file);
      const response = await fetch("/api/admin/receipt", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo subir el capture.");
      setItems((current) => current.map((o) => o.id === orderId ? { ...o, receipt_url: data.receiptPath } : o));
    } catch (e) { setError(e instanceof Error ? e.message : "Error al subir capture."); }
    finally { setBusy(null); }
  }
  async function viewReceipt(orderId: string) {
    setBusy(orderId); setError("");
    try {
      const response = await fetch(`/api/admin/receipt?orderId=${orderId}`);
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo abrir el capture.");
      window.open(data.url, "_blank", "noopener,noreferrer");
    } catch (e) { setError(e instanceof Error ? e.message : "Error al abrir capture."); }
    finally { setBusy(null); }
  }

  return <div className="table-panel">
    <div className="table-toolbar"><div className="filter-pills"><button onClick={() => setStatus("pending")} className={status === "pending" ? "active" : ""}>Pendientes</button><button onClick={() => setStatus("confirmed")} className={status === "confirmed" ? "active" : ""}>Confirmadas</button><button onClick={() => setStatus("rejected")} className={status === "rejected" ? "active" : ""}>Rechazadas</button><button onClick={() => setStatus("all")} className={status === "all" ? "active" : ""}>Todas</button></div><select className="filter-select" value={eventFilter} onChange={(e) => setEventFilter(e.target.value)}><option value="all">Todos los eventos</option>{eventOptions.map(([id,title]) => <option key={id} value={id}>{title}</option>)}</select><label className="search-field"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar comprador, referencia…" /></label></div>
    {error && <div className="form-error table-error">{error}</div>}
    <div className="table-scroll"><table className="data-table"><thead><tr><th>Orden / comprador</th><th>Evento</th><th>Entradas</th><th>Pago</th><th>Estado</th><th>Acciones</th></tr></thead><tbody>
      {filtered.map((o) => <tr key={o.id}>
        <td><strong>{o.buyer_name}</strong>{o.tickets?.length ? <small>Asistentes: {o.tickets.map((ticket) => ticket.attendee_name).join(", ")}</small> : null}{o.buyer_email && <small>{o.buyer_email}</small>}{o.buyer_phone && <small>{o.buyer_phone}</small>}<small>{o.public_code} · {o.reference}</small></td>
        <td>{o.events?.title || "Evento"}<small>{o.events?.date ? eventDateLabel(o.events.date, "21:00") : ""}</small></td>
        <td><strong>{o.quantity}</strong><small>{formatUSD(Number(o.total_usd))}</small><small>{formatBs(Number(o.total_bs))}</small></td>
        <td><span className="method-chip">{o.payment_method.toUpperCase()}</span></td>
        <td><span className={`status-chip status-${o.status}`}>{o.status === "pending" ? "Pendiente" : o.status === "confirmed" ? "Confirmada" : "Rechazada"}</span></td>
        <td><div className="row-actions">{o.receipt_url ? <button title="Ver capture" className="icon-action" onClick={() => viewReceipt(o.id)} disabled={busy === o.id}><ExternalLink size={15}/></button> : <label className="icon-action upload-receipt-action" title="Subir capture"><UploadCloud size={15}/><input type="file" accept="image/jpeg,image/png,image/webp,application/pdf" onChange={(e)=>{const file=e.target.files?.[0];if(file)void uploadReceipt(o.id,file);e.currentTarget.value="";}}/></label>}{o.status === "pending" && <><button title="Confirmar" className="icon-action action-ok" onClick={() => verify(o.id,"confirmed")} disabled={busy === o.id}><Check size={16}/></button><button title="Rechazar" className="icon-action action-no" onClick={() => verify(o.id,"rejected")} disabled={busy === o.id}><X size={16}/></button></>}</div></td>
      </tr>)}
      {filtered.length === 0 && <tr><td colSpan={6} className="empty-row">No hay órdenes que coincidan con este filtro.</td></tr>}
    </tbody></table></div>
    <div className="table-foot">Mostrando {filtered.length} de {items.length} órdenes cargadas.</div>
  </div>;
}
