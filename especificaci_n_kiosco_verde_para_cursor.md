# Kiosco Verde — Especificación Técnica y de Producto (Menú Mobile-First + Panel Admin)

> Documento listo para usar como contexto/prompt principal en Cursor.
> Objetivo: Construir una web app rápida, moderna y cómoda **mobile-first** donde los clientes de **Kiosco Verde** (local de comida, solo retiro en local) armen su pedido y lo envíen formateado por WhatsApp, más un **panel `/admin` protegido** para gestionar todo el menú (categorías, productos, precios, imágenes, promos y stock) sin costo de alojamiento.

---

## 1. Resumen del Producto

- **Nombre:** Kiosco Verde
- **Horario de referencia:** 19:00 hs a 01:30 hs (no estricto, sin aviso de demora).
  - Si el usuario ingresa fuera de horario (01:30 a 19:00), mostrar un banner sutil e informativo: *"Se atiene en cocina aprox. de 19:00 a 01:30 hs — podés ir armando tu pedido"*, sin bloquear la navegación ni el botón de pedido.
- **Moneda:** ARS (`$`, separador de miles con punto, sin decimales, ej: `$16.000`).
- **WhatsApp de prueba:** `3804926864` (configurado en `src/config/store.ts` como `WHATSAPP_NUMBER` con formato `5493804926864` o fácilmente editable vía variable de entorno `NEXT_PUBLIC_WHATSAPP_NUMBER`, y editable también desde configuración en `/admin`).
- **Alias de transferencia (placeholder editable):** `KIOSCOVERDE.MP` en `src/config/store.ts` (y editable desde `/admin`).

---

## 2. Stack Tecnológico (100% Capa Gratuita)

- **Hosting / Frontend + API Routes:** Vercel (Plan Hobby gratuito) — **Next.js (App Router) + TypeScript**
- **Estilos:** Tailwind CSS
- **Iconos:** `lucide-react`
- **Fuente:** `Inter` o `Plus Jakarta Sans` vía `next/font/google`
- **Backend / Base de datos / Auth / Imágenes:** **Supabase** (Plan gratuito)
  - **PostgreSQL:** Tablas para categorías, subcategorías, productos, promos/variantes y configuración general del local.
  - **Supabase Auth:** Login con email y contraseña para el usuario administrador único.
  - **Supabase Storage:** Bucket público `menu-images` para subir fotos de la comida (comprimidas en WebP/JPG liviano antes de subir).
- **Estado del carrito y persistencia cliente:** React Context / `useReducer` (o `zustand` con middleware `persist`) guardado en `localStorage` (incluye carrito y último `customer_name` para autocompletar en pedidos futuros).
- **Actualización en vivo sin redeploy:** Al guardar cambios en `/admin`, ejecutar `revalidatePath('/')` desde Server Actions o Route Handlers para que los cambios impacten inmediatamente en la web real.
- **SEO & Compartición:** Metadata Open Graph completa en `layout.tsx`, `manifest.json` básico (PWA instalable opcional) y favicon SVG minimalista en negro/verde.

---

## 3. Identidad Visual y UX Mobile-First

- **Estética:** *Dark Mode* moderno, estilo app de delivery/fast-food de grandes marcas (limpio, alto contraste, tarjetas con bordes sutiles, áreas táctiles grandes de mínimo `44px`).
- **Paleta de colores:**
  - Fondo principal: `#0A0A0A` (negro profundo)
  - Superficies / Cards / Modales: `#141414` y `#1C1C1C`
  - Bordes sutiles: `#262626`
  - Color principal de marca (verde): `#22C55E` (hover/active: `#16A34A`)
  - Fondo de badges verdes: `rgba(34, 197, 94, 0.14)` con texto `#4ADE80`
  - Texto principal: `#FFFFFF`
  - Texto secundario: `#A3A3A3`
- **Experiencia Mobile:**
  - **Sin bloqueo al ingresar:** El usuario entra directo al menú sin modales previos que frenen la exploración.
  - Header compacto con nombre **Kiosco Verde**, estado horario sutil y botón/icono de búsqueda rápida.
  - **Tabs de categorías sticky** (cargadas dinámicamente desde Supabase) con scroll horizontal suave y resaltado automático de la categoría activa (*scroll spy*).
  - **Regla de bebidas en UI:** **Nunca** renderizar etiquetas, leyendas ni badges de *"sin bebida"* o *"no incluye bebida"*. Solo mostrar el badge/texto verde cuando el producto **sí** incluya bebida (`includes_drink === true`). Si tiene `drink_label` (texto plano cargado por el admin, ej: *"Incluye Secco de 500ml de regalo"*), mostrar ese texto exacto; si `includes_drink === true` pero `drink_label` está vacío, usar fallback *"Incluye bebida disponible"*.
  - **Bottom Sheet (modal deslizable desde abajo)** al tocar un producto que requiera elegir opciones (ej: sabores en promos de pizza) o para ver detalle, foto y sumar nota rápida.
  - **Botones `+ / -` grandes** directamente en la tarjeta o en el carrito.
  - **Barra inferior fija (Sticky Cart Bar)** cuando hay al menos 1 ítem: muestra cantidad de ítems, total estimado en ARS y botón verde *"Ver pedido"*.
  - **Toast de confirmación** sutil al agregar/quitar productos (*"Agregado al pedido"*).
  - **Feedback táctil / microinteracciones:** `navigator.vibrate(25)` opcional en mobile al agregar al carrito o copiar el alias, y transiciones suaves en drawer/bottom sheet.

