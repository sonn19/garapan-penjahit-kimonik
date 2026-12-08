-- Run after fulfillment-fixture.sql and sewing_fulfillment_allocations migration,
-- in a fresh disposable PostgreSQL instance. This test writes fake fixtures.
select set_config('test.auth_uid','10000000-0000-4000-8000-000000000001',false);
select set_config('test.auth_role','authenticated',false);
insert into public.master_produk (id,sku,stok) values (1,'KIMONO',0),(2,'UNVARIED',4);
insert into public.master_produk_variasi (id,produk_id,sku,stok) values (11,1,'KIM-L',0),(12,1,'KIM-M',8);
insert into public.garapan_penjahit values (1,' kim-l ','Kimono L','Penjahit Uji'),(2,'KIMONO','SKU induk','Penjahit Uji');
insert into public.garapan_setoran values
 (1,1,'Disetujui',now(),4),(2,1,'Menunggu',null,1),(3,1,'Disetujui',now()-interval '1 day',5),(4,2,'Disetujui',now(),2);
insert into public.orders(id,kode_order,status,status_pembayaran,created_at) values
 (1,'KIM-UJI-1','LUNAS','LUNAS',now()),(2,'KIM-UJI-2','LUNAS','LUNAS',now()),
 (3,'KIM-UJI-3','DIPROSES','LUNAS',now()),(4,'KIM-UJI-4','MENUNGGU_PEMBAYARAN','BELUM_BAYAR',now()),
 (5,'KIM-UJI-5','BARU','BELUM_BAYAR',now());
insert into public.order_items values
 (1,1,1,11,'KIM-L','Kimono','L',2),(2,2,1,12,'KIM-M','Kimono','M',1),
 (3,3,1,11,'KIM-L','Kimono','L',1),(4,4,2,null,'UNVARIED','Produk','',5);

do $$
declare r jsonb; denied boolean; a uuid:='00000000-0000-4000-8000-000000000101'; b uuid:='00000000-0000-4000-8000-000000000102';
begin
 r:=public.kimonik_stock_workbench();
 if jsonb_array_length(r->'batches')<>2 or not exists(select 1 from jsonb_array_elements(r->'batches') s where s->>'setoran_id'='4' and s->>'eligible'='false')
 then raise exception 'Workbench wrong approval or parent-SKU behavior'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(1,2,1,0,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%SKU atau varian%'; end;
 if not denied then raise exception 'Wrong size was not blocked'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(2,null,0,1,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%Hanya setoran%'; end;
 if not denied then raise exception 'Pending or rework counted'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(3,null,0,1,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%Hanya setoran%'; end;
 if not denied then raise exception 'Historical stock was reposted'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(4,null,0,1,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%tepat satu barang%'; end;
 if not denied then raise exception 'Parent SKU failed to enforce size'; end if;
 perform public.kimonik_alokasi_jahitan(1,1,2,2,a);
 r:=public.kimonik_alokasi_jahitan(1,1,2,2,a);
 if r->>'idempotent'<>'true' or (select stok from public.master_produk_variasi where id=11)<>2
 then raise exception 'Split stock or retry wrong'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(1,null,0,1,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%sisa setoran%'; end;
 if not denied then raise exception 'Batch overallocated'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(1,null,0,2,a);
 exception when others then denied:=sqlerrm like '%data lain%'; end;
 if not denied then raise exception 'Different payload reused request'; end if;
 r:=public.kimonik_fulfillment_queue();
 if not exists(select 1 from jsonb_array_elements(r) o where o->>'order_id'='1' and o->>'covered_qty'='2'
   and o->'items'->0->>'required_qty'='2') then raise exception 'Queue missing allocation'; end if;

 perform set_config('test.auth_uid','',false);
 perform set_config('test.auth_role','anon',false);
 denied:=false;begin insert into public.order_items values (101,5,1,11,'KIM-L','Kimono','L',3);
 exception when others then denied:=sqlerrm like '%Stok siap dijual berubah%'; end;
 if not denied then raise exception 'Stale checkout ordered allocated stock'; end if;
 insert into public.order_items values (101,5,1,11,'KIM-L','Kimono','L',2);
 denied:=false;begin insert into public.order_items values (102,5,1,11,'KIM-L','Kimono','L',1);
 exception when others then denied:=sqlerrm like '%Stok siap dijual berubah%'; end;
 if not denied then raise exception 'A repeated line exceeded stock'; end if;
 perform set_config('test.auth_uid','10000000-0000-4000-8000-000000000002',false);
 perform set_config('test.auth_role','authenticated',false);
 denied:=false;begin perform public.kimonik_fulfillment_queue(); exception when others then denied:=sqlerrm='Akses ditolak'; end;
 if not denied then raise exception 'Non-admin can read shipping queue'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(null,3,1,0,b);
 exception when others then denied:=sqlerrm='Akses ditolak'; end;
 if not denied then raise exception 'Non-admin can write allocations'; end if;
 if has_function_privilege('anon','public.kimonik_fulfillment_queue()','execute') or
    has_schema_privilege('authenticated','kimonik_ops_private','usage')
 then raise exception 'Allocation permissions too broad'; end if;

 perform set_config('test.auth_uid','10000000-0000-4000-8000-000000000001',false);
 perform public.kimonik_alokasi_jahitan(null,3,1,0,b);
 if (select stok from public.master_produk_variasi where id=11)<>1 then raise exception 'Warehouse did not subtract once'; end if;
 denied:=false;begin perform public.kimonik_alokasi_jahitan(null,3,1,0,gen_random_uuid());
 exception when others then denied:=sqlerrm like '%sisa kebutuhan%'; end;
 if not denied then raise exception 'Order overallocated'; end if;
 update public.orders set status='DIKIRIM' where id=1;
 if (select stok from public.master_produk_variasi where id=11)<>1 then raise exception 'Shipping deducted a second time'; end if;
 update public.orders set status='DIBATALKAN' where id=1;
 if (select stok from public.master_produk_variasi where id=11)<>1 then raise exception 'Shipped cancellation added phantom return'; end if;
 update public.orders set status='DIBATALKAN' where id=3;
 update public.orders set status='DIBATALKAN' where id=3;
 if (select stok from public.master_produk_variasi where id=11)<>2
 or (select count(*) from kimonik_ops_private.fulfillment_ledger where order_id=3 and released_at is not null)<>1
 then raise exception 'Unshipped cancellation did not release exactly once'; end if;
end;
$$;
select 'Passed: exact SKU, safe quantity split, checkout, permission checks, cancel and shipping' as result;
