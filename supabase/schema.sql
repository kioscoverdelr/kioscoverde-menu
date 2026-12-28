-- Kiosco Verde: tablas, administradores, RLS y bucket de imágenes.
-- Ejecutar completo en el SQL Editor de Supabase (se puede volver a correr).
-- Después correr supabase/seed.sql.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- tablas

create table if not exists store_settings (
  id uuid primary key default gen_random_uuid(),
  store_name text not null,
  whatsapp_number text not null,
  transfer_alias text not null,
  opening_time text not null,
  closing_time text not null,
  updated_at timestamptz not null default now()
);

create unique index if not exists store_settings_singleton on store_settings ((true));

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists subcategories (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references categories (id) on delete cascade,
  name text not null,
  note text,
  sort_order integer not null default 0,
  is_active boolean not null default true
);

create table if not exists products (
  id uuid primary key default gen_random_uuid(),
  subcategory_id uuid not null references subcategories (id) on delete cascade,
  name text not null,
  description text,
  price integer not null check (price >= 0),
  image_url text,
  includes_drink boolean not null default false,
  drink_label text,
  is_promo boolean not null default false,
  is_available boolean not null default true,
  is_agotado boolean not null default false,
  sort_order integer not null default 0,
  options jsonb
);

create table if not exists orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer not null check (order_number between 100 and 999),
  business_day date not null,
  customer_name text not null,
  payment_method text not null check (payment_method in ('efectivo', 'transferencia')),
  transfer_alias text,
  general_note text,
  total integer not null check (total >= 0),
  created_at timestamptz not null default now(),
  unique (business_day, order_number)
);

create table if not exists order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references orders (id) on delete cascade,
  product_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price integer not null check (unit_price >= 0),
  note text,
  drink_label text
);

-- Administradores: solo los user_id cargados acá pueden escribir.
create table if not exists admins (
  user_id uuid primary key references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------- función de administrador

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

revoke execute on function public.is_admin() from public;
revoke execute on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;

-- ---------------------------------------------------------------- RLS

alter table store_settings enable row level security;
alter table categories enable row level security;
alter table subcategories enable row level security;
alter table products enable row level security;
alter table orders enable row level security;
alter table order_items enable row level security;
alter table admins enable row level security;

drop policy if exists "public read settings" on store_settings;
create policy "public read settings" on store_settings
  for select to anon, authenticated using (true);

drop policy if exists "admin write settings" on store_settings;
create policy "admin write settings" on store_settings
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read active categories" on categories;
create policy "public read active categories" on categories
  for select to anon using (is_active = true);

drop policy if exists "admin read categories" on categories;
create policy "admin read categories" on categories
  for select to authenticated using (public.is_admin());

drop policy if exists "admin write categories" on categories;
create policy "admin write categories" on categories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read active subcategories" on subcategories;
create policy "public read active subcategories" on subcategories
  for select to anon using (is_active = true);

drop policy if exists "admin read subcategories" on subcategories;
create policy "admin read subcategories" on subcategories
  for select to authenticated using (public.is_admin());

drop policy if exists "admin write subcategories" on subcategories;
create policy "admin write subcategories" on subcategories
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read available products" on products;
-- Un producto es público solo si está disponible y su subcategoría y categoría están activas.
create policy "public read available products" on products
  for select to anon using (
    is_available = true
    and exists (
      select 1
      from subcategories s
      join categories c on c.id = s.category_id
      where s.id = products.subcategory_id
        and s.is_active = true
        and c.is_active = true
    )
  );

drop policy if exists "admin read products" on products;
create policy "admin read products" on products
  for select to authenticated using (public.is_admin());

drop policy if exists "admin write products" on products;
create policy "admin write products" on products
  for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Pedidos: no hay policy de insert para anon ni authenticated.
-- Se guardan con la service role desde el servidor (que ignora RLS).
drop policy if exists "admin read orders" on orders;
create policy "admin read orders" on orders
  for select to authenticated using (public.is_admin());

drop policy if exists "admin read order items" on order_items;
create policy "admin read order items" on order_items
  for select to authenticated using (public.is_admin());

drop policy if exists "admin reads own admin row" on admins;
create policy "admin reads own admin row" on admins
  for select to authenticated using (user_id = auth.uid());

-- ------------------------------------------------------------- permisos

grant usage on schema public to anon, authenticated, service_role;
-- El servidor guarda pedidos con la service role (ver src/app/actions/order.ts).
grant select, insert, delete on orders, order_items to service_role;
grant select on store_settings, categories, subcategories, products to anon;
grant select, insert, update, delete on store_settings, categories, subcategories, products to authenticated;
grant select on orders, order_items, admins to authenticated;

-- ---------------------------------------------------------- imágenes

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('menu-images', 'menu-images', true, 2097152, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "public read menu images" on storage.objects;
create policy "public read menu images" on storage.objects
  for select to anon, authenticated using (bucket_id = 'menu-images');

drop policy if exists "admin insert menu images" on storage.objects;
create policy "admin insert menu images" on storage.objects
  for insert to authenticated with check (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admin update menu images" on storage.objects;
create policy "admin update menu images" on storage.objects
  for update to authenticated using (bucket_id = 'menu-images' and public.is_admin());

drop policy if exists "admin delete menu images" on storage.objects;
create policy "admin delete menu images" on storage.objects
  for delete to authenticated using (bucket_id = 'menu-images' and public.is_admin());

-- ------------------------------------------------------------ alta admin
-- 1) En Supabase: Authentication > Providers > Email > desactivar
--    "Allow new users to sign up" para que nadie se registre solo.
-- 2) Crear el usuario en Authentication > Users (email y contraseña).
-- 3) Darle permisos de administrador (reemplazar el email):
--
--    insert into admins (user_id)
--    select id from auth.users where email = 'tu-email@ejemplo.com'
--    on conflict do nothing;
