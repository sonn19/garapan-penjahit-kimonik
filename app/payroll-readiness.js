/**
 * Read-only reconciliation for the weekly payroll check. It does not create
 * payments. Calendar boundaries come from the same helper as settlement.
 */
export function buildPayrollReadiness({jobs, submissions, payments, period, getPeriod}) {
  const jobById = new Map(jobs.map(job => [String(job.id), job]));
  const periods = new Map();
  const pending = [];
  let outsideReconciliation = 0;

  function number(value) {
    if ((typeof value !== "number" && typeof value !== "string") || String(value).trim() === "") return null;
    const result = Number(value);
    return Number.isFinite(result) && result >= 0 && result <= Number.MAX_SAFE_INTEGER ? result : null;
  }

  function bucket(target) {
    if (!periods.has(target.startKey)) periods.set(target.startKey, {period:target, people:new Map(), issues:[]});
    return periods.get(target.startKey);
  }

  const current = bucket(period);

  function person(group, id, name) {
    const key = String(id);
    if (!group.people.has(key)) group.people.set(key, {id:key, name:name || "", earned:0, paid:0, incomplete:false});
    const record = group.people.get(key);
    if (!record.name && name) record.name = name;
    return record;
  }

  const names = new Map();
  for (const job of jobs) {
    if (job.penjahit_user_id && job.penjahit) names.set(String(job.penjahit_user_id), job.penjahit);
  }

  for (const s of submissions) {
    const job = jobById.get(String(s.garapan_id));
    const detail = {name:job?.penjahit || "Penjahit", product:job?.produk || "Pekerjaan tidak tersedia", qty:number(s.jumlah_diajukan)};
    if (s.status === "Menunggu") {
      // Approval time, not submission time, decides which week this belongs to.
      pending.push(detail);
      continue;
    }
    if (s.status !== "Disetujui") continue;
    const stamp = typeof s.approved_at === "string" || s.approved_at instanceof Date
      ? new Date(s.approved_at) : new Date(NaN);
    if (!Number.isFinite(+stamp)) {
      outsideReconciliation++;
      continue;
    }
    const target = getPeriod(stamp);
    if (target.from > period.from) continue;
    const group = bucket(target);
    const id = job?.penjahit_user_id || s.user_id;
    const row = id ? person(group,id,job?.penjahit || names.get(String(id))) : null;
    const rate = number(s.harga_per_pcs_snapshot);
    const amount = detail.qty !== null && Number.isSafeInteger(detail.qty) && detail.qty > 0 && rate !== null ? detail.qty * rate : null;
    if (!job || !row || amount === null || amount > Number.MAX_SAFE_INTEGER) {
      const reason = !job ? "Pekerjaan asal tidak ditemukan"
        : !row ? "Akun penjahit tidak ditemukan"
        : rate === null ? "Tarif saat persetujuan belum tercatat"
        : "Jumlah atau nominal tidak valid";
      group.issues.push({...detail,reason});
      if (row) row.incomplete = true;
      continue;
    }
    row.earned += amount;
  }

  for (const payment of payments) {
    const key = String(payment.periode_mulai || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) {
      outsideReconciliation++;
      continue;
    }
    // 18:00 WIB is after both the legacy midnight and the new 17:00 cutoffs.
    const stamp = new Date(key + "T18:00:00+07:00");
    if (!Number.isFinite(+stamp)) {
      outsideReconciliation++;
      continue;
    }
    const target = getPeriod(stamp);
    if (target.from > period.from) continue;
    if (target.startKey !== key || target.endKey !== String(payment.periode_selesai || "") || !payment.penjahit_user_id) {
      outsideReconciliation++;
      continue;
    }
    const group = bucket(target);
    const id = payment.penjahit_user_id;
    const row = person(group,id,names.get(String(id)));
    const amount = number(payment.jumlah_dibayar);
    if (amount === null || amount === 0) {
      row.incomplete = true;
      group.issues.push({name:row.name || "Penjahit",product:"Catatan pembayaran",qty:null,reason:"Nominal pembayaran tidak valid"});
      continue;
    }
    row.paid += amount;
  }

  function close(group) {
    const unpaid = [];
    const discrepancies = [];
    let incomplete = 0;
    for (const row of group.people.values()) {
      if (row.incomplete) {
        incomplete++;
        continue;
      }
      const diff = row.earned - row.paid;
      const epsilon = Number.EPSILON * Math.max(1, row.earned, row.paid) * 8;
      const name = row.name || "Penjahit";
      if (diff > epsilon) unpaid.push({name,earned:row.earned,paid:row.paid,due:diff});
      else if (diff < -epsilon) discrepancies.push({name,extra:-diff});
    }
    const byName = (a,b) => a.name.localeCompare(b.name,"id");
    unpaid.sort(byName);
    discrepancies.sort(byName);
    return {period:group.period, issues:group.issues, incomplete, discrepancies, unpaid,
      due:unpaid.reduce((total,row)=>total+row.due,0)};
  }

  const past = [...periods.values()]
    .filter(group => group.period.from < period.from)
    .map(close)
    .filter(group => group.unpaid.length || group.issues.length || group.discrepancies.length)
    .sort((a,b) => b.period.from - a.period.from);

  return {pending, current:close(current), past, outsideReconciliation};
}
