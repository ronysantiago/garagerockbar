import "dotenv/config";
import { createClient } from "@supabase/supabase-js";

async function main() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local");
  const supabase = createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  const events = [
    ["tributo-la-oreja-de-van-gogh", "Tributo La Oreja de Van Gogh", "2026-12-17"],
    ["entre-gaigas-y-guaco", "Entre Gaigas y Guaco", "2026-12-18"],
    ["tributo-linkin-park", "Tributo Linkin Park", "2026-12-19"],
    ["tributo-metallica", "Tributo Metallica", "2026-12-22"],
    ["tributo-pastor-lopez", "Tributo a Pastor López", "2026-12-26"],
  ] as const;
  const payload = events.map(([slug, title, date]) => ({
    slug, title, date, time: "21:00", price_usd: 0, capacity: 300, bcv_rate: 0,
    payment_methods: {}, status: "published", description: `Concierto en vivo: ${title}.`,
  }));
  const { error } = await supabase.from("events").upsert(payload, { onConflict: "slug", ignoreDuplicates: true });
  if (error) throw error;
  const { error: settingsError } = await supabase.from("settings").upsert([
    { key: "global_bcv_rate", value: 939.558 },
    { key: "default_payment_methods", value: {
      usdt: { address: "allexxiss@gmail.com", network: "Binance Pay" },
      bs: { bank: "Banco de Venezuela o Mercantil", account_type: "Pago móvil", account_number: "", rif: "15175576", holder: "", phone: "04147443538" },
    } },
  ], { onConflict: "key", ignoreDuplicates: true });
  if (settingsError) throw settingsError;
  console.log(`Seed revisado: ${payload.length} eventos procesados (los ya existentes se conservaron).`);
  console.log("La tasa inicial y los datos de pago fueron insertados si no existían. Define el precio de cada entrada en el panel.");
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
