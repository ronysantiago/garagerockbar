# Garage Rock Bar

Landing de conciertos con cartelera de eventos, compra de entradas, visualización de datos de pago, carga de capture y panel privado para los dueños. El administrador puede cambiar la tasa diaria del dólar, crear y editar eventos, subir flyers, revisar pagos, confirmar órdenes y consultar cuántas entradas se han solicitado y confirmado por evento.

## 1. Stack

- Next.js 16 (App Router), React 19 y TypeScript.
- Supabase: PostgreSQL y Storage.
- Tailwind CSS y estilos propios con identidad retro rock.
- Zod, PapaParse, JSZip y lucide-react.
- Despliegue en Vercel.

## 2. Qué puede hacer el visitante

1. Entra a la landing y ve los eventos publicados como pósteres.
2. Abre un evento y pulsa **Comprar entrada**.
3. Elige entre 1 y 10 entradas. El sistema pide el nombre de cada asistente.
4. Ve el precio unitario, el total en USD y el equivalente en bolívares usando la tasa BCV diaria.
5. Selecciona **Binance Pay** o **Bolívares / Pago móvil** para consultar los datos de pago.
6. Escribe la referencia de la operación y adjunta el capture.
7. Envía la compra. La orden queda **Pendiente de verificación** y se generan sus códigos de entrada.
8. Puede consultar el estado mediante el código que aparece al completar la compra.

La plataforma no cobra automáticamente ni se conecta a una pasarela bancaria. El cliente transfiere por fuera y un dueño revisa el capture y confirma o rechaza la orden desde el panel.

## 3. Acceso sencillo para los dueños

La entrada privada está en `/admin/login`. Para esta primera fase, las credenciales iniciales son:

| Campo | Valor |
|---|---|
| Usuario | `garage` |
| Contraseña | `rockbar` |

El login utiliza una sesión firmada y una cookie `HttpOnly`; no requiere crear un usuario en Supabase Auth. Las páginas administrativas y las rutas API comprueban esa sesión en el servidor.

Las credenciales se pueden cambiar mediante variables de entorno:

```dotenv
ADMIN_USERNAME=garage
ADMIN_PASSWORD=rockbar
ADMIN_SESSION_SECRET=CAMBIA_ESTA_CLAVE_POR_UNA_CADENA_ALEATORIA_LARGA
```

