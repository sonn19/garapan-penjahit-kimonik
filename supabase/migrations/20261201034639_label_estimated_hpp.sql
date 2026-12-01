-- Provenance survives snapshots; historical costs remain unchanged.
ALTER TABLE public.master_hpp_produk ADD COLUMN is_estimasi boolean NOT NULL DEFAULT false, ADD COLUMN catatan_estimasi text;
ALTER TABLE public.shopee_item_produk ADD COLUMN hpp_is_estimasi boolean NOT NULL DEFAULT false, ADD COLUMN hpp_produk_id bigint REFERENCES public.master_hpp_produk(id);
ALTER TABLE public.order_item_hpp ADD COLUMN hpp_is_estimasi boolean NOT NULL DEFAULT false;

CREATE FUNCTION public.kimonik_tandai_snapshot_estimasi() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE source_id bigint; estimated boolean;
BEGIN
 IF TG_TABLE_NAME='order_item_hpp' THEN
  SELECT is_estimasi INTO estimated FROM public.master_hpp_produk WHERE id=NEW.hpp_produk_id;
  NEW.hpp_is_estimasi:=coalesce(estimated,false);
 ELSE
  IF NEW.hpp_snapshot IS NULL THEN NEW.hpp_produk_id:=NULL;NEW.hpp_is_estimasi:=false;
  ELSE
   SELECT id,is_estimasi INTO source_id,estimated FROM public.master_hpp_produk WHERE produk_id=NEW.produk_id AND total_hpp=NEW.hpp_snapshot ORDER BY berlaku_mulai DESC,id DESC LIMIT 1;
   NEW.hpp_produk_id:=source_id;NEW.hpp_is_estimasi:=coalesce(estimated,true);
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.kimonik_tandai_snapshot_estimasi() FROM PUBLIC,anon,authenticated;
CREATE TRIGGER kimonik_shopee_hpp_estimasi BEFORE INSERT OR UPDATE OF hpp_snapshot,produk_id ON public.shopee_item_produk FOR EACH ROW EXECUTE FUNCTION public.kimonik_tandai_snapshot_estimasi();
CREATE TRIGGER kimonik_order_hpp_estimasi BEFORE INSERT OR UPDATE OF hpp_produk_id,hpp_satuan ON public.order_item_hpp FOR EACH ROW EXECUTE FUNCTION public.kimonik_tandai_snapshot_estimasi();

-- Adding a working estimate to the catalog does not fill past Shopee transactions.
CREATE OR REPLACE FUNCTION public.kimonik_sync_hpp_shopee_after_insert()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT NEW.is_estimasi AND NEW.total_hpp IS NOT NULL THEN
  UPDATE public.shopee_item_produk SET hpp_snapshot=NEW.total_hpp,updated_at=now()
  WHERE produk_id=NEW.produk_id AND hpp_snapshot IS NULL;
 END IF;
 RETURN NEW;
END $$;

CREATE OR REPLACE VIEW public.v_laba_produk WITH(security_invoker=true) AS
 SELECT oi.id AS order_item_id,oi.order_id,o.kode_order,o.created_at AS tanggal_order,oi.produk_id,oi.nama_produk,oi.nama_variasi,oi.qty,oi.harga_satuan,oi.subtotal AS omzet_produk,h.hpp_satuan,h.total_hpp,
 CASE WHEN h.id IS NOT NULL THEN oi.subtotal-h.total_hpp ELSE NULL::numeric END AS laba_kotor,
 CASE WHEN h.id IS NOT NULL AND oi.subtotal>0 THEN round((oi.subtotal-h.total_hpp)/oi.subtotal*100,2) ELSE NULL::numeric END AS margin_persen,
 h.hpp_is_estimasi
 FROM public.order_items oi JOIN public.orders o ON o.id=oi.order_id LEFT JOIN public.order_item_hpp h ON h.order_item_id=oi.id;

CREATE OR REPLACE FUNCTION public.kimonik_kelengkapan_hpp() RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF NOT public.is_owner() THEN RAISE EXCEPTION 'Hanya Owner aktif'; END IF;
 RETURN jsonb_build_object(
 'produk_tanpa_hpp',(SELECT count(*) FROM public.master_produk p WHERE NOT EXISTS(SELECT 1 FROM public.master_hpp_produk h WHERE h.produk_id=p.id)),
 'produk_hpp_estimasi',(SELECT count(*) FROM(SELECT DISTINCT ON(produk_id) is_estimasi FROM public.master_hpp_produk ORDER BY produk_id,berlaku_mulai DESC,id DESC) h WHERE is_estimasi),
 'order_tanpa_snapshot',(SELECT count(*) FROM public.order_items i JOIN public.orders o ON o.id=i.order_id WHERE o.status_pembayaran='LUNAS' AND o.status<>'DIBATALKAN' AND NOT EXISTS(SELECT 1 FROM public.order_item_hpp h WHERE h.order_item_id=i.id)),
 'shopee_tanpa_hpp',(SELECT count(*) FROM public.shopee_item_produk WHERE hpp_snapshot IS NULL),
 'shopee_hpp_estimasi',(SELECT count(*) FROM public.shopee_item_produk WHERE hpp_is_estimasi AND hpp_snapshot IS NOT NULL),
 'qty_belum_diverifikasi',(SELECT count(*) FROM public.shopee_item_produk WHERE qty_diverifikasi_pada IS NULL));
END $$;
