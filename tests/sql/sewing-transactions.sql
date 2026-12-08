-- Run through a database connection as postgres. Every fixture is rolled back.
-- JWT subject is selected from existing profiles; no account/password changes.
BEGIN;
DO $$
DECLARE owner_id uuid;tailor_id uuid;other_id uuid;g_id bigint:=-910000001;s_id bigint;r jsonb;r2 jsonb;token uuid:=gen_random_uuid();startdate date;start_at timestamptz;end_at timestamptz;before_pay numeric;earned numeric;balance numeric;rejected boolean;checks integer:=0;
BEGIN
 SELECT id INTO owner_id FROM public.profiles WHERE lower(trim(role))='owner' LIMIT 1;
 SELECT id INTO tailor_id FROM public.profiles WHERE lower(trim(role))='penjahit' ORDER BY id LIMIT 1;
 SELECT id INTO other_id FROM public.profiles WHERE lower(trim(role))='penjahit' AND id<>tailor_id LIMIT 1;
 IF owner_id IS NULL OR tailor_id IS NULL OR other_id IS NULL THEN RAISE EXCEPTION 'Test requires existing owner and two tailors'; END IF;
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 INSERT INTO public.garapan_penjahit(id,produk,jumlah,penjahit,harga_per_pcs,penjahit_user_id) VALUES(g_id,'TRANSACTION TEST - ROLLBACK',10,'TEST',20000,tailor_id);
 PERFORM set_config('request.jwt.claim.sub',tailor_id::text,true);
 r:=public.kimonik_ajukan_setoran(g_id,5,token);s_id:=(r->>'id')::bigint;
 r2:=public.kimonik_ajukan_setoran(g_id,5,token);
 IF r2->>'id'<>r->>'id' OR (SELECT count(*) FROM public.garapan_setoran WHERE garapan_id=g_id)<>1 THEN RAISE EXCEPTION 'Duplicate submission'; END IF;checks:=checks+1;
 rejected:=false;BEGIN PERFORM public.kimonik_ajukan_setoran(g_id,6,gen_random_uuid());EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Over-submission accepted'; END IF;checks:=checks+1;
 rejected:=false;BEGIN PERFORM public.kimonik_proses_setoran(s_id,NULL);EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Self approval accepted'; END IF;checks:=checks+1;
 PERFORM set_config('request.jwt.claim.sub',other_id::text,true);
 rejected:=false;BEGIN PERFORM public.kimonik_ajukan_setoran(g_id,1,gen_random_uuid());EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Other tailor can submit'; END IF;checks:=checks+1;
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);
 r:=public.kimonik_proses_setoran(s_id,3);
 IF (SELECT jumlah_selesai FROM public.garapan_penjahit WHERE id=g_id)<>3 OR (SELECT status FROM public.garapan_setoran WHERE id=s_id)<>'Disetujui' OR (SELECT tambahan_selesai FROM public.garapan_progress WHERE garapan_id=g_id)<>3 OR (r->>'perbaikan')::int<>2 THEN RAISE EXCEPTION 'Partial approval not consistent'; END IF;checks:=checks+1;
 rejected:=false;BEGIN PERFORM public.kimonik_proses_setoran(s_id,NULL);EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected OR (SELECT jumlah_selesai FROM public.garapan_penjahit WHERE id=g_id)<>3 THEN RAISE EXCEPTION 'Duplicate approval changed progress'; END IF;checks:=checks+1;
 UPDATE public.garapan_penjahit SET harga_per_pcs=99999 WHERE id=g_id;
 IF (SELECT harga_per_pcs_snapshot FROM public.garapan_setoran WHERE id=s_id)<>20000 THEN RAISE EXCEPTION 'Historical wage changed'; END IF;checks:=checks+1;
 rejected:=false;BEGIN UPDATE public.garapan_penjahit SET penjahit_user_id=other_id WHERE id=g_id;EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Reassignment erased payee history'; END IF;checks:=checks+1;
 startdate:=(now() AT TIME ZONE 'Asia/Jakarta')::date;startdate:=startdate-((extract(dow FROM startdate)::int-4+7)%7);
 IF startdate>=DATE '2026-12-10' AND (now() AT TIME ZONE 'Asia/Jakarta') < (startdate+TIME '17:00') THEN startdate:=startdate-7; END IF;
 start_at:=(startdate+CASE WHEN startdate>=DATE '2026-12-10' THEN TIME '17:00' ELSE TIME '00:00' END) AT TIME ZONE 'Asia/Jakarta';
 end_at:=(startdate+7+CASE WHEN startdate+7>=DATE '2026-12-10' THEN TIME '17:00' ELSE TIME '00:00' END) AT TIME ZONE 'Asia/Jakarta';
 SELECT coalesce(sum(jumlah_dibayar),0) INTO before_pay FROM public.garapan_pembayaran WHERE penjahit_user_id=tailor_id AND periode_mulai=startdate AND periode_selesai=startdate+6;
 SELECT coalesce(sum(s.jumlah_diajukan*s.harga_per_pcs_snapshot),0) INTO earned FROM public.garapan_setoran s JOIN public.garapan_penjahit g ON g.id=s.garapan_id WHERE coalesce(g.penjahit_user_id,s.user_id)=tailor_id AND s.status='Disetujui' AND s.approved_at>=start_at AND s.approved_at<end_at;
 balance:=earned-before_pay;
 -- Only a rollback fixture is paid; using current aggregate also exercises existing balances safely.
 IF balance<=0 THEN RAISE EXCEPTION 'Fixture expected a payable balance'; END IF;
 token:=gen_random_uuid();r:=public.kimonik_bayar_penjahit(tailor_id,startdate,startdate+6,1,'ROLLBACK TEST',token);r2:=public.kimonik_bayar_penjahit(tailor_id,startdate,startdate+6,1,'ROLLBACK TEST',token);
 IF r->>'id'<>r2->>'id' OR (SELECT count(*) FROM public.garapan_pembayaran WHERE request_id=token)<>1 THEN RAISE EXCEPTION 'Duplicate payment'; END IF;checks:=checks+1;
 rejected:=false;BEGIN PERFORM public.kimonik_bayar_penjahit(tailor_id,startdate,startdate+6,2,'ROLLBACK TEST',token);EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Request ID payload collision'; END IF;checks:=checks+1;
 rejected:=false;BEGIN PERFORM public.kimonik_bayar_penjahit(tailor_id,startdate,startdate+6,balance+1,'ROLLBACK TEST',gen_random_uuid());EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Overpayment accepted'; END IF;checks:=checks+1;
 -- A different ID permits a genuine second partial payment, rather than unique-per-week blocking.
 PERFORM public.kimonik_bayar_penjahit(tailor_id,startdate,startdate+6,1,'PARTIAL ROLLBACK TEST',gen_random_uuid());checks:=checks+1;
 PERFORM public.kimonik_arsip_garapan(g_id,true);
 IF (SELECT count(*) FROM public.garapan_setoran WHERE garapan_id=g_id)<>1 THEN RAISE EXCEPTION 'Archive deleted history'; END IF;
 PERFORM set_config('request.jwt.claim.sub',tailor_id::text,true);
 rejected:=false;BEGIN PERFORM public.kimonik_ajukan_setoran(g_id,1,gen_random_uuid());EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Archived job accepts submission'; END IF;checks:=checks+1;
 PERFORM set_config('request.jwt.claim.sub',owner_id::text,true);PERFORM public.kimonik_arsip_garapan(g_id,false);
 IF (SELECT archived_at FROM public.garapan_penjahit WHERE id=g_id) IS NOT NULL THEN RAISE EXCEPTION 'Restore failed'; END IF;checks:=checks+1;
 -- Privilege checks cover API roles even though fixtures are created through postgres.
 IF has_table_privilege('authenticated','public.garapan_setoran','INSERT') OR has_table_privilege('authenticated','public.garapan_setoran','UPDATE') OR has_table_privilege('authenticated','public.garapan_pembayaran','INSERT') OR has_table_privilege('authenticated','public.garapan_penjahit','DELETE') THEN RAISE EXCEPTION 'Sensitive direct writes still permitted'; END IF;checks:=checks+1;
 IF has_function_privilege('anon','public.kimonik_proses_setoran(bigint,integer)','EXECUTE') OR has_function_privilege('anon','public.kimonik_bayar_penjahit(uuid,date,date,numeric,text,uuid)','EXECUTE') THEN RAISE EXCEPTION 'Anonymous RPC access'; END IF;checks:=checks+1;
 PERFORM set_config('request.jwt.claim.sub','',true);
 rejected:=false;BEGIN PERFORM public.update_garapan_progress(g_id,4);EXCEPTION WHEN OTHERS THEN rejected:=true;END;
 IF NOT rejected THEN RAISE EXCEPTION 'Unauthenticated progress update'; END IF;checks:=checks+1;
 PERFORM set_config('kimonik.test_checks',checks::text,true);
END $$;
SELECT current_setting('kimonik.test_checks')::int passed_checks,'All fixtures will be rolled back' result;
ROLLBACK;
