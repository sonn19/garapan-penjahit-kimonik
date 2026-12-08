-- This transition cannot safely be replayed over payments already recorded
-- under the old midnight rule for the first affected period.
DO $$
BEGIN
 IF EXISTS (SELECT 1 FROM public.garapan_pembayaran
            WHERE periode_mulai >= DATE '2026-12-10') THEN
  RAISE EXCEPTION 'Periode transisi sudah memiliki pembayaran; rekonsiliasi dulu';
 END IF;
END $$;

-- Preserve historical payment keys; first afternoon cutoff is 10 December.
CREATE OR REPLACE FUNCTION public.kimonik_bayar_penjahit(p_penjahit_user_id uuid, p_periode_mulai date, p_periode_selesai date, p_jumlah numeric, p_catatan text, p_request_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 AND s.approved_at>=((p_periode_mulai + CASE WHEN p_periode_mulai >= DATE '2026-12-10' THEN TIME '17:00' ELSE TIME '00:00' END) AT TIME ZONE 'Asia/Jakarta')
 AND s.approved_at<(((p_periode_selesai + 1) + CASE WHEN p_periode_selesai + 1 >= DATE '2026-12-10' THEN TIME '17:00' ELSE TIME '00:00' END) AT TIME ZONE 'Asia/Jakarta');
 SELECT coalesce(sum(jumlah_dibayar),0) INTO paid FROM public.garapan_pembayaran
 WHERE penjahit_user_id=p_penjahit_user_id AND periode_mulai=p_periode_mulai AND periode_selesai=p_periode_selesai;
 IF p_jumlah>earned-paid THEN RAISE EXCEPTION 'Pembayaran melebihi sisa terbaru (%). Muat ulang data',greatest(earned-paid,0); END IF;
 INSERT INTO public.garapan_pembayaran(penjahit_user_id,periode_mulai,periode_selesai,jumlah_dibayar,catatan,paid_by,request_id)
 VALUES(p_penjahit_user_id,p_periode_mulai,p_periode_selesai,p_jumlah,nullif(trim(p_catatan),''),auth.uid(),p_request_id) RETURNING * INTO receipt;
 RETURN to_jsonb(receipt);
END $function$;