**Importante:** el usuario y contraseña indicados son credenciales iniciales de esta fase. Antes de abrir el sitio al público general, cambia la contraseña y configura una clave `ADMIN_SESSION_SECRET` larga, privada y diferente de la contraseña. Nunca publiques esas variables en GitHub. Puedes generar `ADMIN_SESSION_SECRET` desde una terminal con `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

## 4. Datos de pago y tasa inicial

El seed incorpora los siguientes datos para que el checkout funcione desde el inicio:

**Binance Pay**

- Correo / usuario: `allexxiss@gmail.com`

**Bolívares / Pago móvil**

- Banco: Banco de Venezuela o Mercantil.
- C.I.: `15175576`.
- Teléfono: `04147443538`.

**Tasa inicial:** `939.558 Bs/USD`.

En `/admin/config` los dueños pueden actualizar diariamente la tasa y modificar los datos de pago. La nueva tasa se aplica a las compras futuras; cada orden conserva el valor de tasa que se utilizó cuando se registró.

El precio de cada entrada no fue indicado, por lo que los eventos de ejemplo se crean con precio `0`. El dueño debe definir el precio antes de recibir compras. El formulario de evento permite colocar una tasa individual; el valor `0` significa que se aplicará la tasa global diaria de Configuración.

## 5. Qué pueden hacer los dueños en el panel

- **Resumen:** cantidad de eventos, entradas confirmadas, recaudación y órdenes pendientes.
- **Eventos:** crear, editar, publicar u ocultar eventos; establecer precio, fecha, hora y cupo; cargar o reemplazar el flyer.
- **Conteo por evento:** la lista de eventos muestra entradas confirmadas, pendientes y total de entradas solicitadas.
- **Órdenes:** filtrar por evento y estado, consultar comprador, cantidad, monto, método de pago y referencia; abrir el capture desde almacenamiento privado; confirmar o rechazar.
- **Asistentes:** ver los tickets de órdenes confirmadas, buscar asistentes y realizar check-in en puerta.
- **Configuración:** actualizar tasa BCV y datos de pago.
- **Importar ventas:** opcionalmente importar ventas históricas mediante CSV y ZIP.

Las órdenes pendientes reservan cupos. Al confirmar un pago, sus tickets quedan habilitados para el check-in. Al rechazarlo, se libera el cupo.

## 6. Cómo registrar tus ventas que ya realizaste para la demostración

Para que el dueño vea el sistema funcionando con datos de ejemplo reales de tu operación, puedes registrar las ventas manualmente desde el mismo flujo público de compra:

1. Configura en **Eventos** el evento **Tributo La Oreja de Van Gogh**: coloca el precio verdadero de la entrada, revisa fecha y cupo y sube su flyer.
2. Abre la landing pública y entra al póster de **Tributo La Oreja de Van Gogh**.
3. Pulsa **Comprar entrada**.
4. Indica la cantidad de entradas que ya vendiste.
5. Escribe el nombre del comprador y el nombre de cada persona que asistirá. El correo y el teléfono son opcionales si no dispones de ellos. Si el comprador también asistirá, deja marcada la casilla correspondiente.
6. Selecciona el método de pago que usó esa persona, introduce la referencia e incorpora el capture correspondiente.
7. Envía la compra. Repite el proceso por cada comprador u orden que desees registrar.
8. Envía al dueño el enlace de la landing y las credenciales del panel por un canal privado.

Cada registro aparecerá en **Panel → Órdenes → Pendientes** con el número de entradas, nombres, monto y capture. El dueño podrá abrir el capture y confirmar manualmente el pago. Cuando confirme, esas entradas pasarán a la lista de asistentes confirmados.

**Nota:** si registras una venta ya cobrada usando este checkout, se crea como pendiente para que el dueño la verifique en la demostración. No uses datos de tarjetas ni información sensible no necesaria. Usa únicamente nombres, referencias y captures que tengas autorización para procesar.

## 7. Configuración de Supabase

1. Crea un proyecto en [Supabase](https://supabase.com/dashboard).
2. En **Project Settings → API** copia el Project URL y la Publishable key. Si tu proyecto muestra la anon key antigua, también es compatible.
3. Abre **SQL Editor** y ejecuta en este orden:
   - `supabase/migrations/001_init.sql`
   - `supabase/migrations/002_public_availability.sql`
   - `supabase/migrations/003_bcv_precision.sql`
   - `supabase/seed.sql`
4. Las migraciones crean las tablas `events`, `orders`, `tickets` y `settings`, índices, políticas RLS, funciones transaccionales y los buckets `flyers`, `receipts` e `imports`.
5. En **Storage**, comprueba:
   - `flyers`: público, para las imágenes de eventos.
   - `receipts`: privado, para los captures de pago.
   - `imports`: privado, para el ZIP temporal durante importaciones.

El seed crea cinco eventos iniciales:

| Evento | Fecha | Hora |
|---|---:|---:|
| Tributo La Oreja de Van Gogh | 17/12/2026 | 21:00 |
| Entre Gaigas y Guaco | 18/12/2026 | 21:00 |
| Tributo Linkin Park | 19/12/2026 | 21:00 |
| Tributo Metallica | 22/12/2026 | 21:00 |
| Tributo a Pastor López | 26/12/2026 | 21:00 |

Los eventos se insertan sin sobrescribir si ya existen. Los valores iniciales de configuración también usan `ON CONFLICT DO NOTHING` para no sustituir la tasa o datos de pago que el dueño ya haya actualizado.

## 8. Ejecutar en local

Necesitas Node.js 22 o superior y npm.

```bash
npm install
```

Copia `.env.example` a `.env.local` y coloca las credenciales reales del proyecto Supabase:

```dotenv
NEXT_PUBLIC_SUPABASE_URL=https://TU-PROYECTO.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# Si utilizas la anon key antigua, colócala aquí en lugar de la publishable:
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJ...
SUPABASE_SERVICE_ROLE_KEY=eyJ...

ADMIN_USERNAME=garage
ADMIN_PASSWORD=rockbar
ADMIN_SESSION_SECRET=CAMBIA_ESTA_CLAVE_POR_UNA_CADENA_ALEATORIA_LARGA
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`SUPABASE_SERVICE_ROLE_KEY` es una clave secreta de servidor. No debe llevar prefijo `NEXT_PUBLIC_`, no debe incluirse en código cliente y no debe publicarse en GitHub.

Inicia la web:

```bash
npm run dev
```

Abre `http://localhost:3000`. La cartelera pública está en `/`; el login de dueños está en `/admin/login`.

Comandos de comprobación y producción:

```bash
npm run typecheck
npm run build
npm run start
```

## 9. Cargar eventos y flyers

Entra al panel con las credenciales iniciales. Abre **Eventos → Nuevo evento** para crear una función o utiliza el icono de edición para modificar una existente.

El formulario permite establecer:

