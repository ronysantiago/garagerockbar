import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

const schema = z.object({ orderId: z.string().uuid(), status: z.enum(["confirmed", "rejected"]) });
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user?.email) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  const supabase = createAdminSupabase();
  const { error } = await supabase.rpc("admin_verify_order", {
    p_order_id: parsed.data.orderId, p_new_status: parsed.data.status, p_verified_by: user.email,
  });
  if (error) return NextResponse.json({ error: error.message.includes("ORDER_ALREADY_PROCESSED") ? "Esta orden ya fue procesada." : error.message }, { status: 409 });
  return NextResponse.json({ ok: true });
}
