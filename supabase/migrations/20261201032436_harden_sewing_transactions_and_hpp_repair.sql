-- Additive changes. Existing approved wages retain the amounts previously displayed.
ALTER TABLE public.garapan_penjahit ADD COLUMN archived_at timestamptz, ADD COLUMN archived_by uuid REFERENCES auth.users(id);
ALTER TABLE public.garapan_setoran ADD COLUMN harga_per_pcs_snapshot numeric, ADD COLUMN request_id uuid UNIQUE;
ALTER TABLE public.garapan_pembayaran ADD COLUMN request_id uuid UNIQUE;
UPDATE public.garapan_setoran s SET harga_per_pcs_snapshot = coalesce(g.harga_per_pcs,0)
FROM public.garapan_penjahit g WHERE g.id=s.garapan_id AND s.status='Disetujui';
ALTER TABLE public.garapan_pembayaran ADD CONSTRAINT pembayaran_positif CHECK (jumlah_dibayar>0) NOT VALID;
ALTER TABLE public.garapan_pembayaran VALIDATE CONSTRAINT pembayaran_positif;
ALTER TABLE public.garapan_setoran ADD CONSTRAINT tarif_snapshot_nonnegatif CHECK (harga_per_pcs_snapshot>=0);

-- Authenticated callers read through RLS; all sensitive writes go through guarded RPCs.
REVOKE INSERT,UPDATE,DELETE ON public.garapan_setoran,public.garapan_pembayaran,public.garapan_progress FROM PUBLIC,anon,authenticated;
REVOKE DELETE ON public.garapan_penjahit FROM PUBLIC,anon,authenticated;
REVOKE UPDATE ON public.garapan_penjahit FROM PUBLIC,anon,authenticated;
GRANT UPDATE(produk,sku,jumlah,penjahit,penjahit_user_id,tanggal_kirim,target_selesai,status,catatan,harga_per_pcs,updated_at) ON public.garapan_penjahit TO authenticated;

