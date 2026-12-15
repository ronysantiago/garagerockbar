import { AdminEventForm } from "@/components/admin-event-form";

export const dynamic = "force-dynamic";
export default function NewEventPage(){
  return <><div className="admin-page-heading"><div><div className="eyebrow">CARTELERA</div><h1>Crear evento</h1><p>Completa la información de la próxima función.</p></div></div><AdminEventForm /></>;
}
