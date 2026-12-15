import Link from "next/link";
import { Ticket } from "lucide-react";
export default function NotFound(){return <main className="login-screen"><div className="login-card"><div className="eyebrow">GARAGE ROCK BAR</div><h1>FUNCIÓN NO ENCONTRADA</h1><p>La página solicitada no está disponible o el evento ya no existe.</p><Link href="/" className="button button-primary button-full"><Ticket size={16}/> Volver a la cartelera</Link></div></main>;}
