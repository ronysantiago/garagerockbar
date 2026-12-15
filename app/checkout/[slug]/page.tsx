import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { CheckoutForm } from "@/components/checkout-form";
import { getPublicEvent, getGlobalSettings } from "@/lib/data";
import { eventDateLabel } from "@/lib/utils";
import { INITIAL_BCV_RATE, INITIAL_PAYMENT_METHODS } from "@/lib/defaults";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export default async function CheckoutPage({ params }: Props) {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getPublicEvent(slug), getGlobalSettings().catch(() => ({ global_bcv_rate: INITIAL_BCV_RATE, default_payment_methods: INITIAL_PAYMENT_METHODS }))]);
  if (!event) notFound();
  return <><SiteHeader/><main className="checkout-page wrap"><Link href={`/eventos/${event.slug}`} className="back-link"><ArrowLeft size={15}/> Volver al evento</Link>
    <div className="checkout-heading"><div className="eyebrow">GARAGE ROCK BAR · CHECKOUT</div><h1>RESERVA TU<br/><em>ENTRADA.</em></h1><p>{event.title} · {eventDateLabel(event.date,event.time,true)}</p></div>
    <div className="checkout-layout"><div className="checkout-main"><CheckoutForm event={event} globalRate={settings.global_bcv_rate} defaultMethods={settings.default_payment_methods}/></div><aside className="checkout-aside"><div className="checkout-aside-card"><span className="eyebrow">TU FUNCIÓN</span><h3>{event.title}</h3><p>{eventDateLabel(event.date,event.time,true)}</p>{event.flyer_url&&<img src={event.flyer_url} alt="Flyer del evento"/>}<div className="aside-security"><ShieldCheck size={20}/><span><b>Compra segura</b><small>Los datos del pago se almacenan en un espacio privado. El equipo revisa y confirma cada transacción.</small></span></div></div></aside></div>
  </main><SiteFooter/></>;
}
