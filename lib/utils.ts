import type { EventRecord } from "@/lib/types";

export function formatUSD(value: number) {
  return new Intl.NumberFormat("es-VE", { style: "currency", currency: "USD", minimumFractionDigits: 2 }).format(Number(value || 0));
}

export function formatBs(value: number) {
  return new Intl.NumberFormat("es-VE", { style: "currency", currency: "VES", minimumFractionDigits: 2 }).format(Number(value || 0));
}

export function eventDateLabel(date: string, time: string, long = false) {
  const d = new Date(`${date}T12:00:00`);
  const day = new Intl.DateTimeFormat("es-VE", { weekday: long ? "long" : "short", day: "2-digit", month: long ? "long" : "short" }).format(d);
  const hhmm = String(time || "21:00").slice(0, 5);
  return `${day} · ${hhmm}`.toUpperCase();
}

export function eventPriceLabel(event: Pick<EventRecord, "price_usd" | "bcv_rate">) {
  if (!event.price_usd || event.price_usd <= 0) return "PRECIO POR CONFIGURAR";
  return formatUSD(Number(event.price_usd));
}

export function slugify(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim()
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70) || `evento-${Date.now()}`;
}

export function publicCode() {
  const bytes = new Uint8Array(7);
  crypto.getRandomValues(bytes);
  return `GRB-${Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("").slice(0, 10).toUpperCase()}`;
}

export function csvEscape(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replace(/"/g, '""')}"`;
}
