-- Quicko.com database schema. Run once in Supabase SQL Editor on a new project.
create extension if not exists pgcrypto;
create type public.app_role as enum ('customer','admin');
create type public.order_status as enum ('pending','confirmed','processing','shipped','delivered','cancelled','returned');
create type public.payment_method as enum ('cod','bkash','nagad','bank');
create type public.payment_status as enum ('pending','paid','failed','refunded');
create type public.delivery_method as enum ('own_team','courier');
create table public.profiles(id uuid primary key references auth.users(id) on delete cascade, full_name text, phone text, role public.app_role not null default 'customer', created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create table public.categories(id uuid primary key default gen_random_uuid(),name text not null unique,slug text not null unique,is_active boolean not null default true,created_at timestamptz not null default now());
create table public.products(id uuid primary key default gen_random_uuid(),category_id uuid references public.categories(id) on delete set null,name text not null,slug text not null unique,description text not null default '',image_urls text[] not null default '{}',price_bdt integer not null check(price_bdt>=0),compare_at_price_bdt integer check(compare_at_price_bdt is null or compare_at_price_bdt>=price_bdt),stock_quantity integer not null default 0 check(stock_quantity>=0),sku text unique,sizes text[] not null default '{}',size_prices jsonb not null default '{}'::jsonb,is_active boolean not null default true,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.store_settings(id boolean primary key default true check(id=true),store_name text not null default 'Quicko.com',currency text not null default 'BDT' check(currency='BDT'),delivery_fee_bdt integer not null default 60 check(delivery_fee_bdt>=0),free_delivery_threshold_bdt integer check(free_delivery_threshold_bdt is null or free_delivery_threshold_bdt>=0),support_phone text,support_email text,updated_at timestamptz not null default now());
insert into public.store_settings(id) values(true) on conflict(id) do nothing;
create table public.orders(id uuid primary key default gen_random_uuid(),order_number text not null unique default ('QK-'||upper(substr(replace(gen_random_uuid()::text,'-',''),1,10))),customer_id uuid references auth.users(id),customer_name text not null,customer_phone text not null,shipping_address text not null,shipping_district text not null,shipping_postcode text,subtotal_bdt integer not null check(subtotal_bdt>=0),delivery_fee_bdt integer not null check(delivery_fee_bdt>=0),total_bdt integer not null check(total_bdt=subtotal_bdt+delivery_fee_bdt),payment_method public.payment_method not null,payment_status public.payment_status not null default 'pending',order_status public.order_status not null default 'pending',delivery_method public.delivery_method,courier_name text,tracking_number text,customer_note text,gateway_transaction_id text,created_at timestamptz not null default now(),updated_at timestamptz not null default now());
create table public.order_items(id uuid primary key default gen_random_uuid(),order_id uuid not null references public.orders(id) on delete cascade,product_id uuid references public.products(id) on delete set null,product_name text not null,unit_price_bdt integer not null check(unit_price_bdt>=0),quantity integer not null check(quantity>0),size text,line_total_bdt integer generated always as(unit_price_bdt*quantity) stored);
create index products_active_idx on public.products(is_active,created_at desc);
create index orders_customer_idx on public.orders(customer_id,created_at desc);
create index orders_status_idx on public.orders(order_status,created_at desc);
create index order_items_order_idx on public.order_items(order_id);
create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path='' as $$ begin insert into public.profiles(id,full_name,phone) values(new.id,coalesce(new.raw_user_meta_data->>'full_name',''),new.phone) on conflict(id) do nothing; return new; end; $$;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();
create or replace function public.is_admin() returns boolean language sql stable security definer set search_path='' as $$ select exists(select 1 from public.profiles p where p.id=auth.uid() and p.role='admin'); $$;
revoke all on function public.is_admin() from public; grant execute on function public.is_admin() to authenticated;
alter table public.profiles enable row level security; alter table public.categories enable row level security; alter table public.products enable row level security; alter table public.store_settings enable row level security; alter table public.orders enable row level security; alter table public.order_items enable row level security;
create policy "profiles select own or admin" on public.profiles for select to authenticated using(id=auth.uid() or public.is_admin());
create policy "profiles update own or admin" on public.profiles for update to authenticated using(id=auth.uid() or public.is_admin()) with check(id=auth.uid() or public.is_admin());
revoke update on public.profiles from authenticated; grant update(full_name,phone,updated_at) on public.profiles to authenticated;
create policy "public read active categories" on public.categories for select to anon,authenticated using(is_active or public.is_admin());
create policy "admin manage categories" on public.categories for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read active products" on public.products for select to anon,authenticated using(is_active or public.is_admin());
create policy "admin manage products" on public.products for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "public read store settings" on public.store_settings for select to anon,authenticated using(true);
create policy "admin manage store settings" on public.store_settings for all to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "customer read own orders admin all" on public.orders for select to authenticated using(customer_id=auth.uid() or public.is_admin());
create policy "admin update orders" on public.orders for update to authenticated using(public.is_admin()) with check(public.is_admin());
create policy "customer read own order items admin all" on public.order_items for select to authenticated using(exists(select 1 from public.orders o where o.id=order_id and (o.customer_id=auth.uid() or public.is_admin())));
create policy "admin manage order items" on public.order_items for all to authenticated using(public.is_admin()) with check(public.is_admin());
create or replace function public.place_order(p_items jsonb,p_customer_name text,p_customer_phone text,p_shipping_address text,p_shipping_district text,p_shipping_postcode text default null,p_payment_method public.payment_method default 'cod',p_customer_note text default null)
returns table(order_id uuid,order_number text,total_bdt integer) language plpgsql security definer set search_path='' as $$
declare v_uid uuid:=auth.uid(); v_item jsonb; v_product public.products%rowtype; v_qty integer; v_subtotal integer:=0; v_delivery integer:=0; v_order public.orders%rowtype; v_count integer:=0;
begin
 if p_payment_method not in ('cod','bkash','nagad','bank') then raise exception 'Invalid payment method'; end if;
 if p_customer_name is null or length(trim(p_customer_name))<2 then raise exception 'Valid customer name required'; end if;
 if p_customer_phone is null or length(trim(p_customer_phone))<8 then raise exception 'Valid phone required'; end if;
 if p_shipping_address is null or length(trim(p_shipping_address))<5 then raise exception 'Valid address required'; end if;
 if p_shipping_district is null or length(trim(p_shipping_district))<2 then raise exception 'District required'; end if;
 if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Invalid cart'; end if;
 for v_item in select value from jsonb_array_elements(p_items) loop
   if not(v_item?'product_id' and v_item?'quantity') then raise exception 'Invalid item'; end if;
   v_qty:=(v_item->>'quantity')::integer; if v_qty<1 or v_qty>100 then raise exception 'Invalid quantity'; end if;
   select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
   if not found then raise exception 'Product unavailable'; end if;
   if v_product.stock_quantity<v_qty then raise exception 'Insufficient stock for %',v_product.name; end if;
   v_subtotal:=v_subtotal+v_product.price_bdt*v_qty; v_count:=v_count+1;
 end loop;
 if v_count<>(select count(distinct value->>'product_id') from jsonb_array_elements(p_items)) then raise exception 'Duplicate product items are not allowed'; end if;
 select s.delivery_fee_bdt into v_delivery from public.store_settings s where s.id=true; v_delivery:=coalesce(v_delivery,60);
 if exists(select 1 from public.store_settings s where s.id=true and s.free_delivery_threshold_bdt is not null and v_subtotal>=s.free_delivery_threshold_bdt) then v_delivery:=0; end if;
 insert into public.orders(customer_id,customer_name,customer_phone,shipping_address,shipping_district,shipping_postcode,subtotal_bdt,delivery_fee_bdt,total_bdt,payment_method,customer_note)
 values(v_uid,trim(p_customer_name),trim(p_customer_phone),trim(p_shipping_address),trim(p_shipping_district),nullif(trim(coalesce(p_shipping_postcode,'')),''),v_subtotal,v_delivery,v_subtotal+v_delivery,p_payment_method,nullif(trim(coalesce(p_customer_note,'')),''))
 returning * into v_order;
 for v_item in select value from jsonb_array_elements(p_items) loop
   v_qty:=(v_item->>'quantity')::integer; select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
   insert into public.order_items(order_id,product_id,product_name,unit_price_bdt,quantity) values(v_order.id,v_product.id,v_product.name,v_product.price_bdt,v_qty);
   update public.products set stock_quantity=stock_quantity-v_qty,updated_at=now() where id=v_product.id;
 end loop;
 return query select v_order.id,v_order.order_number,v_order.total_bdt;
end; $$;
revoke all on function public.place_order(jsonb,text,text,text,text,text,public.payment_method,text) from public;
grant execute on function public.place_order(jsonb,text,text,text,text,text,public.payment_method,text) to anon,authenticated;
