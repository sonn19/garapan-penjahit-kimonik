const BATCH_RPC = 'kimonik_stock_workbench';
const WRITE_RPC = 'kimonik_alokasi_jahitan';
const PENDING_KEY = 'kimonik.allocation.pending.v1';
const JAKARTA = new Intl.DateTimeFormat('id-ID', {
  timeZone: 'Asia/Jakarta', day: 'numeric', month: 'short', year: 'numeric',
});
const number = new Intl.NumberFormat('id-ID');
const fmt = (count) => number.format(count);
const normalizeSku = (sku) => String(sku ?? '').trim().toUpperCase();
const textId = (id) => /^[1-9]\d*$/.test(String(id ?? '')) ? String(id) : '';
const count = (raw) => {
  const text = String(raw ?? '').trim();
  if (!/^\d+$/.test(text)) return 0;
  const n = Number(text);
  return Number.isSafeInteger(n) ? n : 0;
};
const dateLabel = (date) => {
  const d = new Date(date);
  return date && Number.isFinite(d.getTime()) ? JAKARTA.format(d) : '';
};
const orderLabel = (item) => [item.kode_order || 'Pesanan', item.nama_produk, item.nama_variasi, item.sku]
  .filter(Boolean).join(' · ');
const messageOf = (err, fallback) => {
  const str = typeof err?.message === 'string' ? err.message.trim() : '';
  return str ? str.slice(0, 320) : fallback;
};

