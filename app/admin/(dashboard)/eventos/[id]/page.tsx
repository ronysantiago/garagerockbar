import { notFound } from "next/navigation";
import { AdminEventForm } from "@/components/admin-event-form";
import { getAdminEvent } from "@/lib/data";

type Props = { params: Promise<{ id: string }> };
export const dynamic = "force-dynamic";

export default async function EditEventPage({ params }: Props) {
  const { id } = await params;
  const event = await getAdminEvent(id);
  if (!event) notFound();
  return <>
    <div className="admin-page-heading"><div><div className="eyebrow">CARTELERA</div><h1>Editar evento</h1><p>Actualiza título, fecha, precio, capacidad y flyer. La tasa y los datos de pago se administran en Configuración.</p></div></div>
    <AdminEventForm event={event} />
  </>;
}
