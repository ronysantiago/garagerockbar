import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";

export const dynamic = "force-dynamic";
export default function AdminLoginPage() {
  return <Suspense fallback={<main className="login-screen"><div className="login-card">Cargando acceso…</div></main>}><LoginForm/></Suspense>;
}