CREATE FUNCTION public.kimonik_ajukan_setoran(p_garapan_id bigint,p_jumlah integer,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE g public.garapan_penjahit; s public.garapan_setoran; pending bigint;
BEGIN
 IF NOT public.is_active_user() THEN RAISE EXCEPTION 'Akses ditolak'; END IF;
 IF p_request_id IS NULL OR p_jumlah IS NULL OR p_jumlah<1 THEN RAISE EXCEPTION 'Jumlah dan ID pengajuan tidak valid'; END IF;
 SELECT * INTO g FROM public.garapan_penjahit WHERE id=p_garapan_id FOR UPDATE;
 IF NOT FOUND OR g.penjahit_user_id IS DISTINCT FROM auth.uid() THEN RAISE EXCEPTION 'Garapan tidak ditemukan atau bukan milik Anda'; END IF;
 SELECT * INTO s FROM public.garapan_setoran WHERE request_id=p_request_id;
 IF FOUND THEN
  IF s.garapan_id<>p_garapan_id OR s.user_id<>auth.uid() OR s.jumlah_diajukan<>p_jumlah THEN RAISE EXCEPTION 'ID pengajuan sudah digunakan'; END IF;
  RETURN to_jsonb(s);
 END IF;
 IF g.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Garapan sudah diarsipkan'; END IF;
 SELECT coalesce(sum(jumlah_diajukan),0) INTO pending FROM public.garapan_setoran WHERE garapan_id=g.id AND status='Menunggu';
 IF p_jumlah>g.jumlah-coalesce(g.jumlah_selesai,0)-pending THEN RAISE EXCEPTION 'Jumlah melebihi sisa garapan terbaru'; END IF;
 INSERT INTO public.garapan_setoran(garapan_id,user_id,jumlah_diajukan,status,request_id) VALUES(g.id,auth.uid(),p_jumlah,'Menunggu',p_request_id) RETURNING * INTO s;
 RETURN to_jsonb(s);
END $$;

CREATE FUNCTION public.kimonik_proses_setoran(p_setoran_id bigint,p_jumlah_diterima integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE s public.garapan_setoran; g public.garapan_penjahit; gid bigint; oldqty integer; accepted integer; original integer;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Hanya admin aktif dapat memproses setoran'; END IF;
 SELECT garapan_id INTO gid FROM public.garapan_setoran WHERE id=p_setoran_id;
 SELECT * INTO g FROM public.garapan_penjahit WHERE id=gid FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Garapan tidak ditemukan'; END IF;
 SELECT * INTO s FROM public.garapan_setoran WHERE id=p_setoran_id FOR UPDATE;
 IF NOT FOUND OR s.status<>'Menunggu' THEN RAISE EXCEPTION 'Setoran sudah diproses. Muat ulang data'; END IF;
 IF g.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Pulihkan arsip terlebih dahulu'; END IF;
 original:=s.jumlah_diajukan; accepted:=coalesce(p_jumlah_diterima,original);
 IF accepted<0 OR accepted>original THEN RAISE EXCEPTION 'Jumlah diterima tidak valid'; END IF;
 oldqty:=coalesce(g.jumlah_selesai,0);
 IF oldqty+accepted>g.jumlah THEN RAISE EXCEPTION 'Jumlah melebihi sisa garapan'; END IF;
 IF accepted>0 THEN
  IF g.harga_per_pcs IS NULL OR g.harga_per_pcs<0 THEN RAISE EXCEPTION 'Lengkapi tarif garapan terlebih dahulu'; END IF;
  UPDATE public.garapan_penjahit SET jumlah_selesai=oldqty+accepted,status=CASE WHEN oldqty+accepted=jumlah THEN 'Selesai' ELSE 'Diproses' END,updated_at=now() WHERE id=g.id;
  INSERT INTO public.garapan_progress(garapan_id,user_id,jumlah_sebelumnya,jumlah_baru,tambahan_selesai) VALUES(g.id,auth.uid(),oldqty,oldqty+accepted,accepted);
 END IF;
 UPDATE public.garapan_setoran SET status=CASE WHEN accepted=0 THEN 'Ditolak' ELSE 'Disetujui' END,
  jumlah_diajukan=CASE WHEN accepted=0 THEN original ELSE accepted END,
  approved_by=auth.uid(),approved_at=now(),harga_per_pcs_snapshot=CASE WHEN accepted>0 THEN g.harga_per_pcs ELSE NULL END
 WHERE id=s.id;
 RETURN jsonb_build_object('diterima',accepted,'perbaikan',original-accepted,'garapan_id',g.id);
END $$;

CREATE OR REPLACE FUNCTION public.terima_sebagian_setoran(p_setoran_id bigint,p_jumlah_diterima integer)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_jumlah_diterima IS NULL OR p_jumlah_diterima<1 THEN RAISE EXCEPTION 'Jumlah diterima tidak valid'; END IF;
 RETURN public.kimonik_proses_setoran(p_setoran_id,p_jumlah_diterima);
END $$;

CREATE FUNCTION public.kimonik_bayar_penjahit(p_penjahit_user_id uuid,p_periode_mulai date,p_periode_selesai date,p_jumlah numeric,p_catatan text,p_request_id uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE receipt public.garapan_pembayaran; earned numeric; paid numeric;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Hanya admin aktif dapat membayar'; END IF;
 IF p_request_id IS NULL OR p_jumlah IS NULL OR p_jumlah<=0 OR p_jumlah::text IN('NaN','Infinity','-Infinity') THEN RAISE EXCEPTION 'Nominal atau ID pembayaran tidak valid'; END IF;
 IF p_periode_mulai IS NULL OR p_periode_selesai IS NULL OR extract(dow FROM p_periode_mulai)<>4 OR p_periode_selesai<>p_periode_mulai+6 THEN RAISE EXCEPTION 'Periode harus Kamis sampai Rabu'; END IF;
 -- One lock per payee serializes payments across sessions, including partial payments.
 PERFORM 1 FROM public.profiles WHERE id=p_penjahit_user_id AND lower(trim(role))='penjahit' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Penjahit tidak ditemukan'; END IF;
 SELECT * INTO receipt FROM public.garapan_pembayaran WHERE request_id=p_request_id;
 IF FOUND THEN
  IF receipt.penjahit_user_id<>p_penjahit_user_id OR receipt.periode_mulai<>p_periode_mulai OR receipt.periode_selesai<>p_periode_selesai OR receipt.jumlah_dibayar<>p_jumlah OR coalesce(receipt.catatan,'')<>coalesce(nullif(trim(p_catatan),''),'') THEN RAISE EXCEPTION 'ID pembayaran sudah digunakan untuk data berbeda'; END IF;
  RETURN to_jsonb(receipt);
 END IF;
 SELECT coalesce(sum(s.jumlah_diajukan*s.harga_per_pcs_snapshot),0) INTO earned
 FROM public.garapan_setoran s JOIN public.garapan_penjahit g ON g.id=s.garapan_id
 WHERE coalesce(g.penjahit_user_id,s.user_id)=p_penjahit_user_id AND s.status='Disetujui'
 AND s.approved_at>=p_periode_mulai::timestamp AT TIME ZONE 'Asia/Jakarta'
 AND s.approved_at<(p_periode_selesai+1)::timestamp AT TIME ZONE 'Asia/Jakarta';
 SELECT coalesce(sum(jumlah_dibayar),0) INTO paid FROM public.garapan_pembayaran
 WHERE penjahit_user_id=p_penjahit_user_id AND periode_mulai=p_periode_mulai AND periode_selesai=p_periode_selesai;
 IF p_jumlah>earned-paid THEN RAISE EXCEPTION 'Pembayaran melebihi sisa terbaru (%). Muat ulang data',greatest(earned-paid,0); END IF;
 INSERT INTO public.garapan_pembayaran(penjahit_user_id,periode_mulai,periode_selesai,jumlah_dibayar,catatan,paid_by,request_id)
 VALUES(p_penjahit_user_id,p_periode_mulai,p_periode_selesai,p_jumlah,nullif(trim(p_catatan),''),auth.uid(),p_request_id) RETURNING * INTO receipt;
 RETURN to_jsonb(receipt);
END $$;

CREATE FUNCTION public.kimonik_arsip_garapan(p_garapan_id bigint,p_arsip boolean)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE g public.garapan_penjahit;
BEGIN
 IF NOT public.is_admin() OR p_arsip IS NULL THEN RAISE EXCEPTION 'Akses ditolak'; END IF;
 SELECT * INTO g FROM public.garapan_penjahit WHERE id=p_garapan_id FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'Garapan tidak ditemukan'; END IF;
 IF p_arsip AND EXISTS(SELECT 1 FROM public.garapan_setoran WHERE garapan_id=g.id AND status='Menunggu') THEN RAISE EXCEPTION 'Proses setoran yang menunggu sebelum mengarsipkan'; END IF;
 UPDATE public.garapan_penjahit SET archived_at=CASE WHEN p_arsip THEN now() END,archived_by=CASE WHEN p_arsip THEN auth.uid() END,updated_at=now() WHERE id=g.id RETURNING * INTO g;
 RETURN to_jsonb(g);
END $$;

CREATE OR REPLACE FUNCTION public.update_garapan_progress(p_id bigint,p_jumlah_selesai integer)
RETURNS public.garapan_penjahit LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE g public.garapan_penjahit; oldqty integer; pending bigint;
BEGIN
 IF NOT public.is_admin() THEN RAISE EXCEPTION 'Hanya admin aktif dapat mengubah progress'; END IF;
 SELECT * INTO g FROM public.garapan_penjahit WHERE id=p_id FOR UPDATE;
 IF NOT FOUND OR g.archived_at IS NOT NULL THEN RAISE EXCEPTION 'Garapan tidak ditemukan atau diarsipkan'; END IF;
 oldqty:=coalesce(g.jumlah_selesai,0);
 SELECT coalesce(sum(jumlah_diajukan),0) INTO pending FROM public.garapan_setoran WHERE garapan_id=g.id AND status='Menunggu';
 IF p_jumlah_selesai IS NULL OR p_jumlah_selesai<oldqty OR p_jumlah_selesai>g.jumlah-pending THEN RAISE EXCEPTION 'Progress tidak boleh berkurang atau mengambil jumlah setoran menunggu'; END IF;
 UPDATE public.garapan_penjahit SET jumlah_selesai=p_jumlah_selesai,status=CASE WHEN p_jumlah_selesai=jumlah THEN 'Selesai' WHEN p_jumlah_selesai=0 THEN 'Dikirim' ELSE 'Diproses' END,updated_at=now() WHERE id=g.id RETURNING * INTO g;
 IF p_jumlah_selesai>oldqty THEN
  INSERT INTO public.garapan_progress(garapan_id,user_id,jumlah_sebelumnya,jumlah_baru,tambahan_selesai) VALUES(g.id,auth.uid(),oldqty,p_jumlah_selesai,p_jumlah_selesai-oldqty);
 END IF;
 RETURN g;
END $$;

CREATE FUNCTION public.kimonik_guard_garapan() RETURNS trigger LANGUAGE plpgsql SET search_path='' AS $$
DECLARE pending bigint;
BEGIN
 IF NEW.harga_per_pcs IS NOT NULL AND (NEW.harga_per_pcs<0 OR NEW.harga_per_pcs::text IN('NaN','Infinity','-Infinity')) THEN RAISE EXCEPTION 'Tarif tidak valid'; END IF;
 IF NEW.jumlah IS NULL OR NEW.jumlah<1 OR coalesce(NEW.jumlah_selesai,0)<0 OR coalesce(NEW.jumlah_selesai,0)>NEW.jumlah THEN RAISE EXCEPTION 'Jumlah garapan tidak valid'; END IF;
 IF TG_OP='UPDATE' THEN
  IF NEW.penjahit_user_id IS DISTINCT FROM OLD.penjahit_user_id AND EXISTS(SELECT 1 FROM public.garapan_setoran WHERE garapan_id=OLD.id) THEN RAISE EXCEPTION 'Garapan yang memiliki setoran tidak dapat dipindah penjahit'; END IF;
  IF NEW.jumlah_selesai<OLD.jumlah_selesai THEN RAISE EXCEPTION 'Progress tidak boleh berkurang'; END IF;
  SELECT coalesce(sum(jumlah_diajukan),0) INTO pending FROM public.garapan_setoran WHERE garapan_id=OLD.id AND status='Menunggu';
  -- Approval updates progress before consuming its pending row in the same transaction.
  IF NEW.jumlah<OLD.jumlah AND NEW.jumlah<coalesce(NEW.jumlah_selesai,0)+pending THEN RAISE EXCEPTION 'Jumlah tidak boleh kurang dari progress dan setoran menunggu'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER kimonik_guard_garapan BEFORE INSERT OR UPDATE ON public.garapan_penjahit FOR EACH ROW EXECUTE FUNCTION public.kimonik_guard_garapan();

-- Repair only missing snapshots where an actual recorded HPP already applied on the order date.
CREATE FUNCTION public.kimonik_perbaiki_snapshot_hpp() RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE n integer;
BEGIN
 IF NOT public.is_owner() THEN RAISE EXCEPTION 'Hanya Owner aktif'; END IF;
 INSERT INTO public.order_item_hpp(order_item_id,hpp_produk_id,hpp_satuan,qty)
 SELECT i.id,h.id,h.total_hpp,i.qty FROM public.order_items i JOIN public.orders o ON o.id=i.order_id
 JOIN LATERAL(SELECT h.id,h.total_hpp FROM public.master_hpp_produk h WHERE h.produk_id=i.produk_id AND h.berlaku_mulai<=o.created_at ORDER BY h.berlaku_mulai DESC,h.id DESC LIMIT 1) h ON true
 WHERE o.status_pembayaran='LUNAS' AND o.status<>'DIBATALKAN' AND i.qty>0
 ON CONFLICT(order_item_id) DO NOTHING;
 GET DIAGNOSTICS n=ROW_COUNT;
 RETURN jsonb_build_object('diperbaiki',n,'belum_lengkap',(SELECT count(*) FROM public.order_items i JOIN public.orders o ON o.id=i.order_id WHERE o.status_pembayaran='LUNAS' AND o.status<>'DIBATALKAN' AND NOT EXISTS(SELECT 1 FROM public.order_item_hpp h WHERE h.order_item_id=i.id)));
END $$;

REVOKE ALL ON FUNCTION public.kimonik_ajukan_setoran(bigint,integer,uuid),public.kimonik_proses_setoran(bigint,integer),public.terima_sebagian_setoran(bigint,integer),public.kimonik_bayar_penjahit(uuid,date,date,numeric,text,uuid),public.kimonik_arsip_garapan(bigint,boolean),public.update_garapan_progress(bigint,integer),public.kimonik_perbaiki_snapshot_hpp(),public.kimonik_guard_garapan() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.kimonik_ajukan_setoran(bigint,integer,uuid),public.kimonik_proses_setoran(bigint,integer),public.terima_sebagian_setoran(bigint,integer),public.kimonik_bayar_penjahit(uuid,date,date,numeric,text,uuid),public.kimonik_arsip_garapan(bigint,boolean),public.update_garapan_progress(bigint,integer),public.kimonik_perbaiki_snapshot_hpp() TO authenticated;

CREATE FUNCTION public.kimonik_kelengkapan_hpp() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.is_owner() THEN RAISE EXCEPTION 'Hanya Owner aktif'; END IF;
 RETURN jsonb_build_object(
  'produk_tanpa_hpp',(SELECT count(*) FROM public.master_produk p WHERE NOT EXISTS(SELECT 1 FROM public.master_hpp_produk h WHERE h.produk_id=p.id)),
  'order_tanpa_snapshot',(SELECT count(*) FROM public.order_items i JOIN public.orders o ON o.id=i.order_id WHERE o.status_pembayaran='LUNAS' AND o.status<>'DIBATALKAN' AND NOT EXISTS(SELECT 1 FROM public.order_item_hpp h WHERE h.order_item_id=i.id)),
  'shopee_tanpa_hpp',(SELECT count(*) FROM public.shopee_item_produk WHERE hpp_snapshot IS NULL),
  'qty_belum_diverifikasi',(SELECT count(*) FROM public.shopee_item_produk WHERE qty_diverifikasi_pada IS NULL));
END $$;
REVOKE ALL ON FUNCTION public.kimonik_kelengkapan_hpp() FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.kimonik_kelengkapan_hpp() TO authenticated;
