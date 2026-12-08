-- Fresh disposable local Postgres only. Never run this fixture on production.
create role anon;
create role authenticated;
create schema auth;
create function auth.uid() returns uuid language sql stable as
 $$ select nullif(current_setting('test.auth_uid',true),'')::uuid $$;
create function auth.jwt() returns jsonb language sql stable as
 $$ select jsonb_build_object('role',nullif(current_setting('test.auth_role',true),'')) $$;
create function public.is_admin() returns boolean language sql stable as
 $$ select auth.uid()='10000000-0000-4000-8000-000000000001'::uuid $$;
create table public.master_produk(id bigint primary key,sku text,stok integer,updated_at timestamptz);
create table public.master_produk_variasi(id bigint primary key,produk_id bigint references public.master_produk,sku text,stok integer,updated_at timestamptz);
create table public.orders(id bigint primary key,kode_order text,status text,status_pembayaran text,nomor_resi text,created_at timestamptz,updated_at timestamptz);
create table public.order_items(id bigint primary key,order_id bigint references public.orders,produk_id bigint,variasi_id bigint,sku text,nama_produk text,nama_variasi text,qty integer);
create table public.garapan_penjahit(id bigint primary key,sku text,produk text,penjahit text);
create table public.garapan_setoran(id bigint primary key,garapan_id bigint references public.garapan_penjahit,status text,approved_at timestamptz,jumlah_diajukan integer);
