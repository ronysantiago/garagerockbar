import Link from "next/link";
import { ArrowUpRight, CalendarDays, Clock3, Ticket } from "lucide-react";
import type { EventRecord } from "@/lib/types";
import { eventDateLabel, eventPriceLabel, formatBs } from "@/lib/utils";

const art: Record<string, string> = {
  linkin: "poster-linkin",
  metallica: "poster-metal",
  oreja: "poster-oreja",
  guaco: "poster-guaco",
  pastor: "poster-pastor",
};
function posterClass(title: string) {
  const t = title.toLowerCase();
  if (t.includes("linkin")) return art.linkin;
  if (t.includes("metallica")) return art.metallica;
  if (t.includes("oreja")) return art.oreja;
  if (t.includes("guaco")) return art.guaco;
  if (t.includes("pastor")) return art.pastor;
  return "poster-generic";
}

export function EventPoster({ event, remaining }: { event: EventRecord; remaining?: number }) {
  const price = Number(event.price_usd || 0);
  const soldOut = typeof remaining === "number" && remaining <= 0;
  const bs = price > 0 && Number(event.bcv_rate || 0) > 0 ? formatBs(price * Number(event.bcv_rate)) : null;
  return (
    <article className="poster-card">
      <Link href={`/eventos/${event.slug}`} className="poster-art-link" aria-label={`Ver ${event.title}`}>
        <div className={`poster-art ${posterClass(event.title)} ${event.flyer_url ? "has-flyer" : ""}`}>
          {event.flyer_url ? <img src={event.flyer_url} alt={`Flyer de ${event.title}`} className="poster-image" /> : (
            <div className="poster-placeholder">
              <span className="poster-overline">GARAGE ROCK BAR · PRESENTA</span>
              <span className="poster-rule" />
              <strong className="poster-title">{event.title}</strong>
              <span className="poster-subtitle">MÚSICA EN VIVO</span>
              <span className="poster-stamp">LIVE<br />SHOW</span>
              <span className="poster-bottom">UNA NOCHE · UN ESCENARIO · ROCK</span>
            </div>
          )}
          <span className="poster-date-ribbon">{eventDateLabel(event.date, event.time)}</span>
          <span className="poster-open"><ArrowUpRight size={20} /></span>
        </div>
      </Link>
      <div className="poster-info">
        <div className="poster-info-top"><span className="eyebrow">PRÓXIMA FUNCIÓN</span><span className="poster-time"><Clock3 size={13} /> {String(event.time).slice(0,5)}</span></div>
        <h3><Link href={`/eventos/${event.slug}`}>{event.title}</Link></h3>
        <div className="poster-info-bottom">
          <div><strong>{eventPriceLabel(event)}</strong>{bs && <small>{bs}</small>}</div>
          <span className="capacity-note">{typeof remaining === "number" ? `${Math.max(0, remaining)} cupos` : "EN VIVO"}</span>
        </div>
        <Link className={`button button-buy ${price <= 0 || soldOut ? "button-disabled" : ""}`} href={price > 0 && !soldOut ? `/checkout/${event.slug}` : `/eventos/${event.slug}`}>
          <Ticket size={15} /> {soldOut ? "Aforo completo" : price > 0 ? "Comprar entrada" : "Ver evento"}
        </Link>
      </div>
    </article>
  );
}
