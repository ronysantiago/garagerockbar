import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";
const schema = z.object({ fileName: z.string().min(1).max(180), size: z.number().int().positive().max(100 * 1024 * 1024) });
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ZIP inválido o superior a 100 MB." }, { status: 400 });
  if (!parsed.data.fileName.toLowerCase().endsWith(".zip")) return NextResponse.json({ error: "El archivo de comprobantes debe ser ZIP." }, { status: 400 });
  const supabase = createAdminSupabase();
  const path = `tmp/${user.id}/${crypto.randomUUID()}.zip`;
  const { data, error } = await supabase.storage.from("imports").createSignedUploadUrl(path, { upsert: false });
  if (error || !data?.token) return NextResponse.json({ error: error?.message || "No se pudo crear la carga temporal." }, { status: 500 });
  return NextResponse.json({ path, token: data.token });
}
