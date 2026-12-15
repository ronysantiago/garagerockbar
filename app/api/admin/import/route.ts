import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { INITIAL_BCV_RATE } from "@/lib/defaults";
import { importSales } from "@/lib/import-sales";

export const runtime = "nodejs";
export const maxDuration = 60;
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  let zipPath: string | null = null;
  const supabase = createAdminSupabase();
  try {
    const form = await request.formData();
    const csv = form.get("csv");
    const submittedZipPath = String(form.get("zipPath") || "").trim();
    if (!(csv instanceof File) || csv.size === 0) return NextResponse.json({ error: "Selecciona el archivo CSV." }, { status: 400 });
    if (csv.size > 2 * 1024 * 1024) return NextResponse.json({ error: "El CSV supera 2 MB." }, { status: 400 });
    if (submittedZipPath) {
      if (!submittedZipPath.startsWith(`tmp/${user.id}/`) || !submittedZipPath.endsWith(".zip")) {
        return NextResponse.json({ error: "La carga ZIP no pertenece a esta sesión administrativa." }, { status: 400 });
      }
      zipPath = submittedZipPath;
    }
    const { data: rateSetting } = await supabase.from("settings").select("value").eq("key", "global_bcv_rate").maybeSingle();
    let zipBuffer: Buffer | null = null;
    if (zipPath) {
      const { data: zipFile, error: downloadError } = await supabase.storage.from("imports").download(zipPath);
      if (downloadError || !zipFile) throw new Error(`No se pudo leer el ZIP: ${downloadError?.message || "archivo no encontrado"}`);
      zipBuffer = Buffer.from(await zipFile.arrayBuffer());
    }
    const result = await importSales({ supabase, csvText: await csv.text(), zipBuffer, globalRate: Number(rateSetting?.value || INITIAL_BCV_RATE) });
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Error al importar las ventas." }, { status: 500 });
  } finally {
    if (zipPath) await supabase.storage.from("imports").remove([zipPath]);
  }
}
