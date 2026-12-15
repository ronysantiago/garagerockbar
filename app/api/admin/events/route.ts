import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { saveEventFromForm } from "@/lib/admin-event-form";

export const runtime = "nodejs";
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  try {
    const event = await saveEventFromForm(request);
    return NextResponse.json({ ok: true, event });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo crear el evento." }, { status: 400 });
  }
}
