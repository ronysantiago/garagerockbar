import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminUser } from "@/lib/auth";
import { createAdminSupabase } from "@/lib/supabase/admin";

const schema = z.object({
  global_bcv_rate: z.number().min(0.001).max(1000000000),
  default_payment_methods: z.object({
    usdt: z.object({ address: z.string().max(180), network: z.string().max(40) }),
    bs: z.object({ bank: z.string().max(100), account_type: z.string().max(60), account_number: z.string().max(80), rif: z.string().max(40), holder: z.string().max(140), phone: z.string().max(40) }),
  }),
});
export async function POST(request: Request) {
  const user = await getAdminUser();
  if (!user) return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message || "Datos inválidos." }, { status: 400 });
  const supabase = createAdminSupabase();
  const entries = [
    { key: "global_bcv_rate", value: parsed.data.global_bcv_rate },
    { key: "default_payment_methods", value: parsed.data.default_payment_methods },
  ];
  const { error } = await supabase.from("settings").upsert(entries, { onConflict: "key" });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