---

## 4. Herramientas Extras de UX Recomendadas (Browser APIs / Sin costo)

1. **`localStorage` (Obligatorio):** Persistir el carrito mientras el usuario navega o si cierra/recarga la pestaña antes de enviar, y guardar el último nombre del cliente para autocompletarlo en futuros pedidos.
2. **Clipboard API (`navigator.clipboard.writeText`):** Botón **"Copiar alias"** en un toque cuando el usuario elige Transferencia, con confirmación visual (*"¡Alias copiado!"*).
3. **Vibration API (`navigator.vibrate`):** Pequeña vibración háptica (si el navegador lo soporta) al sumar ítems, enviar pedido o copiar alias.
4. **Web Share API (`navigator.share`):** Botón discreto en el header/footer para compartir el link del menú por WhatsApp o redes.
5. **Scroll Snap & Intersection Observer:** Para el menú de categorías pegajoso que detecta automáticamente qué sección está mirando el usuario.
6. **PWA Básica (`manifest.json` + theme-color):** Permite que los clientes frecuentes agreguen **Kiosco Verde** a la pantalla de inicio del celular como una app nativa (barra del navegador en negro `#0A0A0A`).
7. **Post-envío amigable:** Después de tocar *"Enviar pedido por WhatsApp"*, no borrar inmediatamente la pantalla si el usuario vuelve atrás; mostrar un estado de *"¡Pedido #XXX generado!"* con:
   - Resumen del pedido y número generado.
   - Botón de copiar alias (si eligió transferencia).
   - Botón **"Volver a abrir WhatsApp"**.
   - Botón **"Empezar un pedido nuevo"** (este sí limpia el `localStorage` del carrito, conservando el nombre guardado si el cliente quiere).

---

## 5. Modelo de Datos en Supabase + Panel Administrador (`/admin`)

### Esquema sugerido (PostgreSQL)
1. **`store_settings`** (1 sola fila editable):
   - `id`, `store_name`, `whatsapp_number`, `transfer_alias`, `opening_time`, `closing_time`, `updated_at`
2. **`categories`**:
   - `id` (uuid), `name`, `slug`, `sort_order`, `is_active` (boolean)
3. **`subcategories`**:
   - `id` (uuid), `category_id` (FK), `name`, `note` (text nullable, ej. nota de bebida en promos de pizza), `sort_order`, `is_active`
4. **`products`**:
   - `id` (uuid), `subcategory_id` (FK), `name`, `description` (nullable), `price` (integer, ARS), `image_url` (nullable, URL de Supabase Storage), `includes_drink` (boolean, default `false`), `drink_label` (text nullable, texto plano definido por el admin, ej. *"Incluye Secco de 500ml de regalo"*), `is_promo` (boolean), `is_available` (boolean, para pausar stock sin borrar), `sort_order`
   - `options` (jsonb nullable, ej. variantes obligatorias u opcionales como sabores de pizza en promos)

### Seguridad (Row Level Security - RLS)
- **Público (`anon`):** Solo permiso `SELECT` en registros con `is_active = true` / `is_available = true` (o mostrar agotados deshabilitados si se prefiere).
- **Administrador (`authenticated`):** Permisos `INSERT`, `UPDATE`, `DELETE` en todas las tablas y en el bucket `menu-images`.
- **Middleware / Auth Guard:** La ruta `/admin` redirige a `/admin/login` si no hay sesión activa en Supabase.

### Funcionalidades del Panel `/admin` (Mobile-first también)
- **Categorías y subcategorías:** Crear, renombrar, reordenar, activar/ocultar y eliminar.
- **Productos y promos:** Crear, editar nombre/precio/descripción, toggle **"Incluye bebida"** + input de **texto plano `drink_label`** (ej. *"Incluye Secco de 500ml de regalo"*; al desactivar `includes_drink`, limpiar u ocultar `drink_label` y no mostrar nada en el menú público), marcar *"Es promo"*, pausar/activar stock con un toggle rápido, y eliminar.
- **Imágenes:** Subir o reemplazar foto desde la galería o cámara del celular (redimensionar/comprimir en cliente antes de subir a WebP/JPG para no gastar cuota de Storage) y borrar foto anterior al reemplazar.
- **Configuración del local:** Editar número de WhatsApp, alias de transferencia y horario de referencia.
- **Seed inicial:** Script SQL (`supabase/seed.sql`) que precargue exactamente el catálogo detallado en la Sección 6.

---

