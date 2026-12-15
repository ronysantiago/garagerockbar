import { z } from "zod";
import { createAdminSupabase } from "@/lib/supabase/admin";

const eventSchema = z.object({
  slug: z.string().min(3).max(80).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().min(3).max(140),
  description: z.string().max(5000).default(""),
  lineup: z.string().max(1000).default(""),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  price_usd: z.number().min(0).max(1000000),
  capacity: z.number().int().min(0).max(1000000),
  bcv_rate: z.number().min(0).max(1000000000),
  status: z.enum(["draft", "published"]),
});

export async function saveEventFromForm(request: Request, id?: string) {
  const form = await request.formData();
  const parsed = eventSchema.safeParse({
    slug: form.get("slug"), title: form.get("title"), description: form.get("description") || "", lineup: form.get("lineup") || "",
    date: form.get("date"), time: form.get("time"), price_usd: Number(form.get("price_usd")),
    capacity: Number(form.get("capacity")), bcv_rate: Number(form.get("bcv_rate")),
    status: form.get("status"),
  });
  if (!parsed.success) throw new Error(parsed.error.issues[0]?.message || "Revisa los campos del evento.");
  const supabase = createAdminSupabase();
  let flyerUrl: string | undefined;
  const file = form.get("flyer");
  if (file instanceof File && file.size > 0) {
    if (!file.type.startsWith("image/") || !["image/jpeg", "image/png", "image/webp", "image/svg+xml"].includes(file.type)) {
      throw new Error("El flyer debe ser JPG, PNG, WEBP o SVG.");
    }
    if (file.size > 4 * 1024 * 1024) throw new Error("El flyer supera el límite de 4 MB.");
    const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
    const path = `eventos/${crypto.randomUUID()}.${extension}`;
    const { error: uploadError } = await supabase.storage.from("flyers").upload(path, await file.arrayBuffer(), { contentType: file.type, upsert: false });
    if (uploadError) throw new Error(`No se pudo subir el flyer: ${uploadError.message}`);
    const { data } = supabase.storage.from("flyers").getPublicUrl(path);
    flyerUrl = data.publicUrl;
  }
  const payload = { ...parsed.data, payment_methods: {}, ...(flyerUrl ? { flyer_url: flyerUrl } : {}) };
  if (id) {
    const { data, error } = await supabase.from("events").update(payload).eq("id", id).select("*").single();
    if (error) throw new Error(error.message);
    return data;
  }
  const { data, error } = await supabase.from("events").insert(payload).select("*").single();
  if (error) throw new Error(error.message);
  return data;
}
