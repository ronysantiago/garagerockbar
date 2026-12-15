import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

const schema = z.object({ ticketId: z.string().uuid() });
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Ticket inválido." }, { status: 400 });
  const supabase = createAdminSupabase();
  const { data, error } = await supabase.rpc("admin_checkin_ticket", { p_ticket_id: parsed.data.ticketId });
  if (error) return NextResponse.json({ error: error.message }, { status: 409 });
  return NextResponse.json({ ok: true, changed: Boolean(data) });
}
