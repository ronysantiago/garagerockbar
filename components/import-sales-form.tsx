"use client";
import { useState, type FormEvent } from "react";
import { FileArchive, FileSpreadsheet, UploadCloud } from "lucide-react";
import { createBrowserClient } from "@supabase/ssr";

type Result = { ordersCreated: number; ticketsCreated: number; receiptsUploaded: number; errors: string[] };
export function ImportSalesForm() {
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState("");
  const [error, setError] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setError(""); setResult(null);
    try {
      const form = e.currentTarget;
      const csv = (form.elements.namedItem("csv") as HTMLInputElement).files?.[0];
      const zip = (form.elements.namedItem("zip") as HTMLInputElement).files?.[0];
      if (!csv) throw new Error("Selecciona el archivo CSV.");
      if (csv.size > 2 * 1024 * 1024) throw new Error("El CSV supera 2 MB.");
      const body = new FormData(); body.set("csv", csv);
      if (zip) {
        if (zip.size > 100 * 1024 * 1024) throw new Error("El ZIP supera 100 MB.");
        setProgress("Preparando carga segura del ZIP…");
        const ticketResponse = await fetch("/api/admin/import/upload-url", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileName: zip.name, size: zip.size }) });
        const ticketData = await ticketResponse.json();
        if (!ticketResponse.ok) throw new Error(ticketData.error || "No se pudo preparar el ZIP.");
        const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
        const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
        const supabase = createBrowserClient(url, key);
        setProgress("Subiendo comprobantes al almacenamiento privado…");
        const { error: uploadError } = await supabase.storage.from("imports").uploadToSignedUrl(ticketData.path, ticketData.token, zip, { contentType: "application/zip" });
        if (uploadError) throw new Error(`No se pudo subir el ZIP: ${uploadError.message}`);
        body.set("zipPath", ticketData.path);
      }
      setProgress("Procesando las ventas y generando tickets…");
      const response = await fetch("/api/admin/import", { method: "POST", body });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "No se pudo importar.");
      setResult(data.result);
    } catch (err) { setError(err instanceof Error ? err.message : "Error de importación."); }
    finally { setBusy(false); setProgress(""); }
  }
  return <div className="import-layout">
    <form className="import-form" onSubmit={submit}>
      <div className="upload-drop"><FileSpreadsheet size={25}/><strong>Archivo de ventas CSV</strong><span>Plantilla con encabezados en español, separados por coma.</span><input type="file" name="csv" accept=".csv,text/csv" required /></div>
      <div className="upload-drop"><FileArchive size={25}/><strong>Comprobantes ZIP (opcional)</strong><span>Los nombres deben coincidir con archivo_captura. Carga directa y privada hasta 100 MB.</span><input type="file" name="zip" accept=".zip,application/zip" /></div>
      <div className="import-template"><strong>Encabezados requeridos</strong><code>evento, comprador, email, telefono, metodo_pago, referencia, monto_usd, asistentes, archivo_captura</code><p>En <b>asistentes</b>, separa los nombres con punto y coma. El archivo de captura puede quedar vacío.</p></div>
      {error && <div className="form-error">{error}</div>}
      {progress && <div className="progress-note">{progress}</div>}
      <button className="button button-primary button-full" disabled={busy}><UploadCloud size={16}/>{busy ? "Importando registros…" : "Importar ventas"}</button>
    </form>
    <aside className="import-aside"><div className="eyebrow">QUÉ HACE EL IMPORTADOR</div><h3>Ventas ya cobradas, entradas listas.</h3><ul><li>Busca eventos por título o slug.</li><li>Crea el evento cuando no existe.</li><li>Registra las órdenes como confirmadas.</li><li>Genera un código individual para cada asistente.</li><li>Sube captures al bucket privado y guarda la ruta.</li></ul><div className="notice-small">La importación no ejecuta un cobro ni reserva cupos otra vez. Refleja ventas manuales ya realizadas.</div></aside>
    {result && <section className="import-result"><div className="eyebrow">IMPORTACIÓN FINALIZADA</div><div className="result-stats"><div><strong>{result.ordersCreated}</strong><span>Órdenes creadas</span></div><div><strong>{result.ticketsCreated}</strong><span>Tickets creados</span></div><div><strong>{result.receiptsUploaded}</strong><span>Captures subidos</span></div></div>{result.errors.length > 0 ? <div className="import-errors"><b>Filas con errores ({result.errors.length})</b>{result.errors.map((e,i)=><p key={i}>{e}</p>)}</div> : <p className="success-line">Todas las filas se procesaron correctamente.</p>}</section>}
  </div>;
}
