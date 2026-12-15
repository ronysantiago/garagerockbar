"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Save, UploadCloud, ArrowLeft } from "lucide-react";
import type { EventRecord } from "@/lib/types";
import { slugify } from "@/lib/utils";

export function AdminEventForm({ event }: { event?: EventRecord }) {
  const [title, setTitle] = useState(event?.title || "");
  const [slug, setSlug] = useState(event?.slug || "");
  const [slugEdited, setSlugEdited] = useState(Boolean(event?.slug));
  const [description, setDescription] = useState(event?.description || "");
  const [lineup, setLineup] = useState(event?.lineup || "");
  const [date, setDate] = useState(event?.date || "2026-12-17");
  const [time, setTime] = useState(String(event?.time || "21:00").slice(0,5));
  const [price, setPrice] = useState(String(event?.price_usd ?? 0));
  const [capacity, setCapacity] = useState(String(event?.capacity ?? 300));
  const [rate, setRate] = useState(String(Number(event?.bcv_rate || 0) > 0 ? event?.bcv_rate : 0));
  const [status, setStatus] = useState(event?.status || "published");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError("");
    const form = new FormData(e.currentTarget);
    try {
      const response = await fetch(event ? `/api/admin/events/${event.id}` : "/api/admin/events", { method: event ? "PATCH" : "POST", body: form });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "No se pudo guardar el evento.");
      window.location.assign("/admin/eventos");
    } catch (err) { setError(err instanceof Error ? err.message : "Error al guardar."); }
    finally { setBusy(false); }
  }

  return (
    <form className="admin-form" onSubmit={submit}>
      <div className="form-heading"><Link href="/admin/eventos" className="back-link"><ArrowLeft size={15} /> Eventos</Link><span className="eyebrow">{event ? "EDITAR FUNCIÓN" : "NUEVA FUNCIÓN"}</span></div>
      <div className="form-grid">
        <label className="field-wide">Título del evento<input name="title" required minLength={3} value={title} onChange={(e) => { setTitle(e.target.value); if (!slugEdited) setSlug(slugify(e.target.value)); }} placeholder="Ej. Tributo a…" /></label>
        <label>Slug / URL<input name="slug" required pattern="[a-z0-9]+(-[a-z0-9]+)*" value={slug} onChange={(e) => { setSlug(e.target.value); setSlugEdited(true); }} /></label>
        <label>Estado<select name="status" value={status} onChange={(e) => setStatus(e.target.value as "published" | "draft")}><option value="published">Publicado</option><option value="draft">Borrador</option></select></label>
        <label>Fecha<input name="date" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Hora<input name="time" type="time" required value={time} onChange={(e) => setTime(e.target.value)} /></label>
        <label>Precio por entrada (USD)<input name="price_usd" type="number" min="0" step="0.01" required value={price} onChange={(e) => setPrice(e.target.value)} /></label>
        <label>Cupo máximo<input name="capacity" type="number" min="0" step="1" required value={capacity} onChange={(e) => setCapacity(e.target.value)} /></label>
        <label>Tasa BCV propia (0 = tasa diaria global)<input name="bcv_rate" type="number" min="0" step="0.001" required value={rate} onChange={(e) => setRate(e.target.value)} /><small>Deja 0 para que el evento use la tasa diaria de Configuración.</small></label>
        <label className="field-wide">Descripción<textarea name="description" rows={4} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Descripción, repertorio, información del evento…" /></label>
        <label className="field-wide">Line-up (opcional)<input name="lineup" value={lineup} onChange={(e) => setLineup(e.target.value)} placeholder="Artista principal · Invitados · DJ" /></label>
        <label className="field-wide upload-field"><span><UploadCloud size={17} /> Flyer (JPG, PNG, WEBP o SVG; máximo 4 MB)</span><input name="flyer" type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" />{event?.flyer_url && <small>El evento ya tiene un flyer. Subir otro lo reemplazará visualmente.</small>}</label>
      </div>
      {error && <div className="form-error">{error}</div>}
      <div className="form-actions"><Link href="/admin/eventos" className="button button-quiet">Cancelar</Link><button className="button button-primary" disabled={busy}><Save size={16} /> {busy ? "Guardando…" : "Guardar evento"}</button></div>
    </form>
  );
}
