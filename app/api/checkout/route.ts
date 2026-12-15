import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { publicCode } from "@/lib/utils";
import { bogotaToday } from "@/lib/data";
import { INITIAL_BCV_RATE } from "@/lib/defaults";

export const runtime = "nodejs";

const checkoutSchema = z.object({
  eventSlug: z.string().min(2),
  buyerName: z.string().min(3).max(140),
  buyerEmail: z.union([z.string().email().max(180), z.literal("")]).optional().default(""),
  buyerPhone: z.string().max(40).optional().default(""),
  quantity: z.coerce.number().int().min(1).max(10),
  method: z.enum(["usdt", "bs"]),
  reference: z.string().min(2).max(120),
  attendees: z.array(z.string().min(2).max(140)).min(1).max(10),
});

export async function POST(request: Request) {
  let receiptPath: string | null = null;
  try {
    const form = await request.formData();
    const rawAttendees = JSON.parse(String(form.get("attendees") || "[]"));
    const parsed = checkoutSchema.safeParse({
      eventSlug: form.get("eventSlug"), buyerName: form.get("buyerName"), buyerEmail: form.get("buyerEmail"),
      buyerPhone: form.get("buyerPhone"), quantity: form.get("quantity"), method: form.get("method"),
      reference: form.get("reference"), attendees: rawAttendees,
    });
    if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Revisa los datos de compra." }, { status: 400 });
    if (parsed.data.attendees.length !== parsed.data.quantity) return NextResponse.json({ error: "La cantidad de asistentes no coincide con las entradas." }, { status: 400 });
    const receipt = form.get("receipt");
    if (!(receipt instanceof File) || receipt.size === 0) return NextResponse.json({ error: "Debes adjuntar el capture del pago." }, { status: 400 });
    if (!["image/jpeg", "image/png", "image/webp"].includes(receipt.type)) return NextResponse.json({ error: "El capture debe ser JPG, PNG o WEBP." }, { status: 400 });
    if (receipt.size > 4 * 1024 * 1024) return NextResponse.json({ error: "El capture supera el límite de 4 MB." }, { status: 400 });

    const supabase = createAdminSupabase();
    const { data: event, error: eventError } = await supabase.from("events").select("*")
      .eq("slug", parsed.data.eventSlug).eq("status", "published").gte("date", bogotaToday()).maybeSingle();
    if (eventError || !event) return NextResponse.json({ error: "El evento no está disponible para compra." }, { status: 404 });
    if (Number(event.price_usd) <= 0) return NextResponse.json({ error: "El evento todavía no tiene precio configurado. Contacta al bar." }, { status: 409 });

    const { data: rateSetting } = await supabase.from("settings").select("value").eq("key", "global_bcv_rate").maybeSingle();
    const globalRate = Number(rateSetting?.value || INITIAL_BCV_RATE);
    const rate = Number(event.bcv_rate || 0) > 0 ? Number(event.bcv_rate) : globalRate;
    if (parsed.data.method === "bs" && rate <= 0) return NextResponse.json({ error: "La tasa BCV todavía no está configurada." }, { status: 409 });

    const extension = receipt.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    receiptPath = `checkout/${event.id}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("receipts").upload(receiptPath, await receipt.arrayBuffer(), { contentType: receipt.type, upsert: false });
    if (uploadError) return NextResponse.json({ error: `No se pudo guardar el capture: ${uploadError.message}` }, { status: 500 });

    const code = publicCode();
    const { data: orderId, error: orderError } = await supabase.rpc("create_checkout_order", {
      p_event_id: event.id,
      p_public_code: code,
      p_buyer_name: parsed.data.buyerName,
      p_buyer_email: parsed.data.buyerEmail || null,
      p_buyer_phone: parsed.data.buyerPhone || "",
      p_quantity: parsed.data.quantity,
      p_payment_method: parsed.data.method,
      p_reference: parsed.data.reference,
      p_receipt_url: receiptPath,
      p_attendees: parsed.data.attendees,
      p_bcv_rate_used: rate,
    });
    if (orderError || !orderId) {
      await supabase.storage.from("receipts").remove([receiptPath]);
      const raw = orderError?.message || "No se pudo registrar la orden.";
      const friendly = raw.includes("CAPACITY_EXCEEDED") ? "No hay cupos suficientes para esa cantidad." :
        raw.includes("PRICE_NOT_CONFIGURED") ? "El precio del evento todavía no está configurado." :
        raw.includes("BCV_RATE_NOT_CONFIGURED") ? "La tasa BCV todavía no está configurada." :
        raw.includes("EVENT_NOT_AVAILABLE") ? "El evento ya no está disponible." : raw;
      return NextResponse.json({ error: friendly }, { status: 409 });
    }
    return NextResponse.json({ ok: true, code, redirectTo: `/compra/${code}` });
  } catch (error) {
    if (receiptPath) {
      try { await createAdminSupabase().storage.from("receipts").remove([receiptPath]); } catch { /* limpieza secundaria */ }
    }
    return NextResponse.json({ error: error instanceof Error ? error.message : "Error inesperado al procesar la compra." }, { status: 500 });
  }
}
