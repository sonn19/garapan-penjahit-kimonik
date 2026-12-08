import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildPayrollReadiness} from '../app/payroll-readiness.js';

const previous={startKey:'2026-12-03',endKey:'2026-12-09',from:Date.parse('2026-12-03T00:00:00+07:00'),until:Date.parse('2026-12-10T17:00:00+07:00')};
const active={startKey:'2026-12-10',endKey:'2026-12-16',from:previous.until,until:Date.parse('2026-12-17T17:00:00+07:00')};
const getPeriod=date=>+date<active.from?previous:active;
const jobs=[
  {id:1,penjahit_user_id:'a',penjahit:'Penjahit A',produk:'Tenun A',harga_per_pcs:99000},
  {id:2,penjahit_user_id:'b',penjahit:'Penjahit B',produk:'Tenun B',harga_per_pcs:75000},
];
const eligible=(garapan_id,approved_at,jumlah_diajukan,harga_per_pcs_snapshot)=>({garapan_id,approved_at,jumlah_diajukan,harga_per_pcs_snapshot,status:'Disetujui'});
const payment=(period,penjahit_user_id,jumlah_dibayar)=>({periode_mulai:period.startKey,periode_selesai:period.endKey,penjahit_user_id,jumlah_dibayar});

test('payroll readiness separates the Thursday cutoff, partial payments, and pending approvals',()=>{
  const data=buildPayrollReadiness({
    jobs,period:previous,getPeriod,
    submissions:[
      eligible(1,'2026-12-10T16:59:59.999+07:00',2,'20000'),
      eligible(1,'2026-12-10T17:00:00+07:00',3,20000),
      {garapan_id:1,jumlah_diajukan:4,status:'Menunggu',created_at:'2026-12-02T08:00:00+07:00'},
    ],
    payments:[payment(previous,'a','5000'),payment(active,'a',3000)],
  });
  assert.equal(data.pending.length,1);
  assert.equal(data.pending[0].qty,4);
  assert.equal(data.current.due,35000);
  assert.deepEqual(data.current.unpaid,[{name:'Penjahit A',earned:40000,paid:5000,due:35000}]);
});

test('missing snapshot excludes that tailor’s uncertain balance and does not hide known historical arrears',()=>{
  const data=buildPayrollReadiness({
    jobs,period:active,getPeriod,
    submissions:[
      eligible(1,'2026-12-10T16:59:59.999+07:00',2,20000),
      eligible(1,'2026-12-10T17:00:00+07:00',3,20000),
      eligible(1,'2026-12-11T10:00:00+07:00',1,null),
      eligible(2,'2026-12-11T10:00:00+07:00',2,15000),
      eligible(2,'2026-12-11T11:00:00+07:00',1,0),
    ],
    payments:[payment(previous,'a',10000),payment(active,'a',20000)],
  });
  assert.equal(data.current.due,30000);
  assert.equal(data.current.unpaid[0].name,'Penjahit B');
  assert.equal(data.current.issues.length,1);
  assert.match(data.current.issues[0].reason,/Tarif/);
  assert.equal(data.past[0].period.startKey,previous.startKey);
  assert.equal(data.past[0].due,30000);
});

test('payments without approved wages are flagged, invalid historical payment keys are not attributed',()=>{
  const data=buildPayrollReadiness({
    jobs,period:active,getPeriod,
    submissions:[eligible(1,'invalid date',2,20000),eligible(100,'2026-12-11T09:00:00+07:00',3,10000)],
    payments:[payment(active,'b',15000),{...payment(previous,'a',10000),periode_selesai:'2026-12-10'}],
  });
  assert.equal(data.outsideReconciliation,2);
  assert.equal(data.current.issues[0].reason,'Pekerjaan asal tidak ditemukan');
  assert.equal(data.current.due,0);
  assert.deepEqual(data.current.discrepancies,[{name:'Penjahit B',extra:15000}]);
});
