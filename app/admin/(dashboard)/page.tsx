import Link from "next/link";
import { ArrowRight, CalendarDays, CircleDollarSign, ClipboardList, Ticket } from "lucide-react";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { formatUSD } from "@/lib/utils";

export const dynamic = "force-dynamic";
export default async function AdminDashboardPage() {
  const supabase = createAdminSupabase();
  const [events, stats, pending] = await Promise.all([
    supabase.from("events").select("id", { count: "exact", head: true }).eq("status", "published"),
    supabase.from("admin_order_stats").select("confirmed_tickets,confirmed_revenue").single(),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("status", "pending"),
  ]);
  const sold = Number(stats.data?.confirmed_tickets || 0);
  const revenue = Number(stats.data?.confirmed_revenue || 0);
  const cards = [
    { label: "Eventos registrados", value: String(events.count || 0), note: "Funciones en cartelera", icon: CalendarDays },
    { label: "Entradas confirmadas", value: String(sold), note: "Ventas verificadas", icon: Ticket },
    { label: "Recaudación confirmada", value: formatUSD(revenue), note: "Total en USD", icon: CircleDollarSign },
    { label: "Pagos pendientes", value: String(pending.count || 0), note: "Requieren verificación", icon: ClipboardList, alert: (pending.count || 0) > 0 },
  ];
  return <><div className="admin-page-heading"><div><div className="eyebrow">VISTA GENERAL</div><h1>Resumen</h1><p>Actividad y estado de las ventas de Garage Rock Bar.</p></div><Link href="/admin/eventos" className="button button-primary">Gestionar eventos <ArrowRight size={15}/></Link></div>
    <div className="stat-grid">{cards.map(({label,value,note,icon:Icon,alert})=><div className={`stat-card ${alert?"stat-alert":""}`} key={label}><span className="stat-icon"><Icon size={18}/></span><span className="stat-label">{label}</span><strong>{value}</strong><small>{note}</small></div>)}</div>
    <div className="dashboard-lower"><section className="admin-panel"><div className="panel-heading"><div><span className="eyebrow">OPERACIÓN</span><h2>Accesos rápidos</h2></div></div><div className="quick-links"><Link href="/admin/ordenes"><span className="quick-icon"><ClipboardList/></span><span><b>Verificar pagos</b><small>Revisar captures y confirmar órdenes.</small></span><ArrowRight/></Link><Link href="/admin/importar"><span className="quick-icon"><Ticket/></span><span><b>Importar ventas anteriores</b><small>Cargar las ventas manuales ya realizadas.</small></span><ArrowRight/></Link><Link href="/admin/eventos"><span className="quick-icon"><CalendarDays/></span><span><b>Configurar cartelera</b><small>Actualizar fechas, precios y flyers.</small></span><ArrowRight/></Link></div></section><section className="admin-panel dashboard-note"><span className="eyebrow">ESTADO DEL SISTEMA</span><h2>Control de acceso y caja</h2><p>Las órdenes pendientes reservan cupos. Al confirmar el pago se habilitan los tickets; al rechazarlo, el cupo vuelve a estar disponible.</p><p>Los comprobantes permanecen en almacenamiento privado y solo se abren desde el panel con enlaces temporales.</p></section></div>
  </>;
}
