import Papa from "papaparse";
import JSZip from "jszip";
import { createHash } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { slugify, publicCode } from "@/lib/utils";

type CsvRow = Record<string, string>;
type ImportSummary = { ordersCreated: number; ticketsCreated: number; receiptsUploaded: number; errors: string[] };

function clean(value: unknown) { return String(value ?? "").trim(); }
function numberValue(value: unknown) {
  const normalized = clean(value).replace(/\s/g, "").replace(/\$/g, "").replace(/,/g, ".");
  const n = Number(normalized);
  return Number.isFinite(n) && n >= 0 ? n : NaN;
}
function methodValue(value: string): "usdt" | "bs" | null {
  const v = value.toLowerCase().trim();
  if (["usdt", "binance", "tether"].includes(v)) return "usdt";
  if (["bs", "ves", "bolivares", "bolívares", "transferencia", "pago movil", "pago móvil"].includes(v)) return "bs";
  return null;
}
function baseName(value: string) { return value.replace(/\\/g, "/").split("/").pop()?.trim().toLowerCase() || ""; }
function receiptContentType(name: string) {
  const ext = name.split(".").pop()?.toLowerCase();
  if (ext === "jpg" || ext === "jpeg") return "image/jpeg";
  if (ext === "png") return "image/png";
  if (ext === "webp") return "image/webp";
  if (ext === "pdf") return "application/pdf";
  return null;
}

export async function importSales(args: {
  supabase: SupabaseClient;
  csvText: string;
  zipBuffer?: Buffer | null;
  globalRate?: number;
}): Promise<ImportSummary> {
  const summary: ImportSummary = { ordersCreated: 0, ticketsCreated: 0, receiptsUploaded: 0, errors: [] };
  const parsed = Papa.parse<CsvRow>(args.csvText.replace(/^\uFEFF/, ""), { header: true, skipEmptyLines: true, transformHeader: (h) => h.trim().toLowerCase() });
  if (parsed.errors.length) summary.errors.push(...parsed.errors.map((e) => `CSV: ${e.message} (fila ${e.row ?? "?"})`));
  const rows = parsed.data.filter((r) => Object.values(r).some((v) => clean(v)));
  const { data: eventRows, error: eventError } = await args.supabase.from("events").select("id,slug,title,date,time,price_usd,capacity,bcv_rate,payment_methods,status");
  if (eventError) throw new Error(`No se pudieron consultar los eventos: ${eventError.message}`);
  const eventCache = new Map<string, { id: string; bcv_rate: number; title: string }>();
  for (const event of eventRows || []) {
    eventCache.set(slugify(event.slug), { id: event.id, bcv_rate: Number(event.bcv_rate || 0), title: event.title });
    eventCache.set(slugify(event.title), { id: event.id, bcv_rate: Number(event.bcv_rate || 0), title: event.title });
  }

  let zip: JSZip | null = null;
  if (args.zipBuffer?.length) zip = await JSZip.loadAsync(args.zipBuffer);
  const zipFiles = zip ? Object.values(zip.files).filter((f) => !f.dir) : [];

  for (let i = 0; i < rows.length; i++) {
    const rowNo = i + 2;
    const row = rows[i];
    let uploadedPath: string | null = null;
    try {
      const eventName = clean(row.evento);
      const buyer = clean(row.comprador);
      const email = clean(row.email);
      const phone = clean(row.telefono);
      const paymentMethod = methodValue(clean(row.metodo_pago));
      const reference = clean(row.referencia) || "IMPORTACIÓN MANUAL";
      const totalUsd = numberValue(row.monto_usd);
      const attendees = clean(row.asistentes).split(";").map((x) => x.trim()).filter(Boolean);
      if (!eventName || !buyer || !paymentMethod || !Number.isFinite(totalUsd) || totalUsd <= 0 || attendees.length === 0) {
        throw new Error("faltan evento/comprador/asistentes, método no reconocido o monto_usd inválido");
      }
      if (attendees.length > 1000) throw new Error("la fila supera el máximo de 1000 asistentes");

      const key = slugify(eventName);
      let event = eventCache.get(key);
      if (!event) {
        const globalRate = Number(args.globalRate || 0);
        const eventSlug = key;
        const { data: created, error: createError } = await args.supabase.from("events").insert({
          slug: eventSlug,
          title: eventName,
          description: "Evento incorporado mediante importación de ventas manuales.",
          date: new Date().toISOString().slice(0, 10),
          time: "21:00",
          price_usd: Number((totalUsd / attendees.length).toFixed(2)),
          capacity: 10000,
          bcv_rate: globalRate,
          payment_methods: {},
          status: "published",
        }).select("id,bcv_rate,title").single();
        if (createError || !created) throw new Error(`no se pudo crear el evento: ${createError?.message || "sin respuesta"}`);
        event = { id: created.id, bcv_rate: Number(created.bcv_rate || 0), title: created.title };
        eventCache.set(key, event);
      }

      const rate = event.bcv_rate > 0 ? event.bcv_rate : Number(args.globalRate || 0);
      const captureName = baseName(clean(row.archivo_captura));
      if (captureName && zip) {
        const zipped = zipFiles.find((f) => baseName(f.name) === captureName);
        if (zipped) {
          const type = receiptContentType(captureName);
          if (!type) throw new Error(`formato de captura no permitido: ${captureName}`);
          const buffer = await zipped.async("nodebuffer");
          if (buffer.length > 4 * 1024 * 1024) throw new Error(`captura supera 4 MB: ${captureName}`);
          const digest = createHash("sha256").update(buffer).digest("hex").slice(0, 12);
          uploadedPath = `importaciones/${event.id}/${Date.now()}-${digest}-${captureName.replace(/[^a-zA-Z0-9._-]/g, "_")}`;
          const { error: uploadError } = await args.supabase.storage.from("receipts").upload(uploadedPath, buffer, { contentType: type, upsert: false });
          if (uploadError) throw new Error(`no se pudo subir ${captureName}: ${uploadError.message}`);
        }
      }

      const { data: orderId, error: rpcError } = await args.supabase.rpc("admin_import_order", {
        p_event_id: event.id,
        p_public_code: publicCode(),
        p_buyer_name: buyer,
        p_buyer_email: email,
        p_buyer_phone: phone,
        p_quantity: attendees.length,
        p_total_usd: totalUsd,
        p_bcv_rate_used: rate,
        p_payment_method: paymentMethod,
        p_reference: reference,
        p_receipt_url: uploadedPath,
        p_attendees: attendees,
      });
      if (rpcError || !orderId) {
        if (uploadedPath) await args.supabase.storage.from("receipts").remove([uploadedPath]);
        throw new Error(rpcError?.message || "no se pudo crear la orden");
      }
      summary.ordersCreated++;
      summary.ticketsCreated += attendees.length;
      if (uploadedPath) summary.receiptsUploaded++;
    } catch (error) {
      if (uploadedPath) await args.supabase.storage.from("receipts").remove([uploadedPath]);
      summary.errors.push(`Fila ${rowNo}: ${error instanceof Error ? error.message : "error desconocido"}`);
    }
  }
  return summary;
}
