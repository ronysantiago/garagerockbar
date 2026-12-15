import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, Clock3, MapPin, Ticket } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { getPublicEvent, getGlobalSettings } from "@/lib/data";
import { eventDateLabel, formatBs, formatUSD } from "@/lib/utils";
import { INITIAL_BCV_RATE, INITIAL_PAYMENT_METHODS } from "@/lib/defaults";

type Props = { params: Promise<{ slug: string }> };
export const dynamic = "force-dynamic";
export default async function EventPage({ params }: Props) {
  const { slug } = await params;
  const [event, settings] = await Promise.all([getPublicEvent(slug), getGlobalSettings().catch(() => ({ global_bcv_rate: INITIAL_BCV_RATE, default_payment_methods: INITIAL_PAYMENT_METHODS }))]);
  if (!event) notFound();
  const rate = Number(event.bcv_rate || 0) > 0 ? Number(event.bcv_rate) : settings.global_bcv_rate;
  const price = Number(event.price_usd || 0);
  const bs = price > 0 && rate > 0 ? formatBs(price * rate) : null;
  return <><SiteHeader/><main className="event-detail wrap"><Link href="/#cartelera" className="back-link"><ArrowLeft size={15}/> Volver a cartelera</Link>
    <div className="event-detail-grid"><div className={`detail-poster ${event.flyer_url?"has-real-flyer":""}`}>{event.flyer_url ? <img src={event.flyer_url} alt={`Flyer de ${event.title}`}/> : <div className="detail-poster-placeholder"><span>GARAGE ROCK BAR PRESENTA</span><b>{event.title}</b><i>LIVE SHOW · 2026</i><small>MÚSICA EN VIVO</small></div>}</div>
      <div className="event-detail-copy"><span className="eyebrow">PRÓXIMA FUNCIÓN · GARAGE ROCK BAR</span><h1>{event.title}</h1><div className="detail-meta"><span><CalendarDays size={16}/>{eventDateLabel(event.date,event.time,true)}</span><span><Clock3 size={16}/>{String(event.time).slice(0,5)} H</span><span><MapPin size={16}/>Garage Rock Bar</span></div><p className="detail-description">{event.description || "Una noche de música en vivo en Garage Rock Bar. Prepárate para disfrutar de una función especial."}</p>
        {event.lineup && <div className="event-lineup"><span className="eyebrow">LINE-UP</span><p>{event.lineup}</p></div>}
        <div className="detail-price-card"><div><span className="eyebrow">PRECIO POR ENTRADA</span><strong>{price>0?formatUSD(price):"Por configurar"}</strong>{bs&&<small>{bs} · tasa {rate.toLocaleString("es-VE")} Bs/USD</small>}</div><span className="price-ticket"><Ticket size={23}/></span></div>
        {price>0 ? <Link href={`/checkout/${event.slug}`} className="button button-primary button-full"><Ticket size={16}/> Comprar entrada</Link> : <div className="form-warning">El precio de esta función todavía no ha sido publicado. La compra estará disponible cuando el establecimiento lo configure.</div>}
        <div className="detail-assurance"><span>01 · Compra en línea</span><span>02 · Adjunta tu pago</span><span>03 · Recibe tu código al confirmar</span></div>
      </div></div></main><SiteFooter/></>;
}
