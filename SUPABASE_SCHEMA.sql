-- Foodie App — Supabase Schema & RLS Migration
-- Run this in Supabase SQL Editor

-- ============ TABLES ============

create table if not exists public.admin_users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique not null,
  role text not null default 'admin',
  created_at timestamptz default now()
);

create table if not exists public.menu_items (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  description text,
  cat text not null,
  price integer not null,
  image_url text,
  tag text,
  kcal integer,
  rating numeric default 0,
  review_count integer default 0,
  is_available boolean default true,
  prep_time_minutes integer default 30,
  restaurant text default 'Foodie Kitchen',
  created_at timestamptz default now()
);

create table if not exists public.vouchers (
  id uuid default gen_random_uuid() primary key,
  code text unique not null,
  discount_percent integer not null check (discount_percent between 1 and 100),
  max_discount integer,
  min_order integer default 0,
  active boolean default true,
  expires_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  customer_id uuid references auth.users(id),
  customer_name text not null,
  customer_email text,
  delivery_address text,
  status text not null default 'pending',
  subtotal integer not null,
  delivery_fee integer default 0,
  tax integer default 0,
  discount integer default 0,
  total integer not null,
  payment_method text default 'cod',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.order_items (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id),
  name text not null,
  price integer not null,
  qty integer not null,
  size text,
  addons text[],
  special_instructions text
);

create table if not exists public.feedback (
  id uuid default gen_random_uuid() primary key,
  order_id uuid references public.orders(id),
  menu_item_id uuid references public.menu_items(id),
  customer_id uuid references auth.users(id),
  customer_name text,
  rating integer not null check (rating between 1 and 5),
  review text,
  tags text[],
  created_at timestamptz default now()
);

create table if not exists public.login_attempts (
  id uuid default gen_random_uuid() primary key,
  email text not null,
  ip_address text,
  success boolean default false,
  attempted_at timestamptz default now()
);

-- ============ RLS ============

alter table public.admin_users enable row level security;
alter table public.menu_items enable row level security;
alter table public.vouchers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.feedback enable row level security;
alter table public.login_attempts enable row level security;

-- admin_users: only admins can read
create policy "admin_users_select" on public.admin_users for select
  using (exists (select 1 from public.admin_users where id = auth.uid()));

-- menu_items: public read, admin write
create policy "menu_items_public_read" on public.menu_items for select using (true);
create policy "menu_items_admin_insert" on public.menu_items for insert
  with check (exists (select 1 from public.admin_users where id = auth.uid()));
create policy "menu_items_admin_update" on public.menu_items for update
  using (exists (select 1 from public.admin_users where id = auth.uid()));
create policy "menu_items_admin_delete" on public.menu_items for delete
  using (exists (select 1 from public.admin_users where id = auth.uid()));

-- vouchers: public read active, admin write
create policy "vouchers_public_read" on public.vouchers for select using (active = true);
create policy "vouchers_admin_all" on public.vouchers for all
  using (exists (select 1 from public.admin_users where id = auth.uid()));

-- orders: user reads/creates own, admin reads all
create policy "orders_user_select" on public.orders for select
  using (customer_id = auth.uid() or exists (select 1 from public.admin_users where id = auth.uid()));
create policy "orders_user_insert" on public.orders for insert
  with check (customer_id = auth.uid() or customer_id is null);
create policy "orders_admin_update" on public.orders for update
  using (exists (select 1 from public.admin_users where id = auth.uid()));

-- order_items: follow order access
create policy "order_items_select" on public.order_items for select
  using (exists (select 1 from public.orders where id = order_id and (customer_id = auth.uid() or exists (select 1 from public.admin_users where id = auth.uid()))));
create policy "order_items_insert" on public.order_items for insert
  with check (exists (select 1 from public.orders where id = order_id and (customer_id = auth.uid() or customer_id is null)));

-- feedback: public read, user insert own
create policy "feedback_public_read" on public.feedback for select using (true);
create policy "feedback_user_insert" on public.feedback for insert
  with check (customer_id = auth.uid() or customer_id is null);

-- login_attempts: admin read, service insert
create policy "login_attempts_admin_read" on public.login_attempts for select
  using (exists (select 1 from public.admin_users where id = auth.uid()));

-- ============ REALTIME ============
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.menu_items;
alter publication supabase_realtime add table public.feedback;

-- ============ STORAGE ============
insert into storage.buckets (id, name, public) values ('menu-images', 'menu-images', true)
on conflict (id) do nothing;

create policy "menu_images_public_read" on storage.objects for select using (bucket_id = 'menu-images');
create policy "menu_images_admin_write" on storage.objects for insert
  with check (bucket_id = 'menu-images' and exists (select 1 from public.admin_users where id = auth.uid()));
create policy "menu_images_admin_delete" on storage.objects for delete
  using (bucket_id = 'menu-images' and exists (select 1 from public.admin_users where id = auth.uid()));

-- ============ SEED DATA ============
insert into public.menu_items (name, description, cat, price, image_url, tag, kcal, rating, review_count, prep_time_minutes) values
  ('Chicken Biryani', 'Aromatic basmati rice with tender chicken and spices', 'Desi', 450, 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=400', 'Bestseller', 720, 4.8, 120, 35),
  ('Beef Burger', 'Juicy beef patty with cheese and sauce', 'Burgers', 650, 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?w=400', 'Popular', 680, 4.6, 85, 20),
  ('Margherita Pizza', 'Classic tomato, mozzarella, basil', 'Pizza', 950, 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400', 'Veg', 720, 4.7, 60, 25),
  ('Zinger Burger', 'Crispy chicken fillet with mayo', 'Burgers', 550, 'https://images.unsplash.com/photo-1550547660-d9450f859349?w=400', 'Spicy', 560, 4.5, 95, 18),
  ('Chicken Karahi', 'Traditional karahi with fresh tomatoes', 'Desi', 1200, 'https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?w=400', 'Family', 880, 4.9, 140, 40),
  ('Chocolate Lava', 'Warm chocolate cake with molten center', 'Desserts', 350, 'https://images.unsplash.com/photo-1624353365286-3f8d62daad51?w=400', 'Sweet', 380, 4.9, 70, 15)
on conflict do nothing;

insert into public.vouchers (code, discount_percent, max_discount, min_order, active) values
  ('FOODIE10', 10, 200, 500, true),
  ('WELCOME20', 20, 400, 800, true)
on conflict (code) do nothing;
