"use client";
import { useState, type FormEvent } from "react";
import { Save } from "lucide-react";
import type { PaymentMethods } from "@/lib/types";

export function SettingsForm({ initialRate, initialMethods }: { initialRate: number; initialMethods: PaymentMethods }) {
  const [rate, setRate] = useState(String(initialRate || 939.558));
  const [binanceEmail, setBinanceEmail] = useState(initialMethods.usdt?.address || "allexxiss@gmail.com");
  const [binanceType, setBinanceType] = useState(initialMethods.usdt?.network || "Binance Pay");
  const [bank, setBank] = useState(initialMethods.bs?.bank || "Banco de Venezuela o Mercantil");
  const [accountType, setAccountType] = useState(initialMethods.bs?.account_type || "Pago móvil");
  const [account, setAccount] = useState(initialMethods.bs?.account_number || "");
  const [identity, setIdentity] = useState(initialMethods.bs?.rif || "C.I. 15175576");
  const [holder, setHolder] = useState(initialMethods.bs?.holder || "");
  const [phone, setPhone] = useState(initialMethods.bs?.phone || "04147443538");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setMessage(""); setError("");
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          global_bcv_rate: Number(rate),
          default_payment_methods: {
            usdt: { address: binanceEmail, network: binanceType },
            bs: { bank, account_type: accountType, account_number: account, rif: identity, holder, phone },
          },
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo guardar.");
      setMessage("Configuración guardada. La nueva tasa se aplicará a las próximas compras.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar.");
    } finally {
      setBusy(false);
    }
  }

  return <form className="admin-form settings-form" onSubmit={submit}>
    <div className="subsection-title">Tasa diaria del dólar</div>
    <p className="muted-copy">Actualiza este valor cada día. Se utiliza para calcular el total en bolívares de las nuevas compras. Cada orden conserva la tasa que tenía al registrarse.</p>
    <label className="settings-rate">Tasa BCV (Bs por cada USD)<input type="number" min="0.001" step="0.001" value={rate} onChange={(e) => setRate(e.target.value)} required /></label>

    <div className="subsection-title">Datos para recibir pagos</div>
    <div className="form-grid">
      <div className="field-wide field-note">Binance</div>
      <label>Correo / usuario Binance<input value={binanceEmail} onChange={(e) => setBinanceEmail(e.target.value)} required /></label>
      <label>Modalidad<input value={binanceType} onChange={(e) => setBinanceType(e.target.value)} required /></label>
      <div className="field-wide field-note">Pago móvil / bolívares</div>
      <label>Banco(s)<input value={bank} onChange={(e) => setBank(e.target.value)} required /></label>
      <label>Tipo de operación<input value={accountType} onChange={(e) => setAccountType(e.target.value)} /></label>
      <label>Número de cuenta (opcional)<input value={account} onChange={(e) => setAccount(e.target.value)} /></label>
      <label>C.I. / RIF<input value={identity} onChange={(e) => setIdentity(e.target.value)} /></label>
      <label>Titular (opcional)<input value={holder} onChange={(e) => setHolder(e.target.value)} /></label>
      <label>Teléfono<input value={phone} onChange={(e) => setPhone(e.target.value)} required /></label>
    </div>
    {error && <div className="form-error">{error}</div>}
    {message && <div className="success-line">{message}</div>}
    <div className="form-actions"><button className="button button-primary" disabled={busy}><Save size={16} />{busy ? "Guardando…" : "Guardar configuración"}</button></div>
  </form>;
}
