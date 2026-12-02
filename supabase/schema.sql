-- Execute no SQL Editor do Supabase. Crie também um bucket público "perfumes" em Storage.
create table products(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users,
 name text not null,brand text,cost numeric(12,2) not null default 0 check(cost>=0),price numeric(12,2) not null check(price>=0),
 stock int not null default 0 check(stock>=0),photo_url text,created_at timestamptz default now());
create table customers(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users,
 name text not null,phone text,created_at timestamptz default now());
create table sales(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users,
 client_id uuid not null,customer_id uuid references customers,payment text not null check(payment in('pix','dinheiro','credito','debito','fiado')),
 total numeric(12,2) not null,cost_total numeric(12,2) not null,created_at timestamptz default now(),unique(user_id,client_id));
create table sale_items(id uuid primary key default gen_random_uuid(),sale_id uuid not null references sales on delete cascade,
 product_id uuid not null references products,qty int not null check(qty>0),unit_price numeric(12,2) not null,unit_cost numeric(12,2) not null);
create table purchases(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users,
 client_id uuid not null,product_id uuid not null references products,qty int not null check(qty>0),unit_cost numeric(12,2) not null check(unit_cost>=0),
 created_at timestamptz default now(),unique(user_id,client_id));
create table expenses(id uuid primary key default gen_random_uuid(),user_id uuid not null default auth.uid() references auth.users,
 client_id uuid not null,description text not null,category text,amount numeric(12,2) not null check(amount>0),
 created_at timestamptz default now(),unique(user_id,client_id));
do $$ declare t text; begin foreach t in array array['products','customers','sales','sale_items','purchases','expenses'] loop
 execute format('alter table %I enable row level security',t); end loop; end $$;
create policy own_products on products for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own_customers on customers for all using(user_id=auth.uid()) with check(user_id=auth.uid());
create policy own_sales on sales for select using(user_id=auth.uid());
create policy own_items on sale_items for select using(exists(select 1 from sales s where s.id=sale_id and s.user_id=auth.uid()));
create policy own_purchases on purchases for select using(user_id=auth.uid());
create policy own_expenses on expenses for all using(user_id=auth.uid()) with check(user_id=auth.uid());

-- Venda atômica e idempotente (client_id evita duplicidade em reenvio/duplo toque). items: [{product_id,qty}]
create function register_sale(p_client uuid,p_customer uuid,p_payment text,p_items jsonb) returns uuid
language plpgsql security invoker as $$
declare sid uuid; it jsonb; p products; tot numeric:=0; ct numeric:=0;
begin
 select id into sid from sales where user_id=auth.uid() and client_id=p_client; if found then return sid; end if;
 insert into sales(client_id,customer_id,payment,total,cost_total) values(p_client,p_customer,p_payment,0,0) returning id into sid;
 for it in select * from jsonb_array_elements(p_items) loop
  select * into p from products where id=(it->>'product_id')::uuid and user_id=auth.uid() for update;
  if not found then raise exception 'Produto não encontrado'; end if;
  if p.stock<(it->>'qty')::int then raise exception 'Estoque insuficiente: %',p.name; end if;
  update products set stock=stock-(it->>'qty')::int where id=p.id;
  insert into sale_items(sale_id,product_id,qty,unit_price,unit_cost) values(sid,p.id,(it->>'qty')::int,p.price,p.cost);
  tot:=tot+p.price*(it->>'qty')::int; ct:=ct+p.cost*(it->>'qty')::int;
 end loop;
 update sales set total=tot,cost_total=ct where id=sid; return sid;
end $$;

-- Compra: soma estoque e recalcula custo médio ponderado.
create function register_purchase(p_client uuid,p_product uuid,p_qty int,p_cost numeric) returns uuid
language plpgsql security invoker as $$
declare pid uuid; p products;
begin
 select id into pid from purchases where user_id=auth.uid() and client_id=p_client; if found then return pid; end if;
 select * into p from products where id=p_product and user_id=auth.uid() for update;
 if not found then raise exception 'Produto não encontrado'; end if;
 insert into purchases(client_id,product_id,qty,unit_cost) values(p_client,p_product,p_qty,p_cost) returning id into pid;
 update products set cost=round((p.cost*p.stock+p_cost*p_qty)/(p.stock+p_qty),2),stock=p.stock+p_qty where id=p.id;
 return pid;
end $$;

-- Indicadores. saldo = recebido - compras - despesas; lucro = faturamento - custo das vendas - despesas
create function dashboard() returns json language sql security invoker as $$
 select json_build_object(
  'revenue',coalesce((select sum(total) from sales),0),
  'cogs',coalesce((select sum(cost_total) from sales),0),
  'invested',coalesce((select sum(qty*unit_cost) from purchases),0),
  'expenses',coalesce((select sum(amount) from expenses),0),
  'received',coalesce((select sum(total) from sales where payment<>'fiado'),0),
  'stock',coalesce((select sum(stock) from products),0));
$$;
create function daily_flow(p_days int default 14) returns table(day date,revenue numeric,outflow numeric) language sql security invoker as $$
 select d::date,coalesce((select sum(total) from sales where created_at::date=d::date),0),
  coalesce((select sum(qty*unit_cost) from purchases where created_at::date=d::date),0)+coalesce((select sum(amount) from expenses where created_at::date=d::date),0)
 from generate_series(current_date-(p_days-1),current_date,'1 day') d order by 1;
$$;
