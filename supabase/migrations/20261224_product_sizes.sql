-- Product size options and selected size on order items.
-- Run this once in Supabase SQL Editor before using size-enabled products.

alter table public.products
  add column if not exists sizes text[] not null default '{}';

alter table public.products
  add column if not exists size_prices jsonb not null default '{}'::jsonb;

alter table public.order_items
  add column if not exists size text;

create or replace function public.place_order(
  p_items jsonb,
  p_customer_name text,
  p_customer_phone text,
  p_shipping_address text,
  p_shipping_district text,
  p_shipping_postcode text default null,
  p_payment_method public.payment_method default 'cod',
  p_customer_note text default null
)
returns table(order_id uuid,order_number text,total_bdt integer)
language plpgsql security definer set search_path='' as $$
declare
  v_uid uuid:=auth.uid();
  v_item jsonb;
  v_product public.products%rowtype;
  v_qty integer;
  v_size text;
  v_unit_price integer;
  v_subtotal integer:=0;
  v_delivery integer:=0;
  v_order public.orders%rowtype;
  v_count integer:=0;
  v_distinct integer:=0;
begin
  if p_payment_method not in ('cod','bkash','nagad','bank') then raise exception 'Invalid payment method'; end if;
  if p_customer_name is null or length(trim(p_customer_name))<2 then raise exception 'Valid customer name required'; end if;
  if p_customer_phone is null or length(trim(p_customer_phone))<8 then raise exception 'Valid phone required'; end if;
  if p_shipping_address is null or length(trim(p_shipping_address))<5 then raise exception 'Valid address required'; end if;
  if p_shipping_district is null or length(trim(p_shipping_district))<2 then raise exception 'District required'; end if;
  if p_items is null or jsonb_typeof(p_items)<>'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Invalid cart'; end if;

  for v_item in select value from jsonb_array_elements(p_items) loop
    if not(v_item?'product_id' and v_item?'quantity') then raise exception 'Invalid item'; end if;
    v_qty:=(v_item->>'quantity')::integer;
    if v_qty<1 or v_qty>100 then raise exception 'Invalid quantity'; end if;
    v_size:=nullif(trim(coalesce(v_item->>'size','')), '');
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid and is_active=true for update;
    if not found then raise exception 'Product unavailable'; end if;
    if coalesce(array_length(v_product.sizes,1),0)>0 and (v_size is null or not(v_size=any(v_product.sizes))) then raise exception 'Please select a valid size for %',v_product.name; end if;
    v_unit_price:=coalesce((v_product.size_prices->>v_size)::integer,v_product.price_bdt);
    if v_unit_price<0 then raise exception 'Invalid product price'; end if;
    if v_product.stock_quantity<v_qty then raise exception 'Insufficient stock for %',v_product.name; end if;
    v_subtotal:=v_subtotal+v_unit_price*v_qty;
    v_count:=v_count+1;
  end loop;

  select count(*) into v_distinct from (select distinct value->>'product_id',coalesce(value->>'size','') from jsonb_array_elements(p_items)) x;
  if v_count<>v_distinct then raise exception 'Duplicate product and size items are not allowed'; end if;

  select s.delivery_fee_bdt into v_delivery from public.store_settings s where s.id=true;
  v_delivery:=coalesce(v_delivery,60);
  if exists(select 1 from public.store_settings s where s.id=true and s.free_delivery_threshold_bdt is not null and v_subtotal>=s.free_delivery_threshold_bdt) then v_delivery:=0; end if;

  insert into public.orders(customer_id,customer_name,customer_phone,shipping_address,shipping_district,shipping_postcode,subtotal_bdt,delivery_fee_bdt,total_bdt,payment_method,customer_note)
  values(v_uid,trim(p_customer_name),trim(p_customer_phone),trim(p_shipping_address),trim(p_shipping_district),nullif(trim(coalesce(p_shipping_postcode,'')),''),v_subtotal,v_delivery,v_subtotal+v_delivery,p_payment_method,nullif(trim(coalesce(p_customer_note,'')),''))
  returning * into v_order;

  for v_item in select value from jsonb_array_elements(p_items) loop
    v_qty:=(v_item->>'quantity')::integer;
    v_size:=nullif(trim(coalesce(v_item->>'size','')), '');
    select * into v_product from public.products where id=(v_item->>'product_id')::uuid for update;
    v_unit_price:=coalesce((v_product.size_prices->>v_size)::integer,v_product.price_bdt);
    insert into public.order_items(order_id,product_id,product_name,unit_price_bdt,quantity,size)
    values(v_order.id,v_product.id,v_product.name,v_unit_price,v_qty,v_size);
    update public.products set stock_quantity=stock_quantity-v_qty,updated_at=now() where id=v_product.id;
  end loop;
  return query select v_order.id,v_order.order_number,v_order.total_bdt;
end; $$;

revoke all on function public.place_order(jsonb,text,text,text,text,text,public.payment_method,text) from public;
grant execute on function public.place_order(jsonb,text,text,text,text,text,public.payment_method,text) to anon,authenticated;
