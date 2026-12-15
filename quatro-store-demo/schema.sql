-- QuaTro Store admin panel (demo, sample data only)
-- Supabase / PostgreSQL schema with Row Level Security.
-- Run this in the SQL editor of a fresh Supabase project.

-- 1. Staff profiles, linked to Supabase Auth users
create table public.staff (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       text not null default 'support'
             check (role in ('owner', 'manager', 'support')),
  created_at timestamptz not null default now()
);

-- 2. Customers
create table public.customers (
  id         bigint generated always as identity primary key,
  full_name  text not null,
  email      text not null unique,
  city       text,
  country    text,
  created_at timestamptz not null default now()
);

-- 3. Products
create table public.products (
  id         bigint generated always as identity primary key,
  name       text not null,
  sku        text not null unique,
  price_eur  numeric(8,2) not null check (price_eur >= 0),
  stock      integer not null default 0 check (stock >= 0),
  active     boolean not null default true
);

-- 4. Orders and their lines
create table public.orders (
  id           bigint generated always as identity primary key,
  customer_id  bigint not null references public.customers (id),
  status       text not null default 'new'
               check (status in ('new', 'packing', 'shipped', 'delivered', 'cancelled')),
  total_eur    numeric(10,2) not null default 0,
  assigned_to  uuid references public.staff (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table public.order_items (
  order_id    bigint not null references public.orders (id) on delete cascade,
  product_id  bigint not null references public.products (id),
  quantity    integer not null check (quantity > 0),
  unit_eur    numeric(8,2) not null,
  primary key (order_id, product_id)
);

create index on public.orders (status);
create index on public.orders (customer_id);

-- Helper: role of the signed-in staff member
create or replace function public.my_role()
returns text
language sql stable security definer set search_path = public
as $$ select role from public.staff where id = auth.uid() $$;

-- Keep updated_at fresh
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;

create trigger orders_touch before update on public.orders
for each row execute function public.touch_updated_at();

-- Row Level Security: nothing is readable unless a policy allows it
alter table public.staff       enable row level security;
alter table public.customers   enable row level security;
alter table public.products    enable row level security;
alter table public.orders      enable row level security;
alter table public.order_items enable row level security;

-- Staff: the team is visible to staff, only the owner changes roles
create policy "staff read team" on public.staff
  for select to authenticated using (my_role() is not null);
create policy "owner manages team" on public.staff
  for all to authenticated
  using (my_role() = 'owner') with check (my_role() = 'owner');

-- Products: all staff read, owner and manager edit
create policy "staff read products" on public.products
  for select to authenticated using (my_role() is not null);
create policy "managers edit products" on public.products
  for all to authenticated
  using (my_role() in ('owner', 'manager'))
  with check (my_role() in ('owner', 'manager'));

-- Customers: all staff read, owner and manager edit
create policy "staff read customers" on public.customers
  for select to authenticated using (my_role() is not null);
create policy "managers edit customers" on public.customers
  for all to authenticated
  using (my_role() in ('owner', 'manager'))
  with check (my_role() in ('owner', 'manager'));

-- Orders: owner and manager see all; support sees and updates
-- only the orders assigned to them
create policy "read orders" on public.orders
  for select to authenticated
  using (my_role() in ('owner', 'manager') or assigned_to = auth.uid());
create policy "update orders" on public.orders
  for update to authenticated
  using (my_role() in ('owner', 'manager') or assigned_to = auth.uid())
  with check (my_role() in ('owner', 'manager') or assigned_to = auth.uid());
create policy "managers create orders" on public.orders
  for insert to authenticated
  with check (my_role() in ('owner', 'manager'));
create policy "owner deletes orders" on public.orders
  for delete to authenticated using (my_role() = 'owner');

-- Support may change only the status of their orders.
-- RLS decides WHICH rows a user can update, not WHICH columns,
-- so this trigger blocks every other column for the support role.
create or replace function public.orders_support_status_only()
returns trigger language plpgsql
set search_path = public
as $$
begin
  if my_role() = 'support' and (
       new.id          is distinct from old.id
    or new.customer_id is distinct from old.customer_id
    or new.total_eur   is distinct from old.total_eur
    or new.assigned_to is distinct from old.assigned_to
    or new.created_at  is distinct from old.created_at
  ) then
    raise exception 'Support staff can only change the order status'
      using errcode = '42501';  -- insufficient_privilege
  end if;
  return new;
end $$;

create trigger orders_support_status_only before update on public.orders
for each row execute function public.orders_support_status_only();

-- Order lines follow the visibility of their order
create policy "read order items" on public.order_items
  for select to authenticated
  using (exists (select 1 from public.orders o where o.id = order_id));
create policy "managers edit order items" on public.order_items
  for all to authenticated
  using (my_role() in ('owner', 'manager'))
  with check (my_role() in ('owner', 'manager'));
