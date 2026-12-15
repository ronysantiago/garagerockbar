import "dotenv/config";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";
import { importSales } from "../lib/import-sales";
import { INITIAL_BCV_RATE } from "../lib/defaults";

function arg(name: string) {
  const entry = process.argv.find((x) => x.startsWith(`--${name}=`));
  return entry?.slice(name.length + 3);
}

async function main() {
  const csvPath = arg("csv");
  const zipPath = arg("zip");
  if (!csvPath) throw new Error("Uso: npm run import -- --csv=./ventas.csv [--zip=./captures.zip]");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) throw new Error("Configura NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en .env.local");
  const csvText = await readFile(csvPath, "utf8");
  const zipBuffer = zipPath ? await readFile(zipPath) : null;
  const supabase = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: rateSetting } = await supabase.from("settings").select("value").eq("key", "global_bcv_rate").maybeSingle();
  const result = await importSales({ supabase, csvText, zipBuffer, globalRate: Number(rateSetting?.value || INITIAL_BCV_RATE) });
  console.log(JSON.stringify(result, null, 2));
  if (result.errors.length) process.exitCode = 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
