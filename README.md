# Kiosco Verde

Menú mobile-first con pedido por WhatsApp y panel `/admin` para el dueño.
Next.js (App Router) + TypeScript + Tailwind + Supabase.

Sin Supabase configurado, el menú funciona igual con el catálogo local (`src/data/seed-data.mjs`).
El panel `/admin` y el guardado de pedidos necesitan Supabase.

## Desarrollo

```bash
npm install
cp .env.example .env.local   # completar con tus valores (ver abajo)
npm run dev                  # http://localhost:3000
```

Comprobaciones antes de publicar:

```bash
npx tsc --noEmit && npm run lint && npm run build
```

## Configurar Supabase (una vez)

1. Crear un proyecto en Supabase (plan gratuito).
2. **SQL Editor**: ejecutar `supabase/schema.sql` completo y después `supabase/seed.sql`
   (el catálogo de la carta). Si cambian precios o productos en la carta, regenerar con
   `node scripts/generate-seed.mjs` y volver a ejecutar el seed, o editar todo desde `/admin`.
3. **Authentication > Providers > Email**: desactivar **"Allow new users to sign up"**
   para que nadie se registre solo.
4. **Authentication > Users**: crear el usuario administrador (email y contraseña).
5. **SQL Editor**: dar permisos de administrador al usuario (reemplazar el email):

   ```sql
   insert into admins (user_id)
   select id from auth.users where email = 'tu-email@ejemplo.com'
   on conflict do nothing;
   ```

6. **Settings > API**: copiar la URL del proyecto, la clave `anon` y la clave `service_role`.

## Variables de entorno

| Variable | Dónde | Uso |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | local y Vercel | URL del proyecto, solo el origen: `https://xxxx.supabase.co` (sin `/rest/v1/`) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | local y Vercel | Clave pública (lectura del menú y login) |
| `SUPABASE_SERVICE_ROLE_KEY` | **solo servidor** (local y Vercel) | Guardar pedidos. Nunca con prefijo `NEXT_PUBLIC_` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | opcional | Número por defecto si la base no responde (`5493804926864`) |
| `NEXT_PUBLIC_SITE_URL` | opcional | URL pública para los links de compartir/Open Graph |

Los valores de WhatsApp y alias también se editan desde `/admin` (sección **Configuración del local**).

## Deploy en Vercel

1. Importar el repositorio en Vercel (plan Hobby).
2. Cargar las variables de entorno de la tabla (en **Production**).
3. Deploy. Después de cada cambio en `/admin`, el menú público se actualiza solo.

## Estructura

- `src/app/page.tsx`: menú público (Server Component, catálogo cacheado con `cacheTag("menu")`).
- `src/app/actions/order.ts`: valida el pedido, recalcula precios desde la base y guarda `orders` / `order_items`.
- `src/app/admin/`: login, panel y acciones del panel (cada una exige administrador).
- `src/proxy.ts`: protege `/admin` y refresca la sesión.
- `src/lib/menu.ts`: lectura del menú; si Supabase falla, usa el catálogo local.
- `src/context/CartContext.tsx`: carrito persistido en `localStorage`.
- `supabase/schema.sql`: tablas, RLS, función `is_admin()` y bucket `menu-images`.

## Reglas de negocio

- Horario de cocina 19:00 a 01:30 (cruza medianoche). Fuera de horario se muestra un aviso, sin bloquear el pedido.
- Bebida: nunca se muestra "sin bebida". Solo aparece el texto verde cuando `includes_drink` es verdadero.
- Producto **oculto** (`is_available = false`): no aparece en el menú.
- Producto **agotado** (`is_agotado = true`): se muestra en gris, con badge, sin poder agregarlo.
- Pedidos: número de 3 cifras (100 a 999), único por día. Si el guardado falla, WhatsApp se abre igual y la pantalla avisa.

## Pendientes antes de anunciar el local

- Reemplazar el WhatsApp y el alias de prueba por los reales (desde `/admin`).
- Probar en un celular real: horario de madrugada, agotado, oculto, bebida, transferencia + copiar alias, vuelta desde WhatsApp, login admin.
