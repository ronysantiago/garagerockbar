"use client";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { CreditCard, ShieldCheck, UploadCloud, Users } from "lucide-react";
import type { EventRecord, PaymentMethods, PaymentMethod } from "@/lib/types";
import { formatBs, formatUSD, eventDateLabel } from "@/lib/utils";

export function CheckoutForm({ event, globalRate, defaultMethods }: { event: EventRecord; globalRate: number; defaultMethods: PaymentMethods }) {
  const router = useRouter();
  const methods = { usdt: { ...defaultMethods.usdt, ...event.payment_methods?.usdt }, bs: { ...defaultMethods.bs, ...event.payment_methods?.bs } } as PaymentMethods;
  const [quantity,setQuantity]=useState(1);
  const [buyerName,setBuyerName]=useState(""); const [buyerEmail,setBuyerEmail]=useState(""); const [buyerPhone,setBuyerPhone]=useState("");
  const [isAttendee,setIsAttendee]=useState(true); const [attendees,setAttendees]=useState<string[]>([""]);
  const [method,setMethod]=useState<PaymentMethod>("usdt"); const [reference,setReference]=useState("");
  const [fileName,setFileName]=useState(""); const [busy,setBusy]=useState(false); const [error,setError]=useState("");
  const price=Number(event.price_usd||0); const rate=Number(event.bcv_rate||0)>0?Number(event.bcv_rate):globalRate;
  const totalUsd=price*quantity; const totalBs=totalUsd*rate;
  const canBuy=price>0 && (method!=="bs" || rate>0);
  const attendeeList=useMemo(()=>Array.from({length:quantity},(_,i)=>attendees[i]||""),[attendees,quantity]);
  function setQty(n:number){setQuantity(n);setAttendees((a)=>Array.from({length:n},(_,i)=>a[i]||""));}
  function updateAttendee(index:number,value:string){setAttendees((a)=>a.map((x,i)=>i===index?value:x));}
  async function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();setBusy(true);setError("");
    const form=e.currentTarget;const file=(form.elements.namedItem("receipt") as HTMLInputElement)?.files?.[0];
    if(!file){setError("Adjunta el capture del pago.");setBusy(false);return;}
    if(attendeeList.some((a)=>a.trim().length<2)){setError("Completa el nombre de cada asistente.");setBusy(false);return;}
    const data=new FormData();data.set("eventSlug",event.slug);data.set("buyerName",buyerName);data.set("buyerEmail",buyerEmail);data.set("buyerPhone",buyerPhone);data.set("quantity",String(quantity));data.set("method",method);data.set("reference",reference);data.set("attendees",JSON.stringify(attendeeList));data.set("receipt",file);
    try{const response=await fetch("/api/checkout",{method:"POST",body:data});const result=await response.json();if(!response.ok)throw new Error(result.error||"No se pudo crear la orden.");router.push(result.redirectTo);}
    catch(err){setError(err instanceof Error?err.message:"Error al enviar la compra.");setBusy(false);}
  }
  return <form className="checkout-form" onSubmit={submit}>
    <div className="checkout-section"><div className="checkout-section-title"><span>01</span><div><b>Tu compra</b><small>{eventDateLabel(event.date,event.time,true)}</small></div></div>
      <label>Cantidad de entradas<select value={quantity} onChange={(e)=>setQty(Number(e.target.value))}>{Array.from({length:10},(_,i)=><option key={i+1} value={i+1}>{i+1} {i===0?"entrada":"entradas"}</option>)}</select></label>
      <div className="checkout-total"><span>{quantity} × {formatUSD(price)}</span><strong>{formatUSD(totalUsd)}</strong><small>{rate>0?`${formatBs(totalBs)} · Tasa del día: ${rate.toLocaleString("es-VE")} Bs/USD`:"Tasa BCV pendiente"}</small></div>
    </div>
    <div className="checkout-section"><div className="checkout-section-title"><span>02</span><div><b>Datos del comprador</b><small>Recibirás el código de tu orden por pantalla.</small></div></div>
      <div className="form-grid"><label className="field-wide">Nombre y apellido<input value={buyerName} onChange={(e)=>{setBuyerName(e.target.value);if(isAttendee)updateAttendee(0,e.target.value);}} required minLength={3}/></label><label>Correo electrónico (opcional)<input type="email" value={buyerEmail} onChange={(e)=>setBuyerEmail(e.target.value)} placeholder="correo@ejemplo.com"/></label><label>Teléfono (opcional)<input type="tel" value={buyerPhone} onChange={(e)=>setBuyerPhone(e.target.value)} placeholder="Teléfono de contacto"/></label></div>
    </div>
    <div className="checkout-section"><div className="checkout-section-title"><span>03</span><div><b>Datos de los asistentes</b><small>Se generará un ticket individual por cada nombre.</small></div></div>
      <label className="check-label"><input type="checkbox" checked={isAttendee} onChange={(e)=>{setIsAttendee(e.target.checked);if(e.target.checked)updateAttendee(0,buyerName);}}/> Yo soy uno de los asistentes</label>
      <div className="attendee-inputs">{attendeeList.map((name,i)=><label key={i}> <span>ENTRADA {String(i+1).padStart(2,"0")}</span><input value={name} onChange={(e)=>updateAttendee(i,e.target.value)} placeholder="Nombre completo del asistente" required minLength={2} disabled={i===0&&isAttendee}/></label>)}</div>
    </div>
    <div className="checkout-section"><div className="checkout-section-title"><span>04</span><div><b>Método de pago</b><small>Transfiere el monto exacto y adjunta el capture.</small></div></div>
      <div className="payment-choice"><label className={method==="usdt"?"selected":""}><input type="radio" name="method-choice" checked={method==="usdt"} onChange={()=>setMethod("usdt")}/><span><b>Binance Pay</b><small>Pago en USDT</small></span></label><label className={method==="bs"?"selected":""}><input type="radio" name="method-choice" checked={method==="bs"} onChange={()=>setMethod("bs")}/><span><b>Bolívares BCV</b><small>Transferencia / pago móvil</small></span></label></div>
      <div className="payment-instructions">
        {method==="usdt"?<><span className="eyebrow">TRANSFERIR EN BINANCE · {methods.usdt?.network||"BINANCE PAY"}</span><strong className="payment-amount">{formatUSD(totalUsd)}</strong><div className="copy-address"><b>Enviar a:</b> {methods.usdt?.address||"El correo / usuario Binance será indicado por el establecimiento."}</div></>:<><span className="eyebrow">TRANSFERENCIA EN BOLÍVARES</span><strong className="payment-amount">{rate>0?formatBs(totalBs):"TASA BCV POR CONFIGURAR"}</strong><div className="bank-details"><span>Banco <b>{methods.bs?.bank||"Por configurar"}</b></span><span>Tipo <b>{methods.bs?.account_type||"Por configurar"}</b></span>{methods.bs?.account_number&&<span>Cuenta <b>{methods.bs.account_number}</b></span>}<span>C.I. <b>{methods.bs?.rif||"Por configurar"}</b></span>{methods.bs?.holder&&<span>Titular <b>{methods.bs.holder}</b></span>}<span>Teléfono <b>{methods.bs?.phone||"Por configurar"}</b></span></div></>}
        <small>Verifica la red y los datos antes de transferir. Garage Rock Bar revisará manualmente el pago.</small>
      </div>
      <label>Referencia / ID de transacción<input value={reference} onChange={(e)=>setReference(e.target.value)} required minLength={2} placeholder="Número de referencia o TXID"/></label>
      <label className="receipt-upload"><UploadCloud size={19}/><span><b>Capture del pago</b><small>{fileName||"JPG, PNG o WEBP · máximo 4 MB"}</small></span><input name="receipt" type="file" accept="image/jpeg,image/png,image/webp" required onChange={(e)=>setFileName(e.target.files?.[0]?.name||"")}/></label>
    </div>
    {error&&<div className="form-error">{error}</div>}
    {!canBuy&&<div className="form-warning">Las compras se habilitarán cuando el establecimiento configure el precio y, para pagos en bolívares, la tasa BCV.</div>}
    <div className="checkout-submit"><div><ShieldCheck size={17}/><span>Pago sujeto a verificación manual.<small>No se confirma la entrada hasta validar el capture.</small></span></div><button className="button button-primary" disabled={busy||!canBuy}><CreditCard size={16}/>{busy?"Enviando…":"Enviar comprobante"}</button></div>
  </form>;
}
