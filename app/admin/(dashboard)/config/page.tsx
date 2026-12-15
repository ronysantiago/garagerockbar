import { getGlobalSettings } from "@/lib/data";
import { SettingsForm } from "@/components/settings-form";

export const dynamic="force-dynamic";
export default async function AdminConfigPage(){const settings=await getGlobalSettings();return <><div className="admin-page-heading"><div><div className="eyebrow">PREFERENCIAS DEL NEGOCIO</div><h1>Configuración</h1><p>Actualiza la tasa diaria del dólar y los datos bancarios que verá el cliente al comprar.</p></div></div><SettingsForm initialRate={settings.global_bcv_rate} initialMethods={settings.default_payment_methods}/></>;}
