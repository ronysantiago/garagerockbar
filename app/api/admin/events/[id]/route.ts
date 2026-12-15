import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/auth";
import { saveEventFromForm } from "@/lib/admin-event-form";

export const runtime = "nodejs";
type Context = { params: Promise<{ id: string }> };
export async function PATCH(request: Request, context: Context) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  try {
    const { id } = await context.params;
    const event = await saveEventFromForm(request, id);
    return NextResponse.json({ ok: true, event });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "No se pudo actualizar el evento." }, { status: 400 });
  }
}
