# Supabase Setup (Foodie App)

Run this SQL in your Supabase project SQL Editor to create the required tables.

```sql
-- Menu table (dishes)
create table if not exists public.menu (
  id uuid default gen_random_uuid() primary key,
  name text not null,
  cat text not null,
  price integer not null,        -- price in PKR
  rating numeric default 4.5,
  img text,
  tag text,
  kcal integer,
  created_at timestamptz default now()
);

-- Orders table (placed by customers)
create table if not exists public.orders (
  id uuid default gen_random_uuid() primary key,
  customer_name text not null,
  customer_email text,
  total integer not null,        -- total in PKR
  items_count integer default 0,
  status text default 'preparing',
  items jsonb default '[]'::jsonb,
  created_at timestamptz default now()
);

-- Enable Realtime (optional, for live updates)
alter publication supabase_realtime add table public.menu;
alter publication supabase_realtime add table public.orders;

-- Allow public read on menu, and insert/read on orders (adjust RLS as needed)
alter table public.menu enable row level security;
alter table public.orders enable row level security;

create policy "menu public read" on public.menu for select using ( true );
create policy "orders public insert" on public.orders for insert with check ( true );
create policy "orders public read" on public.orders for select using ( true );
create policy "orders public update" on public.orders for update using ( true );
```

## Admin login
Create an admin user in Supabase Authentication (Users → Add user), then use that email/password at `/admin` on the live site.

## Environment
Add to `.env` (and your GitHub Pages / hosting env):
```
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

Prices are displayed in PKR. Admin portal: click "Admin" in the nav, log in, then manage menu and view orders.
