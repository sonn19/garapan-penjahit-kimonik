const queueGroups = [
  ['ready', 'Siap dipacking'],
  ['waiting', 'Menunggu jahitan/barang'],
  ['payment', 'Menunggu pembayaran'],
  ['shipped', 'Sudah dikirim'],
  ['review', 'Perlu dicek'],
];

const queueGroupLabels = new Map(queueGroups);
const shipped = new Set(['DIKIRIM', 'SELESAI']);
const open = new Set(['BARU', 'MENUNGGU_PEMBAYARAN', 'LUNAS', 'DIPROSES']);
const normalize = value => String(value ?? '').trim().toUpperCase();
const count = value => {
  if (typeof value !== 'number' && !(typeof value === 'string' && /^\d+$/.test(value))) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number >= 0 ? number : null;
};
const usableId = value => typeof value === 'number' ? Number.isSafeInteger(value) && value > 0
  : typeof value === 'string' && /^[1-9]\d*$/.test(value);

export function classifyShippingOrder(order) {
  const status = normalize(order?.status);
  const payment = normalize(order?.status_pembayaran);
  const tracking = String(order?.nomor_resi ?? '').trim();
  const lines = Array.isArray(order?.items) ? order.items : [];
  const required = count(order?.required_qty);
  const covered = count(order?.covered_qty);
  const ids = new Set();
  let requiredSum = 0;
  let coveredSum = 0;
  let hasEvidence = required > 0 && covered !== null && lines.length > 0;
  for (const line of lines) {
    const lineRequired = count(line?.required_qty);
    const lineCovered = count(line?.covered_qty);
    const id = String(line?.order_item_id ?? '');
    if (!usableId(line?.order_item_id) || ids.has(id) || !(lineRequired > 0) ||
        lineCovered === null || lineCovered > lineRequired) {
      hasEvidence = false;
      continue;
    }
    ids.add(id);
    requiredSum += lineRequired;
    coveredSum += lineCovered;
  }
  hasEvidence = hasEvidence && requiredSum === required && coveredSum === covered;

  if (status === 'DIBATALKAN') return null;
  if (shipped.has(status)) return { group: 'shipped', hasEvidence };
  if (tracking) return { group: 'review', reason: 'Sudah ada resi, tetapi status belum dikirim.', hasEvidence };
  if (!open.has(status)) return { group: 'review', reason: 'Status pesanan belum dapat dipastikan.', hasEvidence };
  if (payment !== 'LUNAS') {
    if (['BELUM_BAYAR', 'MENUNGGU_VERIFIKASI'].includes(payment) || status === 'MENUNGGU_PEMBAYARAN') {
      return { group: 'payment', hasEvidence };
    }
    return { group: 'review', reason: 'Status pembayaran perlu diperiksa.', hasEvidence };
  }
  if (!hasEvidence) return { group: 'review', reason: 'Data kecukupan barang belum lengkap. Cek stok sebelum packing.', hasEvidence };
  if (covered < required) return { group: 'waiting', hasEvidence };
  return { group: 'ready', hasEvidence };
}

export const shippingQueueStyles = `
.shipping-queue{margin:0 0 20px;padding:18px;border:1px solid var(--line);border-radius:16px;background:var(--surface);color:var(--text)}
.shipping-queue .queue-header,.shipping-queue .queue-pager{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:9px}
.shipping-queue .queue-header h2{margin:0;font-size:18px}
.shipping-queue .queue-hint,.shipping-queue .queue-status{margin:8px 0;color:var(--muted);font-size:13px;line-height:1.5}
.shipping-queue .queue-status:empty{display:none}
.shipping-queue .queue-buttons{display:flex;flex-wrap:wrap;gap:7px;margin:12px 0}
.shipping-queue button{font-size:13px;max-width:100%;white-space:normal;overflow-wrap:anywhere}
.shipping-queue .queue-buttons button[aria-pressed="true"]{background:var(--primary);color:#fff;font-weight:700}
.shipping-queue [hidden]{display:none!important}
.shipping-queue ul{list-style:none;margin:0;padding:0}
.shipping-queue .queue-row{padding:10px 0;border-top:1px solid var(--line)}
.shipping-queue .queue-order-header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 14px}
.shipping-queue .queue-order-header strong{overflow-wrap:anywhere}
.shipping-queue .queue-items{padding-inline-start:12px;font-size:13px;line-height:1.5;overflow-wrap:anywhere}
.shipping-queue .queue-items li{margin-top:3px}
.shipping-queue .queue-pager{margin-top:8px}
@media(max-width:540px){.shipping-queue{padding:12px}.shipping-queue .queue-buttons{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))}.shipping-queue .queue-order-header button{min-height:42px}.shipping-queue .queue-header button{min-height:42px}}
`;

