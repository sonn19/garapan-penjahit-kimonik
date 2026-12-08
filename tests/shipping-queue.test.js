import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseHTML } from 'linkedom';
import { classifyShippingOrder, mountShippingQueue } from '../app/shipping-queue.js';

const line = { order_item_id: 1, required_qty: 2, covered_qty: 2, nama_produk: 'Kimono Uji' };
const paid = { status: 'LUNAS', status_pembayaran: 'LUNAS', required_qty: 2, covered_qty: 2, items: [line] };

test('shipment status takes precedence; a tracking number alone is not proof of dispatch', () => {
  assert.equal(classifyShippingOrder({ ...paid, status: 'DIKIRIM' }).group, 'shipped');
  assert.equal(classifyShippingOrder({ ...paid, status: 'SELESAI' }).group, 'shipped');
  assert.equal(classifyShippingOrder({ ...paid, status: 'DIBATALKAN', nomor_resi: '1234' }), null);
  assert.equal(classifyShippingOrder({ ...paid, nomor_resi: '1234' }).group, 'review');
});

test('paid, coherent per-item coverage is mandatory for packing readiness', () => {
  assert.equal(classifyShippingOrder(paid).group, 'ready');
  assert.equal(classifyShippingOrder({ ...paid, status_pembayaran: 'MENUNGGU_VERIFIKASI' }).group, 'payment');
  assert.equal(classifyShippingOrder({ ...paid, status_pembayaran: 'DIKEMBALIKAN' }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, status_pembayaran: null }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, covered_qty: 1, items: [{ ...line, covered_qty: 1 }] }).group, 'waiting');
  assert.equal(classifyShippingOrder({ ...paid, items: [] }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, items: [{ ...line, covered_qty: null }] }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, items: [{ ...line, covered_qty: 1 }] }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, required_qty: 4, covered_qty: 4, items: [line, line] }).group, 'review');
  assert.equal(classifyShippingOrder({ ...paid, required_qty: '2', covered_qty: '2' }).group, 'ready');
});

test('queue recovers from a read error, renders text safely, and opens an order by code', async () => {
  const { document } = parseHTML('<html><body><section id="queue"></section></body></html>');
  const root = document.getElementById('queue');
  const calls = [];
  const opened = [];
  let unavailable = true;
  const queue = mountShippingQueue({
    document, root,
    client: { async rpc(...args) {
      calls.push(args);
      if (unavailable) return { error: { message: 'internal failure' } };
      return {
        data: [
          { ...paid, kode_order: 'KIM-READY', items: [{ ...line, nama_produk: '<img src="x">' }] },
          { ...paid, kode_order: 'KIM-WAIT', covered_qty: 0, items: [{ ...line, covered_qty: 0 }] },
        ],
      };
    } },
    onOpen(code) { opened.push(code); },
  });
  await queue.refresh();
  assert.match(root.textContent, /belum bisa dimuat/);
  assert.doesNotMatch(root.textContent, /internal failure/);
  unavailable = false;
  await queue.refresh();
  assert.deepEqual(calls, [1, 2].map(() => ['kimonik_fulfillment_queue', undefined, { get: true }]));
  assert.match(root.textContent, /Siap dipacking \(1\)/);
  assert.match(root.textContent, /KIM-READY/);
  assert.match(root.textContent, /<img src="x">/);
  assert.equal(root.querySelector('img'), null);
  root.querySelector('[aria-label="Buka pesanan KIM-READY"]').click();
  assert.deepEqual(opened, ['KIM-READY']);
  const waiting = [...root.querySelectorAll('button')].find(el => el.textContent.startsWith('Menunggu jahitan'));
  waiting.click();
  assert.match(root.textContent, /KIM-WAIT/);
  assert.match(root.textContent, /Kurang 2 pcs/);
});
