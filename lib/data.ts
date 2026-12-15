import { createPublicSupabase } from "@/lib/supabase/public";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { EventRecord, PaymentMethods } from "@/lib/types";
import { INITIAL_BCV_RATE, INITIAL_PAYMENT_METHODS } from "@/lib/defaults";

export function bogotaToday() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Bogota", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
}

export async function getUpcomingEvents(): Promise<EventRecord[]> {
  const supabase = createPublicSupabase();
  if (!supabase) return [];
  const { data, error } = await supabase.from("events").select("*").eq("status", "published")
    .gte("date", bogotaToday()).order("date", { ascending: true }).order("time", { ascending: true });
  if (error) return [];
  const events = (data || []) as EventRecord[];
  const { data: availability } = await supabase.from("event_availability").select("event_id,remaining_capacity");
  const remaining = new Map<string, number>((availability || []).map((row: { event_id: string; remaining_capacity: number }) => [row.event_id, Number(row.remaining_capacity)]));
  let globalRate = INITIAL_BCV_RATE;
  try {
    const admin = createAdminSupabase();
    const { data: setting } = await admin.from("settings").select("value").eq("key", "global_bcv_rate").maybeSingle();
    globalRate = Number(setting?.value || INITIAL_BCV_RATE);
  } catch { /* la cartelera puede seguir mostrándose aunque falte la clave de servidor */ }
  return events.map((event) => ({ ...event, bcv_rate: Number(event.bcv_rate || 0) > 0 ? Number(event.bcv_rate) : globalRate, remaining_capacity: remaining.get(event.id) ?? event.capacity }));
}

export async function getPublicEvent(slug: string): Promise<EventRecord | null> {
  const supabase = createPublicSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase.from("events").select("*").eq("slug", slug).eq("status", "published").maybeSingle();
  if (error || !data) return null;
  const event = data as EventRecord;
  const { data: availability } = await supabase.from("event_availability").select("remaining_capacity").eq("event_id", event.id).maybeSingle();
  return { ...event, remaining_capacity: Number(availability?.remaining_capacity ?? event.capacity) };
}

export async function getAdminEvents(): Promise<EventRecord[]> {
  const supabase = createAdminSupabase();
  const { data } = await supabase.from("events").select("*").order("date", { ascending: true });
  return (data || []) as EventRecord[];
}

export async function getAdminEvent(id: string): Promise<EventRecord | null> {
  const supabase = createAdminSupabase();
  const { data, error } = await supabase.from("events").select("*").eq("id", id).maybeSingle();
  if (error || !data) return null;
  return data as EventRecord;
}

export async function getPublicOrder(code: string) {
  const supabase = createAdminSupabase();
  const { data: order, error } = await supabase.from("orders")
    .select("id, public_code, status, created_at, payment_method, quantity, total_usd, total_bs, events(title, date, time)")
    .eq("public_code", code.toUpperCase()).maybeSingle();
  if (error || !order) return null;
  const { data: tickets } = await supabase.from("tickets").select("attendee_name, code, checked_in")
    .eq("order_id", order.id).order("created_at", { ascending: true });
  return { order, tickets: tickets || [] };
}

export async function getGlobalSettings() {
  const supabase = createAdminSupabase();
  const { data } = await supabase.from("settings").select("key,value").in("key", ["global_bcv_rate", "default_payment_methods"]);
  const result: { global_bcv_rate: number; default_payment_methods: PaymentMethods } = {
    global_bcv_rate: INITIAL_BCV_RATE,
    default_payment_methods: INITIAL_PAYMENT_METHODS,
  };
  for (const item of data || []) {
    if (item.key === "global_bcv_rate") result.global_bcv_rate = Number(item.value ?? 0);
    if (item.key === "default_payment_methods") result.default_payment_methods = (item.value || {}) as PaymentMethods;
  }
  return result;
}
