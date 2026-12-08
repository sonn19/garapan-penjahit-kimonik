const collation = new Intl.Collator('id-ID', { numeric: true });

/** Read-only slip, mirrors the payout RPC: wages use the approval-time rate. */
export function buildTailorSlip({ userId, period, jobs, submissions, payments, dayKey }) {
  if (!userId) return null;
  const id = String(userId);
  const ownedJobs = new Map(jobs.filter(job => String(job.penjahit_user_id) === id)
    .map(job => [String(job.id), job]));
  const groups = new Map();
  let earned = 0, paid = 0, missing = 0;
  for (const row of submissions) {
    if (String(row.user_id) !== id || row.status !== 'Disetujui') continue;
    const stamp = Date.parse(row.approved_at);
    if (!(stamp >= period.from && stamp < period.until)) continue;
    const job = ownedJobs.get(String(row.garapan_id));
    // Never show a job outside this account, even if other data were returned.
    if (!job) { missing++; continue; }
    const qty = Number(row.jumlah_diajukan);
    const rate = Number(row.harga_per_pcs_snapshot);
    const valid = row.jumlah_diajukan != null && Number.isInteger(qty) && qty > 0 &&
      row.harga_per_pcs_snapshot != null && Number.isFinite(rate) && rate >= 0;
    const day = dayKey(new Date(stamp));
    const key = JSON.stringify([day, String(job.id), valid ? rate : null]);
    if (!groups.has(key)) groups.set(key, {
      day, product:job.produk || 'Garapan', sku:job.sku || '', pieces:0, rate:valid ? rate : null, amount:valid ? 0 : null
    });
    const item = groups.get(key);
    item.pieces += row.jumlah_diajukan != null && Number.isInteger(qty) && qty > 0 ? qty : 0;
    if (valid) { item.amount += qty * rate; earned += qty * rate; }
    else missing++;
  }
  for (const row of payments) {
    if (String(row.penjahit_user_id) !== id || row.periode_mulai !== period.startKey || row.periode_selesai !== period.endKey) continue;
    const amount = Number(row.jumlah_dibayar);
    if (row.jumlah_dibayar == null || !Number.isFinite(amount) || amount < 0) missing++;
    else paid += amount;
  }
  const rows = [...groups.values()].sort((a,b) => a.day.localeCompare(b.day) ||
    collation.compare(a.product,b.product) || collation.compare(a.sku,b.sku));
  const unresolved = missing > 0 || paid - earned > 0.005;
  return { rows, earned, paid, remaining: unresolved ? null : Math.max(0, earned - paid), unresolved };
}