export function mountShippingQueue({ document, root, client, onOpen }) {
  const make = (tag, value, className) => {
    const el = document.createElement(tag);
    if (value !== undefined) el.textContent = value;
    if (className) el.className = className;
    return el;
  };
  const button = (label, click) => {
    const el = make('button', label, 'btn secondary small');
    el.type = 'button';
    el.addEventListener('click', click);
    return el;
  };
  const header = make('div', undefined, 'queue-header');
  const title = make('h2', 'Antrean Pengiriman');
  title.id = 'shippingQueueTitle';
  const refreshButton = button('Perbarui antrean', () => { void refresh(); });
  header.append(title, refreshButton);
  const help = make('p', 'Pesanan siap dipacking setelah pembayaran lunas dan semua barangnya tercatat siap.', 'queue-hint');
  const filters = make('div', undefined, 'queue-buttons');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Status antrean pengiriman');
  const feedback = make('p', '', 'queue-status');
  feedback.setAttribute('role', 'status');
  const list = make('ul');
  const pager = make('div', undefined, 'queue-pager');
  const prev = button('Sebelumnya', () => { page--; paintRows(); });
  const next = button('Berikutnya', () => { page++; paintRows(); });
  const pageLabel = make('span', '', 'queue-status');
  pageLabel.setAttribute('aria-live', 'polite');
  pager.append(prev, pageLabel, next);
  root.append(header, help, filters, feedback, list, pager);

  const tabs = new Map();
  let selected = 'ready';
  let grouped = new Map();
  let page = 0;
  const perPage = 10;
  let request = 0;
  let manuallySelected = false;

  for (const [key, label] of queueGroups) {
    const tab = button(label, () => {
      manuallySelected = true;
      selected = key;
      page = 0;
      paintRows();
    });
    tab.setAttribute('aria-pressed', String(key === selected));
    tabs.set(key, tab);
    filters.append(tab);
  }
  filters.hidden = true;
  pager.hidden = true;

  function paintRows() {
    const entries = grouped.get(selected) ?? [];
    const pages = Math.ceil(entries.length / perPage);
    page = Math.min(Math.max(page, 0), Math.max(0, pages - 1));
    for (const [key, label] of queueGroups) {
      const tab = tabs.get(key);
      tab.textContent = label + ' (' + (grouped.get(key)?.length ?? 0) + ')';
      tab.setAttribute('aria-pressed', String(key === selected));
    }
    list.replaceChildren();
    pager.hidden = pages <= 1;
    prev.disabled = page === 0;
    next.disabled = page >= pages - 1;
    pageLabel.textContent = pages > 1 ? 'Halaman ' + (page + 1) + ' dari ' + pages : '';
    feedback.textContent = entries.length ? '' : 'Tidak ada pesanan: ' + queueGroupLabels.get(selected).toLowerCase() + '.';
    for (const { order, group, reason, hasEvidence } of entries.slice(page * perPage, (page + 1) * perPage)) {
      const row = make('li', undefined, 'queue-row');
      const heading = make('div', undefined, 'queue-order-header');
      const code = typeof order.kode_order === 'string' ? order.kode_order.trim() : '';
      heading.append(make('strong', code || 'Pesanan tanpa kode'));
      if (code) {
        const action = button('Buka pesanan', () => onOpen(code));
        action.setAttribute('aria-label', 'Buka pesanan ' + code);
        heading.append(action);
      }
      row.append(heading);

      let detail = reason;
      if (group === 'shipped') {
        detail = 'Status ' + (normalize(order.status) === 'SELESAI' ? 'selesai' : 'dikirim');
        if (order.nomor_resi) detail += ' · Resi ' + String(order.nomor_resi);
      } else if (group === 'payment') {
        detail = normalize(order.status_pembayaran) === 'MENUNGGU_VERIFIKASI'
          ? 'Pembayaran menunggu verifikasi.' : 'Pembayaran belum lunas.';
      } else if (hasEvidence) {
        detail = count(order.covered_qty) + ' dari ' + count(order.required_qty) + ' pcs siap.'
          + (group === 'waiting' ? ' Kurang ' + (count(order.required_qty) - count(order.covered_qty)) + ' pcs.' : '');
      }
      if (detail) row.append(make('p', detail, 'queue-hint'));

      if (hasEvidence && (group === 'ready' || group === 'waiting')) {
        const details = make('ul', undefined, 'queue-items');
        for (const item of order.items) {
          const title = [item.nama_produk || 'Barang', item.nama_variasi].filter(Boolean).join(' · ');
          const sku = item.sku ? ' [' + String(item.sku) + ']' : '';
          details.append(make('li', title + sku + ' — ' + count(item.covered_qty) + '/' + count(item.required_qty) + ' pcs siap'));
        }
        row.append(details);
      }
      list.append(row);
    }
  }

  async function refresh() {
    const version = ++request;
    refreshButton.disabled = true;
    feedback.textContent = 'Memuat antrean pengiriman…';
    filters.hidden = true;
    list.replaceChildren();
    pager.hidden = true;
    try {
      const { data, error } = await client.rpc('kimonik_fulfillment_queue', undefined, { get: true });
      if (version !== request || !root.isConnected) return;
      if (error || !Array.isArray(data)) throw Error('Antrean pengiriman tidak tersedia.');
      grouped = new Map(queueGroups.map(([key]) => [key, []]));
      for (const order of data) {
        const result = classifyShippingOrder(order);
        if (result) grouped.get(result.group).push({ order: order ?? {}, ...result });
      }
      for (const [key, entries] of grouped) {
        entries.sort((left, right) => {
          const a = Date.parse(left.order.created_at);
          const b = Date.parse(right.order.created_at);
          return Number.isFinite(a) && Number.isFinite(b) ? (key === 'shipped' ? b-a : a-b)
            : Number.isFinite(a) ? -1 : Number.isFinite(b) ? 1 : 0;
        });
      }
      if (!manuallySelected && !grouped.get(selected)?.length) {
        selected = queueGroups.find(([key]) => grouped.get(key)?.length)?.[0] ?? 'ready';
      }
      filters.hidden = false;
      if (![...grouped.values()].some(entries => entries.length)) {
        paintRows();
        feedback.textContent = 'Belum ada pesanan dalam antrean pengiriman.';
      } else {
        paintRows();
      }
    } catch {
      if (version !== request || !root.isConnected) return;
      feedback.textContent = 'Antrean pengiriman belum bisa dimuat. Tekan Perbarui antrean untuk mencoba lagi.';
    } finally {
      if (version === request && root.isConnected) refreshButton.disabled = false;
    }
  }

  return { refresh };
}
