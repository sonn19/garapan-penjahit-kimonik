-- No historical receipts are replayed into inventory. Only newly approved
-- sewing batches, after this deployment, can post to saleable stock.
create schema kimonik_ops_private;
revoke all on schema kimonik_ops_private from public, anon, authenticated;

create table kimonik_ops_private.fulfillment_setup (
 singleton boolean primary key default true check (singleton),
 enabled_from timestamptz not null default now()
);
insert into kimonik_ops_private.fulfillment_setup default values;

create table kimonik_ops_private.fulfillment_ledger (
 request_id uuid primary key,
 setoran_id bigint references public.garapan_setoran(id) on delete restrict,
 order_item_id bigint references public.order_items(id) on delete restrict,
 order_id bigint references public.orders(id) on delete restrict,
 produk_id bigint not null references public.master_produk(id) on delete restrict,
 variasi_id bigint references public.master_produk_variasi(id) on delete restrict,
 qty_order integer not null check (qty_order >= 0),
 qty_stok integer not null check (qty_stok >= 0),
 created_by uuid not null,
 created_at timestamptz not null default now(),
 released_at timestamptz,
 check (qty_order > 0 or qty_stok > 0),
 check ((order_item_id is not null) = (qty_order > 0)),
 check ((order_id is not null) = (qty_order > 0)),
 check (setoran_id is not null or qty_stok = 0),
 check (released_at is null or qty_order > 0)
);
alter table kimonik_ops_private.fulfillment_setup enable row level security;
alter table kimonik_ops_private.fulfillment_ledger enable row level security;
create index fulfillment_by_setoran on kimonik_ops_private.fulfillment_ledger(setoran_id) where setoran_id is not null;
create index fulfillment_open_by_item on kimonik_ops_private.fulfillment_ledger(order_item_id) where order_item_id is not null and released_at is null;
create index fulfillment_open_by_order on kimonik_ops_private.fulfillment_ledger(order_id) where order_id is not null and released_at is null;

-- Exact identity only. Parent SKU is not a size when variants exist.
create function kimonik_ops_private.catalog_candidates(p_sku text)
returns table(produk_id bigint,variasi_id bigint,stok integer)
language sql stable set search_path='' as $$
 select v.produk_id,v.id,v.stok from public.master_produk_variasi v
 where nullif(trim(p_sku),'') is not null and upper(trim(v.sku))=upper(trim(p_sku))
 union all
 select p.id,null::bigint,p.stok from public.master_produk p
 where nullif(trim(p_sku),'') is not null and upper(trim(p.sku))=upper(trim(p_sku))
   and not exists(select 1 from public.master_produk_variasi v where v.produk_id=p.id)
$$;

create function kimonik_ops_private.change_stock(p_produk bigint,p_variasi bigint,p_delta bigint)
returns void language plpgsql set search_path='' as $$
declare affected bigint;
begin
 if p_delta=0 then return; end if;
 if p_variasi is not null then
  update public.master_produk_variasi set stok=(stok::bigint+p_delta)::integer,updated_at=now()
  where id=p_variasi and produk_id=p_produk and stok::bigint+p_delta between 0 and 2147483647;
 else
  update public.master_produk set stok=(stok::bigint+p_delta)::integer,updated_at=now()
  where id=p_produk and stok::bigint+p_delta between 0 and 2147483647;
 end if;
 get diagnostics affected=row_count;
 if affected<>1 then raise exception 'Stok tidak cukup atau belum tercatat. Periksa stok produk dan coba lagi.'; end if;
end;
$$;

