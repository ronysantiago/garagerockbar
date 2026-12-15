import Link from "next/link";
import { ArrowDown, ArrowRight, CalendarDays, Guitar, Ticket } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { EventPoster } from "@/components/event-poster";
import { getUpcomingEvents } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const events = await getUpcomingEvents();
  const connected = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
  return <>
    <SiteHeader />
    <main>
      <section className="hero wrap">
        <div className="hero-copy"><div className="eyebrow hero-eyebrow"><span className="live-dot"/> CARTELERA · MÚSICA EN VIVO</div>
          <h1>DONDE EL<br/><em>ROCK</em> SE VIVE.</h1>
          <p>Luces encendidas. Amplificadores al máximo. Las próximas noches que merecen estar en tu calendario.</p>
          <div className="hero-actions"><Link href="#cartelera" className="button button-primary"><Ticket size={16}/> Ver próximos eventos</Link><span className="hero-note"><Guitar size={16}/> JUEVES · VIERNES · SÁBADOS · DOMINGOS</span></div>
        </div>
        <div className="hero-stage" aria-label="Escenario de concierto"><div className="stage-beam beam-one"/><div className="stage-beam beam-two"/><div className="stage-sign"><span>LIVE</span><b>GARAGE</b><small>ROCK BAR</small></div><div className="stage-equalizer"><i/><i/><i/><i/><i/><i/><i/></div><div className="stage-floor"/></div>
        <div className="hero-bottomline"><span>LA NOCHE SUENA MEJOR EN VIVO</span><span>01 / 05 <ArrowDown size={14}/></span></div>
      </section>

      <section className="marquee-strip"><div className="marquee-track"><span>LIVE MUSIC</span><i>✦</i><span>ROCK NIGHTS</span><i>✦</i><span>GARAGE ROCK BAR</span><i>✦</i><span>LIVE MUSIC</span><i>✦</i><span>ROCK NIGHTS</span><i>✦</i></div></section>

      <section className="events-section wrap" id="cartelera">
        <div className="section-heading"><div><div className="eyebrow">PRÓXIMAS FUNCIONES</div><h2>LA CARTELERA<span>.</span></h2><p>Elige tu próxima noche. Cada fecha, una historia distinta.</p></div><div className="section-aside"><CalendarDays size={17}/><span>ENTRADAS DISPONIBLES<br/><b>COMPRA EN LÍNEA</b></span></div></div>
        {events.length > 0 ? <div className="poster-grid">{events.map((event,i)=><EventPoster key={event.id} event={event} remaining={event.remaining_capacity}/>)}</div> : <div className="empty-events"><div className="empty-icon"><CalendarDays size={27}/></div><h3>{connected ? "No hay funciones próximas" : "La cartelera se está preparando"}</h3><p>{connected ? "Los próximos eventos publicados aparecerán aquí." : "Conecta Supabase, ejecuta la migración y el seed para publicar los cinco eventos iniciales."}</p>{!connected && <span>Configuración pendiente · Supabase</span>}</div>}
      </section>
      <section className="experience-section"><div className="wrap experience-inner"><div className="experience-mark">GRB<span>✦</span></div><div><div className="eyebrow">NO ES SOLO UN CONCIERTO</div><h2>ES UNA NOCHE<br/>EN EL GARAGE.</h2><p>Ven por la música. Quédate por la energía, el ambiente y esa canción que todos terminan cantando.</p></div><Link href="#cartelera" className="text-link">Encuentra tu próxima función <ArrowRight size={16}/></Link></div></section>
    </main>
    <SiteFooter />
  </>;
}