- Título y URL del evento.
- Fecha, hora y descripción.
- Precio por entrada en USD.
- Cupo máximo.
- Tasa BCV específica (opcional). Escribe `0` para heredar la tasa global diaria.
- Estado publicado o borrador.
- Flyer JPG, PNG, WEBP o SVG de hasta 4 MB.
- Métodos de pago específicos para ese evento, si fueran diferentes a los predeterminados.

Los flyers se guardan en `flyers`. El checkout solo está disponible para eventos publicados, futuros, con precio configurado y cupo disponible.

## 10. Importar ventas anteriores (opcional)

En `/admin/importar` puedes cargar un CSV y un ZIP con capturas. La plantilla está en `plantilla_ventas.csv` y hay una fila ficticia de ejemplo en `ejemplo_ventas.csv`.

Encabezados del CSV:

```csv
evento,comprador,email,telefono,metodo_pago,referencia,monto_usd,asistentes,archivo_captura
```

Ejemplo:

```csv
Tributo Linkin Park,Ana Pérez,ana@example.com,04120000000,usdt,TX123,50,"Ana Pérez;Luis Gómez",ana_perez.jpg
```

- `evento`: título o slug de un evento existente.
- `monto_usd`: monto total de la orden.
- `asistentes`: nombres separados por punto y coma (`;`).
- `metodo_pago`: `usdt` o `bs` (también admite `binance`, `ves` y `bolivares`).
- `archivo_captura`: nombre exacto del archivo dentro del ZIP.
- Si falta el archivo de capture, se importa la venta sin comprobante y puedes adjuntarlo luego desde Órdenes.

Las ventas importadas se crean directamente como confirmadas, con `verified_by = import_manual`. Para las ventas que quieras que el dueño revise paso a paso durante la demostración, utiliza preferentemente el checkout público de la sección 6.

También existe el comando:

```bash
npm run import -- --csv=./ventas.csv --zip=./captures.zip
```

## 11. Desplegar en GitHub y Vercel

1. Crea un repositorio en GitHub, por ejemplo `garage-rock-bar`.
2. Desde la carpeta del proyecto ejecuta:

```bash
git init
git add .
git commit -m "Garage Rock Bar landing and ticket sales"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/garage-rock-bar.git
git push -u origin main
```

3. En Vercel selecciona **Add New → Project** e importa el repositorio.
4. Configura las variables de entorno indicadas en `.env.example` con los datos reales de Supabase, el usuario y contraseña de administración y una clave de sesión aleatoria.
5. Configura `NEXT_PUBLIC_SITE_URL` con el dominio de Vercel o dominio propio.
6. Ejecuta Deploy. Cada `git push` a `main` podrá generar un nuevo despliegue.

No necesitas crear usuarios en Supabase Auth para este login inicial.

## 12. Seguridad y comportamiento

- Los visitantes solo pueden leer eventos publicados. Las tablas de órdenes, tickets y ajustes no se exponen mediante la clave pública.
- El panel administrativo comprueba una cookie firmada `HttpOnly` en páginas y rutas del servidor.
- La cookie de sesión tiene una duración de 12 horas y utiliza `Secure` en producción.
- La clave `SUPABASE_SERVICE_ROLE_KEY` se utiliza únicamente en el servidor.
- Los captures permanecen en un bucket privado y el panel los abre mediante enlaces firmados temporales.
- El checkout valida cantidad, nombres, correo, referencia y formato/tamaño del capture.
- El servidor vuelve a calcular el importe usando el precio guardado del evento; no confía en un total enviado por el navegador.
- La tasa y el total quedan registrados en la orden. Los cambios diarios no modifican compras anteriores.
- Las órdenes pendientes reservan capacidad; las rechazadas liberan cupos.
- El check-in solo se habilita para tickets de órdenes confirmadas.

## 13. Estructura principal

```text
app/
  page.tsx                       # Cartelera pública
  eventos/                       # Detalle del evento
  checkout/                      # Formulario de compra
  compra/                         # Estado de la orden
  admin/                          # Login y panel de los dueños
  api/                            # Checkout y operaciones del panel
components/                       # Cartelera, formularios y tablas
lib/                              # Supabase, sesión, datos y utilidades
scripts/                          # Seed e importación
supabase/migrations/              # Esquema, RLS y funciones
supabase/seed.sql                 # Eventos y configuración inicial
```

## Nota de puesta en marcha

Antes de compartir el enlace con el dueño, ejecuta las migraciones y el seed, entra al panel, configura el precio y flyer del Tributo La Oreja de Van Gogh y realiza una compra de prueba con un capture de prueba. Comprueba que la orden aparezca como pendiente y que el dueño pueda abrir el comprobante y confirmarla.