create function public.kimonik_alokasi_jahitan(
 p_setoran_id bigint,p_order_item_id bigint,p_qty_order integer,p_qty_stok integer,p_request_id uuid
) returns jsonb language plpgsql security definer set search_path='' as $$
declare
 batch public.garapan_setoran;
 job public.garapan_penjahit;
 item public.order_items;
 ord public.orders;
 saved kimonik_ops_private.fulfillment_ledger;
 product_id bigint;
 variant_id bigint;
 match_count bigint;
 prior_qty bigint;
 target_order bigint;
 target_job bigint;
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Akses ditolak'; end if;
 if p_request_id is null or p_qty_order is null or p_qty_stok is null or
    p_qty_order<0 or p_qty_stok<0 or p_qty_order::bigint+p_qty_stok<=0 or
    ((p_order_item_id is not null)<>(p_qty_order>0)) or (p_setoran_id is null and p_qty_stok<>0)
 then raise exception 'Isi tujuan dan jumlah yang valid'; end if;

 perform pg_advisory_xact_lock(hashtextextended(p_request_id::text,20261208));
 select * into saved from kimonik_ops_private.fulfillment_ledger where request_id=p_request_id;
 if found then
  if saved.setoran_id is distinct from p_setoran_id or saved.order_item_id is distinct from p_order_item_id
    or saved.qty_order<>p_qty_order or saved.qty_stok<>p_qty_stok
  then raise exception 'Permintaan ini sudah digunakan untuk data lain'; end if;
  return jsonb_build_object('success',true,'idempotent',true);
 end if;

 if p_order_item_id is not null then
  select order_id into target_order from public.order_items where id=p_order_item_id;
  select * into ord from public.orders where id=target_order for update;
  if not found or coalesce(upper(trim(ord.status)),'') in ('DIKIRIM','SELESAI','DIBATALKAN')
  then raise exception 'Pesanan tidak aktif atau sudah dikirim'; end if;
  select * into item from public.order_items where id=p_order_item_id and order_id=target_order for update;
  if not found or item.qty is null or item.qty<=0
  then raise exception 'Item pesanan atau jumlahnya tidak valid'; end if;
  select coalesce(sum(qty_order),0) into prior_qty from kimonik_ops_private.fulfillment_ledger
  where order_item_id=item.id and released_at is null;
  if prior_qty+p_qty_order>item.qty then raise exception 'Alokasi melebihi sisa kebutuhan pesanan'; end if;
 end if;

 if p_setoran_id is not null then
  select garapan_id into target_job from public.garapan_setoran where id=p_setoran_id;
  select * into job from public.garapan_penjahit where id=target_job for share;
  if not found then raise exception 'Garapan tidak ditemukan'; end if;
  select * into batch from public.garapan_setoran where id=p_setoran_id and garapan_id=target_job for update;
  if not found or batch.status is distinct from 'Disetujui'
    or batch.approved_at is null or batch.approved_at < (select enabled_from from kimonik_ops_private.fulfillment_setup)
  then raise exception 'Hanya setoran yang disetujui setelah fitur aktif yang dapat dialokasikan'; end if;
  select coalesce(sum(qty_order::bigint+qty_stok),0) into prior_qty
  from kimonik_ops_private.fulfillment_ledger where setoran_id=batch.id;
  if batch.jumlah_diajukan is null or prior_qty+p_qty_order::bigint+p_qty_stok>batch.jumlah_diajukan
  then raise exception 'Alokasi melebihi sisa setoran'; end if;
  select count(*),min(produk_id),min(variasi_id) into match_count,product_id,variant_id
  from kimonik_ops_private.catalog_candidates(job.sku);
  if match_count<>1 then raise exception 'SKU setoran belum cocok dengan tepat satu barang/varian'; end if;
  if p_order_item_id is not null and
     (nullif(trim(item.sku),'') is null or upper(trim(item.sku)) is distinct from upper(trim(job.sku))
      or item.produk_id is distinct from product_id or item.variasi_id is distinct from variant_id)
  then raise exception 'SKU atau varian setoran tidak sama dengan pesanan'; end if;
  -- Direct-to-order units never enter saleable stock.
  perform kimonik_ops_private.change_stock(product_id,variant_id,p_qty_stok);
 else
  select count(*),min(produk_id),min(variasi_id) into match_count,product_id,variant_id
  from kimonik_ops_private.catalog_candidates(item.sku) c
  where c.produk_id=item.produk_id and c.variasi_id is not distinct from item.variasi_id;
  if match_count<>1 then raise exception 'SKU pesanan tidak cocok dengan katalog'; end if;
  perform kimonik_ops_private.change_stock(product_id,variant_id,-p_qty_order::bigint);
 end if;

 insert into kimonik_ops_private.fulfillment_ledger
 (request_id,setoran_id,order_item_id,order_id,produk_id,variasi_id,qty_order,qty_stok,created_by)
 values(p_request_id,p_setoran_id,p_order_item_id,target_order,product_id,variant_id,p_qty_order,p_qty_stok,auth.uid());
 return jsonb_build_object('success',true,'idempotent',false);