## 6. Catálogo Inicial del Menú (`supabase/seed.sql`)

### Categoría: Lomos
**Subcategoría: Lomos de Carne**
- Lomo de medio metro con papas — `$16.000` — `includes_drink: false`
- Lomo de medio metro sin papas — `$14.000` — `includes_drink: false`
- Lomo chico con papas — `$10.000` — `includes_drink: false`
- Lomo chico sin papas — `$8.000` — `includes_drink: false`

**Subcategoría: Lomos de Pollo**
- Lomo de medio metro con papas — `$13.000` — `includes_drink: false`
- Lomo de medio metro sin papas — `$11.000` — `includes_drink: false`

### Categoría: Hamburguesas
**Subcategoría: Hamburguesas de Carne**
- Chica sin papas — `$3.500` — `includes_drink: false`
- Chica con papas — `$5.000` — `includes_drink: false`
- Medio metro sin papas — `$10.000` — `includes_drink: false`
- Medio metro con papas — `$12.000` — `includes_drink: false`

**Subcategoría: Mega Hamburguesa**
- Sin papas — `$15.500` — `includes_drink: false`
- Con papas — `$17.500` — `includes_drink: true` — `drink_label: "Incluye bebida disponible en el momento"`

**Subcategoría: Promos de Hamburguesas**
- 3 sin papas — `$10.500` — `includes_drink: false`
- 4 sin papas — `$13.000` — `includes_drink: false`
- 4 con papas — `$15.000` — `includes_drink: true` — `drink_label: "Incluye bebida disponible en el momento"`

### Categoría: Pizzas
**Subcategoría: Pizzas (Variedades Individuales)**
- Común — `$5.000`
- Paleta — `$8.000`
- Doble queso — `$8.000`
- Choclo — `$9.000`
- Calabresa — `$9.000`
- Fugazzeta — `$9.000`
- Atún — `$9.000`
- Argentina — `$13.000`

**Subcategoría: Promos de Pizza**
*(Nota en UI: Todas las promociones de pizza llevan bebida de regalo, sabor sujeto a disponibilidad en el momento. Idealmente permitir nota o selector opcional de sabores).*
- 3 pizzas — `$14.000` — `includes_drink: true` — `drink_label: "Incluye bebida disponible en el momento"`
- 4 pizzas — `$19.000` — `includes_drink: true` — `drink_label: "Incluye bebida disponible en el momento"`

### Categoría: Milanesas
**Subcategoría: Milanesa Chica**
- Con papas — `$9.500` — `includes_drink: false`
- Sin papas — `$7.500` — `includes_drink: false`

**Subcategoría: Milanesa de medio metro**
- Milanesa de medio metro con papas — `$15.000` — `includes_drink: true` — `drink_label: "Incluye bebida pequeña disponible en el momento"`
- Milanesa de medio metro sin papas — `$13.000` — `includes_drink: false`

---

## 7. Carrito, Datos del Cliente y Flujo de WhatsApp

En el **Drawer/Modal del Carrito**:
1. **Lista de ítems:** Nombre, variante elegida (si aplica), `drink_label` solo si `includes_drink === true`, controles `- / +`, precio subtotal y un campo opcional pequeño para **nota por producto** (ej: *"sin cebolla"*, *"pizza común y fugazzeta"*).
2. **Método de pago orientativo (Obligatorio):** Botones tipo pill grandes:
   - **Efectivo**
   - **Transferencia** → al seleccionarlo, desplegar una tarjeta con el Alias (`KIOSCOVERDE.MP` o el configurado en `/admin`), el **total exacto** y el botón **"Copiar alias"** + leyenda *"Envianos el comprobante por WhatsApp"*.
3. **Aclaración general (Opcional):** Textarea corto para cualquier detalle extra del pedido.
4. **Botón final de acción ("Realizar pedido"):** Al presionarlo, abrir un **modal de confirmación de nombre** (prellenado con el nombre guardado en `localStorage` si existe) con:
   - Título/aclaración explícita: *"Ingresá tu nombre para asignárselo a este pedido."*
   - Input obligatorio de **Nombre** (si queda vacío en un caso borde, fallback *"Cliente (a confirmar)"* al construir el texto).
   - Botón principal **"Confirmar y abrir WhatsApp"**.
5. **Número de pedido aleatorio:** Al confirmar el modal, generar un número aleatorio de 3 dígitos entre `100` y `999` (ej. `#482`).
6. **Redirección a WhatsApp:** Abrir `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(mensaje)}` en una nueva pestaña.

### Formato sugerido del mensaje de WhatsApp
```text
Hola *Kiosco Verde*

*Mi Nombre:* Juan Pérez (o "Sin nombre" en caso de no recibir el nombre desde la web)

*Detalle del pedido:*

- *1* - Lomo de medio metro con papas — $16.000
  _Nota: sin mayonesa_

- *2* - Hamburguesa Chica con papas — $10.000
  _Nota: sin mostaza_

*Total estimado:* $26.000
*Medio de pago:* Transferencia (adjunto comprobante)