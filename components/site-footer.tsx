import { Instagram, MapPin, Music2 } from "lucide-react";

export function SiteFooter() {
  return (
    <footer className="site-footer" id="nosotros">
      <div className="wrap footer-inner">
        <div><div className="footer-brand"><Music2 size={19} /> GARAGE ROCK BAR</div><p>La música se vive de cerca.</p></div>
        <div className="footer-meta"><span><MapPin size={14} /> Música en vivo · noches de rock</span><span><Instagram size={14} /> Síguenos en redes sociales</span></div>
        <small>© {new Date().getFullYear()} Garage Rock Bar · Todos los derechos reservados.</small>
      </div>
    </footer>
  );
}
