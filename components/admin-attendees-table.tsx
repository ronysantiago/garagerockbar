"use client";
import { useMemo, useState } from "react";
import { Check, Search, UserCheck } from "lucide-react";
import type { AttendeeRow } from "@/lib/types";
import { formatBs, formatUSD } from "@/lib/utils";

export function AdminAttendeesTable({ attendees, eventId }: { attendees: AttendeeRow[]; eventId: string }) {
  const [items, setItems] = useState(attendees);
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const filtered = useMemo(() => items.filter((a) => [a.attendee_name,a.buyer_name,a.buyer_email,a.buyer_phone,a.code].join(" ").toLowerCase().includes(query.toLowerCase())), [items,query]);
  async function checkin(ticketId: string) {
    setBusy(ticketId); setError("");
    try {
      const response = await fetch("/api/admin/checkin", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ticketId }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo marcar el ingreso.");
      setItems((current) => current.map((a) => a.id === ticketId ? { ...a, checked_in: true, checked_in_at: new Date().toISOString() } : a));
    } catch (e) { setError(e instanceof Error ? e.message : "Error de check-in."); }
    finally { setBusy(null); }
  }
  const checked = items.filter((a) => a.checked_in).length;
  return <div className="table-panel">
    <div className="attendee-summary"><div><strong>{items.length}</strong><span>Entradas confirmadas</span></div><div><strong>{checked}</strong><span>Ya ingresaron</span></div><div><strong>{items.length-checked}</strong><span>Pendientes de ingreso</span></div></div>
    <div className="table-toolbar attendee-toolbar"><label className="search-field"><Search size={15}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Buscar nombre, correo, teléfono o código…" /></label><a className="button button-outline" href={`/api/admin/export?eventId=${eventId}`}>Exportar CSV</a></div>
    {error && <div className="form-error table-error">{error}</div>}
    <div className="table-scroll"><table className="data-table"><thead><tr><th>Asistente / código</th><th>Comprador</th><th>Contacto</th><th>Pago</th><th>Check-in</th><th>Puerta</th></tr></thead><tbody>
      {filtered.map((a) => <tr key={a.id} className={a.checked_in ? "checked-row" : ""}><td><strong>{a.attendee_name}</strong><small className="ticket-code">{a.code}</small></td><td>{a.buyer_name}</td><td><small>{a.buyer_email}</small><small>{a.buyer_phone}</small></td><td><span className="method-chip">{a.payment_method.toUpperCase()}</span><small>{formatUSD(Number(a.total_usd))} · {formatBs(Number(a.total_bs))}</small></td><td>{a.checked_in ? <span className="status-chip status-confirmed"><Check size={12}/> Ingresó</span> : <span className="status-chip status-pending">Pendiente</span>}</td><td>{a.checked_in ? <span className="checked-time">{a.checked_in_at ? new Date(a.checked_in_at).toLocaleTimeString("es-VE",{hour:"2-digit",minute:"2-digit"}) : "OK"}</span> : <button className="button button-checkin" onClick={() => checkin(a.id)} disabled={busy === a.id}><UserCheck size={15}/> Marcar ingresó</button>}</td></tr>)}
      {filtered.length === 0 && <tr><td colSpan={6} className="empty-row">No se encontraron asistentes.</td></tr>}
    </tbody></table></div>
    <div className="table-foot">{filtered.length} asistentes mostrados · {checked} check-ins realizados.</div>
  </div>;
}
