import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";


export const runtime = "nodejs";
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  try {
    const form = await request.formData();
    const orderId = String(form.get("orderId") || "");
    const receipt = form.get("receipt");
    if (!/^[0-9a-f-]{36}$/i.test(orderId)) return NextResponse.json({ error: "Orden inválida." }, { status: 400 });
    if (!(receipt instanceof File) || receipt.size === 0) return NextResponse.json({ error: "Selecciona un capture." }, { status: 400 });
    if (!["image/jpeg", "image/png", "image/webp", "application/pdf"].includes(receipt.type)) return NextResponse.json({ error: "Formato no permitido." }, { status: 400 });
    if (receipt.size > 4 * 1024 * 1024) return NextResponse.json({ error: "El archivo supera 4 MB." }, { status: 400 });
    const supabase = createAdminSupabase();
    const { data: order, error: orderError } = await supabase.from("orders").select("id,receipt_url").eq("id", orderId).maybeSingle();
    if (orderError || !order) return NextResponse.json({ error: "No se encontró la orden." }, { status: 404 });
    const extension = receipt.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "bin";
    const path = `admin/${orderId}/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("receipts").upload(path, await receipt.arrayBuffer(), { contentType: receipt.type, upsert: false });
    if (uploadError) return NextResponse.json({ error: uploadError.message }, { status: 500 });
    const { error: updateError } = await supabase.from("orders").update({ receipt_url: path }).eq("id", orderId);
    if (updateError) { await supabase.storage.from("receipts").remove([path]); return NextResponse.json({ error: updateError.message }, { status: 500 }); }
    if (order.receipt_url) await supabase.storage.from("receipts").remove([order.receipt_url]);
    return NextResponse.json({ ok: true, receiptPath: path });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo subir el capture." }, { status: 500 });
  }
}

export async function GET(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("orderId");
  if (!orderId) return NextResponse.json({ error: "Falta el identificador de la orden." }, { status: 400 });
  const supabase = createAdminSupabase();
  const { data: order, error } = await supabase.from("orders").select("receipt_url").eq("id", orderId).maybeSingle();
  if (error || !order?.receipt_url) return NextResponse.json({ error: "La orden no tiene capture." }, { status: 404 });
  const { data, error: signedError } = await supabase.storage.from("receipts").createSignedUrl(order.receipt_url, 120);
  if (signedError || !data?.signedUrl) return NextResponse.json({ error: "No se pudo generar el enlace seguro." }, { status: 500 });
  return NextResponse.json({ url: data.signedUrl });
}