function uuid(window) {
  if (typeof window?.crypto?.randomUUID === 'function') return window.crypto.randomUUID();
  if (!window?.crypto?.getRandomValues) throw new Error('Pakai browser dengan akses HTTPS untuk mencatat alokasi.');
  const bytes = window.crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

function isBusinessRejection(error) {
  // Network interruptions and gateway errors can be ambiguous. Keep the
  // same UUID until the server confirms the outcome.
  return /^(?:P0001|22[A-Z0-9]{3}|23[A-Z0-9]{3}|40001|40P01|42501)$/.test(String(error?.code ?? ''));
}

const STYLES = `
.alokasi-workbench {margin:1rem 0; display:grid; gap:1rem; padding:1rem; border:1px solid var(--line,#ddd); border-radius:14px; background:var(--panel,#fff)}
.alokasi-workbench h2,.alokasi-workbench h3,.alokasi-workbench p{margin:0}
.alokasi-workbench h2{font-size:1.12rem}
.alokasi-workbench h3{font-size:1rem}
.alokasi-workbench [hidden]{display:none!important}
.alokasi-workbench .allocation-head{display:flex;align-items:flex-start;justify-content:space-between;gap:.75rem;flex-wrap:wrap}
.alokasi-workbench .allocation-head div{display:grid;gap:.3rem}
.alokasi-workbench .allocation-copy,.alokasi-workbench .allocation-meta{font-size:.875rem;line-height:1.5;overflow-wrap:anywhere}
.alokasi-workbench .allocation-meta{font-weight:600}
.alokasi-workbench .allocation-forms{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,19rem),1fr));gap:1rem}
.alokasi-workbench form{min-width:0;border:1px solid var(--line,#ddd);border-radius:10px;padding:.85rem;display:grid;gap:.6rem;align-content:start}
.alokasi-workbench label{display:grid;gap:.28rem;margin:0}
.alokasi-workbench select,.alokasi-workbench input[type=number]{min-width:0;width:100%;max-width:100%;box-sizing:border-box}
.alokasi-workbench .allocation-quantities{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:.65rem}
.alokasi-workbench .allocation-check{display:flex;align-items:flex-start;gap:.5rem;font-size:.85rem;line-height:1.4}
.alokasi-workbench .allocation-check input{width:auto; flex:none; margin-top:.2rem}
.alokasi-workbench .allocation-status{min-height:1.4em;overflow-wrap:anywhere;line-height:1.4}
.alokasi-workbench .allocation-status[data-error=true]{color:#9b2424}
.alokasi-workbench button{min-height:44px;white-space:normal}
`;

export function mountAllocationWorkbench({ document, container, client, window, onChanged }) {
  if (!document?.createElement || !container || !client?.rpc) {
    throw new TypeError('Komponen alokasi membutuhkan DOM dan koneksi Kimonik.');
  }
  const style = document.createElement('style');
  style.textContent = STYLES;
  const root = document.createElement('section');
  root.className = 'alokasi-workbench';
  root.setAttribute('aria-label', 'Alokasi Jahitan dan Stok');
  root.innerHTML = `
    <div class="allocation-head">
      <div>
        <h2>Alokasi Jahitan dan Stok</h2>
        <p class="allocation-copy">Jatahkan hasil jahit ke pesanan atau masukkan ke stok bebas. Barang yang langsung dijatahkan tidak menambah stok bebas. Hanya setoran yang disetujui sejak fitur diaktifkan yang tampil; stok lama tidak dihitung ulang.</p>
      </div>
      <button type="button" class="btn" data-allocation-refresh>Muat ulang</button>
    </div>
    <p class="allocation-status" role="status" aria-live="polite"></p>
    <div class="allocation-forms">
      <form aria-label="Alokasi setoran" data-allocation-batch>
        <h3>Hasil setoran disetujui</h3>
        <label>Setoran
          <select name="batch" aria-label="Setoran"></select>
        </label>
        <p class="allocation-meta" data-batch-meta></p>
        <label>Tujuan pesanan (opsional)
          <select name="order" aria-label="Tujuan pesanan (opsional)"></select>
        </label>
        <div class="allocation-quantities">
          <label>Jumlah ke pesanan
            <input name="orderQty" type="number" inputmode="numeric" min="0" step="1" value="0">
          </label>
          <label>Jumlah ke stok bebas
            <input name="stockQty" type="number" inputmode="numeric" min="0" step="1" value="0">
          </label>
        </div>
        <p class="allocation-meta" data-batch-preview aria-live="polite"></p>
        <button type="submit" class="btn">Simpan alokasi setoran</button>
      </form>
      <form aria-label="Alokasi stok gudang" data-allocation-warehouse>
        <h3>Ambil dari stok gudang</h3>
        <p class="allocation-copy">Jumlah ini mengurangi stok bebas. Pastikan barangnya ada dan belum pernah dikurangi manual untuk pesanan ini.</p>
        <label>Item pesanan
          <select name="order" aria-label="Item pesanan"></select>
        </label>
        <p class="allocation-meta" data-warehouse-meta></p>
        <label>Jumlah diambil
          <input name="qty" type="number" inputmode="numeric" min="1" step="1" value="1">
        </label>
        <label class="allocation-check">
          <input type="checkbox" name="confirm">
          <span>Saya sudah cek barang dan stoknya belum dikurangi untuk pesanan ini.</span>
        </label>
        <button type="submit" class="btn">Simpan pengambilan stok</button>
      </form>
    </div>
  `;
  container.append(style, root);

  const lookup = (selector) => root.querySelector(selector);
  const batchForm = lookup('[data-allocation-batch]');
  const warehouseForm = lookup('[data-allocation-warehouse]');
  const batch = batchForm.querySelector('[name=batch]');
  const batchOrder = batchForm.querySelector('[name=order]');
  const batchOrderQty = batchForm.querySelector('[name=orderQty]');
  const batchStockQty = batchForm.querySelector('[name=stockQty]');
  const warehouseOrder = warehouseForm.querySelector('[name=order]');
  const warehouseQty = warehouseForm.querySelector('[name=qty]');
  const warehouseConfirm = warehouseForm.querySelector('[name=confirm]');
  const batchMeta = lookup('[data-batch-meta]');
  const batchPreview = lookup('[data-batch-preview]');
  const warehouseMeta = lookup('[data-warehouse-meta]');
  const refreshButton = lookup('[data-allocation-refresh]');
  const status = lookup('.allocation-status');

  let disposed = false;
  let loading = false;
  let submitting = false;
  let usable = false;
  let revision = 0;
  let batches = new Map();
  let items = new Map();
  let pendingIds = new Map();
  try {
    pendingIds = new Map(JSON.parse(window.sessionStorage.getItem(PENDING_KEY) || '[]')
      .filter(([key, value]) => typeof key === 'string' && /^[0-9a-f-]{36}$/i.test(value)));
  } catch { /* private browsing or invalid storage */ }
  const persistIds = () => {
    try { window.sessionStorage.setItem(PENDING_KEY, JSON.stringify([...pendingIds].slice(-24))); } catch { /* optional */ }
  };

  function setStatus(text, error = false) {
    if (disposed) return;
    status.textContent = text;
    status.dataset.error = String(error);
  }

  function fillSelect(el, blank, choices, selected = el.value) {
    const base = document.createElement('option');
    base.value = '';
    base.textContent = blank;
    const nodes = [base];
    for (const choice of choices) {
      const option = document.createElement('option');
      option.value = choice.id;
      option.textContent = choice.label;
      nodes.push(option);
    }
    el.replaceChildren(...nodes);
    const desired = choices.some((item) => item.id === selected) ? selected : '';
    for (const option of el.options) option.selected = option.value === desired;
  }

  function currentBatch() {
    return batches.get(batch.value);
  }

  function eligibleBatch(current) {
    return current?.eligible === true && !!normalizeSku(current.sku) && count(current.remaining_qty) > 0;
  }

  function batchOptions(current) {
    const sku = normalizeSku(current?.sku);
    return sku && eligibleBatch(current)
      ? [...items.values()].filter((item) => normalizeSku(item.sku) === sku && count(item.remaining_qty) > 0)
      : [];
  }

  function syncBatchOrders() {
    const options = batchOptions(currentBatch());
    fillSelect(batchOrder, options.length ? 'Tidak dialokasikan ke pesanan' : 'Tidak ada item dengan SKU yang sama',
      options.map((item) => ({
        id: textId(item.order_item_id),
        label: `${orderLabel(item)} · perlu ${fmt(count(item.remaining_qty))} pcs`,
      })));
    if (!batchOrder.value) batchOrderQty.value = '0';
  }

  function validQuantity(input) {
    return /^\d+$/.test(input.value.trim()) && Number.isSafeInteger(Number(input.value));
  }

  function batchPayload() {
    const current = currentBatch();
    if (!eligibleBatch(current) || !validQuantity(batchOrderQty) || !validQuantity(batchStockQty)) return null;
    const order = items.get(batchOrder.value);
    const qtyToOrder = count(batchOrderQty.value);
    const qtyToStock = count(batchStockQty.value);
    const remaining = count(current.remaining_qty);
    if (qtyToOrder + qtyToStock < 1 || qtyToOrder + qtyToStock > remaining) return null;
    if (batchOrder.value && !qtyToOrder) return null;
    if (qtyToOrder && (!order || normalizeSku(order.sku) !== normalizeSku(current.sku)
      || qtyToOrder > count(order.remaining_qty))) return null;
    return {
      p_setoran_id: textId(current.setoran_id),
      p_order_item_id: qtyToOrder ? textId(order.order_item_id) : null,
      p_qty_order: qtyToOrder,
      p_qty_stok: qtyToStock,
    };
  }

  function warehousePayload() {
    const order = items.get(warehouseOrder.value);
    const qty = count(warehouseQty.value);
    if (!order || !normalizeSku(order.sku) || !warehouseConfirm.checked || !validQuantity(warehouseQty)
      || !qty || qty > Math.min(count(order.remaining_qty), count(order.available_stock))) return null;
    return {
      p_setoran_id: null,
      p_order_item_id: textId(order.order_item_id),
      p_qty_order: qty,
      p_qty_stok: 0,
    };
  }

  function syncControls() {
    const locked = loading || submitting || !usable;
    const current = currentBatch();
    const item = items.get(batchOrder.value);
    const limit = count(current?.remaining_qty);
    const orderMax = Math.min(limit, count(item?.remaining_qty));
    batchOrderQty.max = String(orderMax);
    batchStockQty.max = String(limit);
    batch.disabled = locked || !batches.size;
    batchOrder.disabled = locked || batchOptions(current).length === 0;
    batchOrderQty.disabled = locked || !eligibleBatch(current) || !item || orderMax < 1;
    batchStockQty.disabled = locked || !eligibleBatch(current);
    batchForm.querySelector('button').disabled = locked || !batchPayload();
    batchMeta.textContent = current
      ? eligibleBatch(current)
        ? `SKU ${current.sku} · ${fmt(limit)} dari ${fmt(count(current.accepted_qty))} pcs belum dialokasikan.`
        : `Belum bisa dialokasikan: ${current.issue || 'SKU belum cocok, atau tidak ada sisa setoran.'}`
      : batches.size ? 'Pilih setoran yang akan dipakai.' : 'Belum ada sisa setoran yang dapat dipilih.';
    const toOrder = count(batchOrderQty.value);
    const toStock = count(batchStockQty.value);
    batchPreview.textContent = current && eligibleBatch(current)
      ? toOrder + toStock > limit
        ? `Jumlah melebihi sisa setoran ${fmt(limit)} pcs.`
        : item && toOrder > orderMax
          ? `Item ini hanya memerlukan ${fmt(orderMax)} pcs dari setoran ini.`
          : batchOrder.value && !toOrder
            ? 'Isi jumlah ke pesanan atau kosongkan tujuan pesanan.'
            : `${fmt(toOrder)} pcs ke pesanan · ${fmt(toStock)} pcs ke stok bebas · ${fmt(limit - toOrder - toStock)} pcs belum dialokasikan.`
      : '';

    const warehouseItem = items.get(warehouseOrder.value);
    const available = count(warehouseItem?.available_stock);
    const required = count(warehouseItem?.remaining_qty);
    const max = Math.min(available, required);
    warehouseQty.max = String(max);
    warehouseOrder.disabled = locked || !items.size;
    warehouseQty.disabled = locked || max < 1;
    warehouseConfirm.disabled = locked || max < 1;
    warehouseForm.querySelector('button').disabled = locked || !warehousePayload();
    warehouseMeta.textContent = warehouseItem
      ? !normalizeSku(warehouseItem.sku)
        ? 'SKU item belum tercatat. Cocokkan SKU terlebih dahulu.'
        : `Stok bebas: ${fmt(available)} pcs · kebutuhan tersisa: ${fmt(required)} pcs${count(warehouseQty.value) > max && max ? ` · maksimal ${fmt(max)} pcs` : ''}.`
      : items.size ? 'Pilih item pesanan untuk melihat stok bebasnya.' : 'Tidak ada item pesanan yang masih membutuhkan barang.';
    refreshButton.disabled = loading || submitting;
  }

  async function reload({ preservingStatus = false } = {}) {
    if (disposed || submitting) return false;
    const turn = ++revision;
    loading = true;
    if (!preservingStatus) setStatus('Memuat data alokasi…');
    syncControls();
    try {
      const { data, error } = await client.rpc(BATCH_RPC);
      if (error) throw error;
      if (!Array.isArray(data?.batches) || !Array.isArray(data?.pending_items)) {
        throw new Error('Format ringkasan alokasi tidak dikenali.');
      }
      if (disposed || revision !== turn) return false;
      batches = new Map(data.batches.filter((row) => textId(row?.setoran_id))
        .map((row) => [textId(row.setoran_id), row]));
      items = new Map(data.pending_items
        .filter((row) => textId(row?.order_item_id) && count(row.remaining_qty) > 0)
        .map((row) => [textId(row.order_item_id), row]));
      fillSelect(batch, 'Pilih setoran', [...batches.values()].map((row) => ({
        id: textId(row.setoran_id),
        label: [row.produk, row.sku || 'SKU belum ada', row.penjahit, dateLabel(row.approved_at),
          row.eligible === true ? `Sisa ${fmt(count(row.remaining_qty))} pcs` : 'Perlu dicek']
          .filter(Boolean).join(' · '),
      })));
      fillSelect(warehouseOrder, 'Pilih item pesanan', [...items.values()].map((row) => ({
        id: textId(row.order_item_id),
        label: `${orderLabel(row)} · stok ${fmt(count(row.available_stock))} pcs`,
      })));
      syncBatchOrders();
      usable = true;
      if (!preservingStatus) setStatus('');
      return true;
    } catch (err) {
      if (!disposed && revision === turn) {
        usable = false;
        const errorText = messageOf(err, 'Coba muat ulang.');
        const previous = preservingStatus && status.textContent ? `${status.textContent} ` : '';
        setStatus(`${previous}Data alokasi belum bisa dimuat. ${errorText}`, true);
      }
      return false;
    } finally {
      if (!disposed && revision === turn) {
        loading = false;
        syncControls();
      }
    }
  }

  async function submit(mode) {
    if (disposed || submitting || loading || !usable) return;
    const args = mode === 'batch' ? batchPayload() : warehousePayload();
    if (!args) {
      setStatus('Periksa pilihan, jumlah, dan konfirmasi stok sebelum menyimpan.', true);
      return;
    }

    const fingerprint = JSON.stringify(args);
    let requestId = pendingIds.get(fingerprint);
    try {
      if (!requestId) {
        requestId = uuid(window);
        pendingIds.set(fingerprint, requestId);
        persistIds();
      }
    } catch (err) {
      setStatus(messageOf(err, 'Gagal membuat ID permintaan.'), true);
      return;
    }

    submitting = true;
    syncControls();
    setStatus('Menyimpan alokasi…');
    let saved = false;
    let needsReload = false;
    try {
      const { error } = await client.rpc(WRITE_RPC, { ...args, p_request_id: requestId });
      if (error) throw error;
      pendingIds.delete(fingerprint);
      persistIds();
      saved = true;
      needsReload = true;
      if (!disposed) {
        batchOrderQty.value = '0';
        batchStockQty.value = '0';
        warehouseQty.value = '1';
        warehouseConfirm.checked = false;
        setStatus(mode === 'batch' ? 'Alokasi setoran tersimpan.' : 'Pengambilan stok tersimpan.');
      }
    } catch (err) {
      if (isBusinessRejection(err)) {
        pendingIds.delete(fingerprint);
        persistIds();
        needsReload = true;
        setStatus(`Alokasi tidak tersimpan. ${messageOf(err, 'Periksa sisa setoran atau stok lalu coba lagi.')}`, true);
      } else {
        setStatus('Hasil penyimpanan belum bisa dipastikan. Coba simpan lagi dengan pilihan dan jumlah yang sama agar tidak tercatat dua kali.', true);
      }
    } finally {
      submitting = false;
      if (!disposed) {
        if (needsReload) await reload({ preservingStatus: true });
        else syncControls();
        if (saved && typeof onChanged === 'function') {
          try { await onChanged(); } catch { /* the allocation already succeeded */ }
        }
      }
    }
  }

  refreshButton.addEventListener('click', () => { void reload(); });
  batch.addEventListener('change', () => {
    batchOrderQty.value = '0';
    batchStockQty.value = '0';
    fillSelect(batchOrder, 'Pilih tujuan', [], '');
    syncBatchOrders();
    syncControls();
  });
  batchOrder.addEventListener('change', () => {
    batchOrderQty.value = '0';
    syncControls();
  });
  batchOrderQty.addEventListener('input', syncControls);
  batchStockQty.addEventListener('input', syncControls);
  warehouseOrder.addEventListener('change', () => {
    warehouseQty.value = '1';
    warehouseConfirm.checked = false;
    syncControls();
  });
  warehouseQty.addEventListener('input', syncControls);
  warehouseConfirm.addEventListener('change', syncControls);
  batchForm.addEventListener('submit', (event) => { event.preventDefault(); void submit('batch'); });
  warehouseForm.addEventListener('submit', (event) => { event.preventDefault(); void submit('warehouse'); });
  void reload();

  return {
    reload,
    dispose() { disposed = true; ++revision; root.remove(); style.remove(); },
  };
}
