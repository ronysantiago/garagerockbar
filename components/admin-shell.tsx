import Link from "next/link";
import type { ReactNode } from "react";
import { Activity, CalendarDays, ClipboardList, Settings, UploadCloud, Users, Guitar } from "lucide-react";
import { LogoutButton } from "@/components/logout-button";

const links = [
  { href: "/admin", label: "Resumen", icon: Activity },
  { href: "/admin/eventos", label: "Eventos", icon: CalendarDays },
  { href: "/admin/ordenes", label: "Órdenes", icon: ClipboardList },
  { href: "/admin/importar", label: "Importar ventas", icon: UploadCloud },
  { href: "/admin/config", label: "Configuración", icon: Settings },
];
export function AdminShell({ children, email }: { children: ReactNode; email: string }) {
  return <div className="admin-app"><aside className="admin-sidebar"><Link href="/" className="admin-brand"><span><Guitar size={20}/></span><b>GARAGE<br/>ROCK BAR</b></Link><div className="admin-label">GESTIÓN</div><nav>{links.map(({href,label,icon:Icon})=><Link key={href} href={href} className="admin-nav-link"><Icon size={17}/>{label}</Link>)}</nav><div className="sidebar-bottom"><div className="sidebar-user"><span className="user-avatar">{email.slice(0,1).toUpperCase()}</span><span><b>Administrador</b><small>{email}</small></span></div><LogoutButton/></div></aside><main className="admin-main"><header className="admin-topbar"><div><span className="eyebrow">GARAGE ROCK BAR</span><b>Panel de administración</b></div><Link href="/" target="_blank" className="view-site">Ver sitio público ↗</Link></header><div className="admin-content">{children}</div></main></div>;
}