end;
$$;

-- An unshipped cancellation puts allocated goods on the shelf exactly once.
-- Leave goods with a shipment status or a known AWB alone for physical reconciliation.
create function kimonik_ops_private.release_cancelled_order()
returns trigger language plpgsql security definer set search_path='' as $$
declare stock_line record;
begin
 if upper(trim(old.status)) in ('DIKIRIM','SELESAI') or nullif(trim(old.nomor_resi),'') is not null
   or nullif(trim(new.nomor_resi),'') is not null then return new; end if;
 for stock_line in
  select produk_id,variasi_id,sum(qty_order) qty from kimonik_ops_private.fulfillment_ledger
  where order_id=new.id and released_at is null group by produk_id,variasi_id order by produk_id,variasi_id
 loop
  perform kimonik_ops_private.change_stock(stock_line.produk_id,stock_line.variasi_id,stock_line.qty);
 end loop;
 update kimonik_ops_private.fulfillment_ledger set released_at=now()
 where order_id=new.id and released_at is null;
 return new;
end;
$$;
create trigger kimonik_release_cancelled_allocations
after update of status on public.orders for each row
when (old.status is distinct from new.status and upper(trim(new.status))='DIBATALKAN')
execute function kimonik_ops_private.release_cancelled_order();

create function public.kimonik_stock_workbench()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Akses ditolak'; end if;
 select jsonb_build_object(
  'batches',coalesce((select jsonb_agg(to_jsonb(q) order by q.approved_at desc,q.setoran_id desc) from (
   select s.id setoran_id, g.sku, g.produk, g.penjahit, s.approved_at, s.jumlah_diajukan accepted_qty,
     greatest(s.jumlah_diajukan-coalesce(u.used,0),0) remaining_qty,
     c.n=1 as eligible,
     case when nullif(trim(g.sku),'') is null then 'SKU garapan belum diisi'
          when c.n<>1 then 'SKU tidak unik atau bukan SKU varian yang tepat' else null end issue
   from public.garapan_setoran s join public.garapan_penjahit g on g.id=s.garapan_id
   cross join lateral (select count(*) n from kimonik_ops_private.catalog_candidates(g.sku)) c
   left join lateral(select sum(qty_order::bigint+qty_stok) used from kimonik_ops_private.fulfillment_ledger where setoran_id=s.id) u on true
   where s.status='Disetujui' and s.approved_at >= (select enabled_from from kimonik_ops_private.fulfillment_setup)
     and coalesce(u.used,0)<s.jumlah_diajukan
  ) q),'[]'::jsonb),
  'pending_items',coalesce((select jsonb_agg(to_jsonb(q) order by q.order_item_id desc) from (
   select i.id order_item_id,o.id order_id,o.kode_order,i.sku,i.nama_produk,i.nama_variasi,i.produk_id,i.variasi_id,
     (i.qty-coalesce(u.covered,0)) remaining_qty, greatest(coalesce(c.stok,0),0) available_stock,o.status_pembayaran
   from public.orders o join public.order_items i on i.order_id=o.id
   left join lateral(select sum(qty_order) covered from kimonik_ops_private.fulfillment_ledger where order_item_id=i.id and released_at is null) u on true
   left join lateral(select min(stok) stok from kimonik_ops_private.catalog_candidates(i.sku) c
     where c.produk_id=i.produk_id and c.variasi_id is not distinct from i.variasi_id) c on true
   where coalesce(upper(trim(o.status)),'') not in ('DIKIRIM','SELESAI','DIBATALKAN')
     and i.qty>coalesce(u.covered,0)
  ) q),'[]'::jsonb)
 ) into result;
 return result;
