import { createPublicSupabase } from "@/lib/supabase/public";
import { createAdminSupabase } from "@/lib/supabase/admin";
import type { EventRecord, PaymentMethods } from "@/lib/types";
import { INITIAL_BCV_RATE, INITIAL_PAYMENT_METHODS } from "@/lib/defaults";

// ======================================================
// TIPOS PARA LA CONSULTA PÚBLICA DE ÓRDENES
// ======================================================

type PublicOrderEvent = {
  title: string;
  date: string;
  time: string;
};

type PublicOrderRecord = {
  id: string;
  public_code: string;
  status: string;
  created_at: string;
  payment_method: string;
  quantity: number;
  total_usd: number;
  total_bs: number;
  events: PublicOrderEvent | PublicOrderEvent[] | null;
};

type PublicTicketRecord = {
  attendee_name: string;
  code: string;
  checked_in: boolean;
};

type PublicOrderResult = {
  order: PublicOrderRecord;
  tickets: PublicTicketRecord[];
};

// ======================================================
// FECHA ACTUAL DE BOGOTÁ
// ======================================================

export function bogotaToday() {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Bogota",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

// ======================================================
// EVENTOS PÚBLICOS
// ======================================================

export async function getUpcomingEvents(): Promise<EventRecord[]> {
  const supabase = createPublicSupabase();

  if (!supabase) return [];

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("status", "published")
    .gte("date", bogotaToday())
    .order("date", { ascending: true })
    .order("time", { ascending: true });

  if (error) return [];

  const events = (data || []) as EventRecord[];

  const { data: availability } = await supabase
    .from("event_availability")
    .select("event_id,remaining_capacity");

  const remaining = new Map<string, number>(
    (availability || []).map(
      (row: {
        event_id: string;
        remaining_capacity: number;
      }) => [
        row.event_id,
        Number(row.remaining_capacity),
      ]
    )
  );

  let globalRate = INITIAL_BCV_RATE;

  try {
    const admin = createAdminSupabase();

    const { data: setting } = await admin
      .from("settings")
      .select("value")
      .eq("key", "global_bcv_rate")
      .maybeSingle();

    globalRate = Number(setting?.value || INITIAL_BCV_RATE);
  } catch {
    // La cartelera puede mostrarse aunque falte
    // la clave de servidor.
  }

  return events.map((event) => ({
    ...event,
    bcv_rate:
      Number(event.bcv_rate || 0) > 0
        ? Number(event.bcv_rate)
        : globalRate,
    remaining_capacity:
      remaining.get(event.id) ?? event.capacity,
  }));
}

// ======================================================
// DETALLE DE EVENTO PÚBLICO
// ======================================================

export async function getPublicEvent(
  slug: string
): Promise<EventRecord | null> {
  const supabase = createPublicSupabase();

  if (!supabase) return null;

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("slug", slug)
    .eq("status", "published")
    .maybeSingle();

  if (error || !data) return null;

  const event = data as EventRecord;

  const { data: availability } = await supabase
    .from("event_availability")
    .select("remaining_capacity")
    .eq("event_id", event.id)
    .maybeSingle();

  return {
    ...event,
    remaining_capacity: Number(
      availability?.remaining_capacity ?? event.capacity
    ),
  };
}

// ======================================================
// EVENTOS DEL ADMINISTRADOR
// ======================================================

export async function getAdminEvents(): Promise<EventRecord[]> {
  const supabase = createAdminSupabase();

  const { data } = await supabase
    .from("events")
    .select("*")
    .order("date", { ascending: true });

  return (data || []) as EventRecord[];
}

// ======================================================
// EVENTO INDIVIDUAL DEL ADMINISTRADOR
// ======================================================

export async function getAdminEvent(
  id: string
): Promise<EventRecord | null> {
  const supabase = createAdminSupabase();

  const { data, error } = await supabase
    .from("events")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error || !data) return null;

  return data as EventRecord;
}

// ======================================================
// CONSULTA PÚBLICA DE UNA ORDEN DE COMPRA
// ======================================================

export async function getPublicOrder(
  code: string
): Promise<PublicOrderResult | null> {
  const supabase = createAdminSupabase();

  const { data: orderData, error } = await supabase
    .from("orders")
    .select(`
      id,
      public_code,
      status,
      created_at,
      payment_method,
      quantity,
      total_usd,
      total_bs,
      events (
        title,
        date,
        time
      )
    `)
    .eq("public_code", code.toUpperCase())
    .maybeSingle();

  if (error || !orderData) {
    return null;
  }

  // Declaramos explícitamente el tipo de la orden.
  // Esto evita que TypeScript omita quantity
  // en la inferencia de la respuesta de Supabase.

  const order = orderData as unknown as PublicOrderRecord;

  // Recuperar las entradas individuales de la orden.

  const { data: ticketData, error: ticketError } =
    await supabase
      .from("tickets")
      .select("attendee_name, code, checked_in")
      .eq("order_id", order.id)
      .order("created_at", { ascending: true });

  if (ticketError) {
    return {
      order,
      tickets: [],
    };
  }

  const tickets = (ticketData || []) as PublicTicketRecord[];

  return {
    order,
    tickets,
  };
}

// ======================================================
// CONFIGURACIÓN GLOBAL
// ======================================================

export async function getGlobalSettings() {
  const supabase = createAdminSupabase();

  const { data } = await supabase
    .from("settings")
    .select("key,value")
    .in("key", [
      "global_bcv_rate",
      "default_payment_methods",
    ]);

  const result: {
    global_bcv_rate: number;
    default_payment_methods: PaymentMethods;
  } = {
    global_bcv_rate: INITIAL_BCV_RATE,
    default_payment_methods: INITIAL_PAYMENT_METHODS,
  };

  for (const item of data || []) {
    if (item.key === "global_bcv_rate") {
      result.global_bcv_rate = Number(item.value ?? 0);
    }

    if (item.key === "default_payment_methods") {
      result.default_payment_methods =
        (item.value || {}) as PaymentMethods;
    }
  }

  return result;
}
