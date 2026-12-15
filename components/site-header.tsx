import Link from "next/link";
import { Ticket, Music2 } from "lucide-react";

export function SiteHeader() {
  return (
    <header className="site-header">
      <div className="site-header-inner wrap">
        <Link href="/" className="brand-lockup" aria-label="Garage Rock Bar, inicio">
          <span className="brand-icon"><Music2 size={19} /></span>
          <span><strong>GARAGE</strong><small>ROCK BAR</small></span>
        </Link>
        <nav className="public-nav">
          <Link href="/#cartelera">Cartelera</Link>
          <Link href="/#nosotros">El Garage</Link>
          <Link href="/admin/login" className="nav-owner">Dueños</Link>
          <Link className="nav-ticket" href="/#cartelera"><Ticket size={15} /> Entradas</Link>
        </nav>
      </div>
    </header>
  );
}
