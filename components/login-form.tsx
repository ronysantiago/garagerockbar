"use client";
import { useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { LockKeyhole, Music2 } from "lucide-react";

export function LoginForm() {
  const search = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo iniciar sesión.");
      const requestedNext = search.get("next") || "/admin";
      const next = requestedNext.startsWith("/") && !requestedNext.startsWith("//") ? requestedNext : "/admin";
      window.location.assign(next);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setBusy(false);
    }
  }

  return (
    <main className="login-screen">
      <form className="login-card" onSubmit={submit}>
        <Link href="/" className="login-brand"><span><Music2 /></span><b>GARAGE<br />ROCK BAR</b></Link>
        <div className="eyebrow">ACCESO PARA PROPIETARIOS</div>
        <h1>Panel de control</h1>
        <p>Ingresa con las credenciales administrativas del Garage.</p>
        <label>Usuario<input type="text" autoComplete="username" required value={username} onChange={(e) => setUsername(e.target.value)} placeholder="Usuario" /></label>
        <label>Contraseña<input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" /></label>
        {error && <div className="form-error">{error}</div>}
        <button className="button button-primary button-full" disabled={busy}><LockKeyhole size={16} /> {busy ? "Validando…" : "Entrar al panel"}</button>
        <small>Acceso privado para los dueños y encargados de Garage Rock Bar.</small>
      </form>
    </main>
  );
}