end;
$$;

create function public.kimonik_fulfillment_queue()
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
 if auth.uid() is null or not coalesce(public.is_admin(),false) then raise exception 'Akses ditolak'; end if;
 with queue_orders as (
  select o.id,o.kode_order,o.status,o.status_pembayaran,o.nomor_resi,o.created_at
  from public.orders o where coalesce(upper(trim(o.status)),'') not in ('DIKIRIM','SELESAI','DIBATALKAN')
  union all
  select * from (
   select o.id,o.kode_order,o.status,o.status_pembayaran,o.nomor_resi,o.created_at
   from public.orders o where upper(trim(o.status)) in ('DIKIRIM','SELESAI')
   order by coalesce(o.updated_at,o.created_at) desc nulls last,o.id desc limit 100
  ) recent
 )
 select coalesce(jsonb_agg(jsonb_build_object(
  'order_id',o.id,'kode_order',o.kode_order,'status',o.status,'status_pembayaran',o.status_pembayaran,
  'nomor_resi',o.nomor_resi,'created_at',o.created_at,'required_qty',d.required,'covered_qty',d.covered,'items',d.items
 ) order by o.created_at desc nulls last,o.id desc),'[]'::jsonb) into result
 from queue_orders o cross join lateral (
  select coalesce(sum(greatest(i.qty,0)),0) required,
   coalesce(sum(least(greatest(i.qty,0),a.covered)),0) covered,
   coalesce(jsonb_agg(jsonb_build_object('order_item_id',i.id,'sku',i.sku,'nama_produk',i.nama_produk,
     'nama_variasi',i.nama_variasi,'required_qty',i.qty,'covered_qty',a.covered) order by i.id),'[]'::jsonb) items
  from public.order_items i cross join lateral (
   select coalesce(sum(qty_order),0) covered from kimonik_ops_private.fulfillment_ledger
   where order_item_id=i.id and released_at is null
  ) a where i.order_id=o.id
 ) d;
 return result;
end;
$$;

revoke all on function public.kimonik_alokasi_jahitan(bigint,bigint,integer,integer,uuid),public.kimonik_stock_workbench(),public.kimonik_fulfillment_queue() from public,anon,authenticated;
grant execute on function public.kimonik_alokasi_jahitan(bigint,bigint,integer,integer,uuid),public.kimonik_stock_workbench(),public.kimonik_fulfillment_queue() to authenticated;
revoke all on all functions in schema kimonik_ops_private from public,anon,authenticated;
revoke all on all tables in schema kimonik_ops_private from public,anon,authenticated;

-- Public orders are not themselves stock reservations. Reject a stale cart
-- that exceeds the current saleable stock; staff may still register preorders.
create function kimonik_ops_private.validate_public_order_stock()
returns trigger language plpgsql security definer set search_path='' as $$
declare available integer; prior bigint;
begin
 if coalesce(auth.jwt()->>'role','') not in ('anon','authenticated') or coalesce(public.is_admin(),false) then
  return new;
 end if;
 if new.qty is null or new.qty<=0 then raise exception 'Jumlah barang tidak valid'; end if;
 if new.variasi_id is not null then
  select stok into available from public.master_produk_variasi
  where id=new.variasi_id and produk_id=new.produk_id;
 else
  select p.stok into available from public.master_produk p where p.id=new.produk_id
   and not exists(select 1 from public.master_produk_variasi v where v.produk_id=p.id);
 end if;
 select coalesce(sum(qty),0) into prior from public.order_items
 where order_id=new.order_id and produk_id=new.produk_id and variasi_id is not distinct from new.variasi_id;
 if available is null or new.qty::bigint+prior>available then
  raise exception 'Stok siap dijual berubah. Muat ulang katalog dan cek jumlah pesanan.';
 end if;
 return new;
end;
$$;
revoke all on function kimonik_ops_private.validate_public_order_stock() from public,anon,authenticated;
create trigger kimonik_check_public_order_stock
before insert on public.order_items for each row
execute function kimonik_ops_private.validate_public_order_stock();
