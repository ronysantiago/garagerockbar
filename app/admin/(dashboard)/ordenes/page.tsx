import { createAdminSupabase } from "@/lib/supabase/admin";
import { AdminOrdersTable } from "@/components/admin-orders-table";
import type { OrderRecord } from "@/lib/types";

export const dynamic="force-dynamic";
export default async function AdminOrdersPage(){const supabase=createAdminSupabase();const {data,error}=await supabase.from("orders").select("*,events(title,slug,date),tickets(attendee_name)").order("created_at",{ascending:false}).limit(1000);if(error)console.error(error.message);const orders=(data||[]) as unknown as OrderRecord[];return <><div className="admin-page-heading"><div><div className="eyebrow">VENTAS Y VALIDACIÓN</div><h1>Órdenes</h1><p>Revisa los comprobantes y confirma o rechaza los pagos recibidos.</p></div></div><AdminOrdersTable orders={orders}/></>;}
