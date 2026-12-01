/* Owner-authorized working estimates, not verified supplier costs.
   Run with private product/HPP/variant JSON input paths; output is a reviewable plan.
   Never overwrites an existing HPP version. Rules are intentionally reproducible. */
const fs=require('node:fs');
const keys=['biaya_bahan','biaya_jahit','biaya_aksesoris','biaya_lainnya'];
const rules=[
 ['Masker',/\bMASKER\b/,[4000,2000,500,1500]],
 ['Gelang',/\bGELANG\b/,[12000,0,1000,2000]],
 ['Obi terpisah',/^SHIMA OBI\b/,[20000,5000,1000,4000]],
 ['Tanktop / inner',/\b(TANKTOP|TANK TOP|INNER)\b/,[25000,12000,3000,5000]],
 ['Anak',/^ANAK\b/,[35000,20000,3000,7000]],
 ['Rok',/\b(ROK|SKIRT)\b/,[40000,20000,3000,7000]],
 ['Kemeja panjang',/\b(KEMEJA|SHIRT|KMJ)\b.*\b(PANJANG|PJNG|PJG|LONG)\b/,[50000,50000,5000,10000]],
 ['Kemeja',/\b(KEMEJA|SHIRT|KMJ)\b/,[45000,35000,5000,10000]],
 ['Dress',/\b(DRESS|KAFTAN|GAMIS)\b/,[65000,40000,5000,10000]],
 ['Kebaya',/\b(KEBAYA|BROKAT)\b/,[65000,45000,8000,12000]],
 ['Tunik',/\bTUNIK\b/,[55000,35000,5000,10000]],
 ['Outer / rompi',/\b(OUTER|VEST|ROMPI|KIMONO|CARDIGAN)\b/,[40000,25000,5000,10000]],
 ['Set',/\b(SET|SETELAN)\b/,[85000,45000,8000,12000]],
];
function canonical(name){return String(name||'').toUpperCase().replace(/\b(KIMONIK|BAJU|TENUN|COUPLE|KONDANGAN|WISUDA|PREWEDDING|PREWED|LAMARAN)\b/g,' ').replace(/[^A-Z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
function buildPlan(products,existing,variantStats=[]){
 const byId=new Map(products.map(p=>[String(p.id),p])),has=new Set(existing.map(h=>String(h.produk_id))),references=new Map(),prices=new Map();
 const variants=new Map(variantStats.map(v=>[String(v.produk_id),v]));
 for(const p of products){const v=variants.get(String(p.id)),price=Number(v?.median_harga||p.harga_jual||0),name=canonical(p.nama_produk);if(price>0&&!prices.has(name))prices.set(name,price)}
 // The most recent stored version is the only eligible reference for an alias.
 const latest=[...existing].sort((a,b)=>Date.parse(b.berlaku_mulai)-Date.parse(a.berlaku_mulai)||Number(b.id)-Number(a.id)),seen=new Set();
 for(const h of latest){if(seen.has(String(h.produk_id)))continue;seen.add(String(h.produk_id));const p=byId.get(String(h.produk_id));if(p&&!references.has(canonical(p.nama_produk)))references.set(canonical(p.nama_produk),h)}
 return products.filter(p=>!has.has(String(p.id))).map(p=>{
  const n=canonical(p.nama_produk),v=variants.get(String(p.id));let amounts,label,basis;
  const ref=references.get(n);
  if(ref){amounts=keys.map(k=>Number(ref[k]));label='Referensi nama produk yang sama';basis='Mengikuti komponen HPP tersimpan pada alias nama yang sama; kesamaan biaya belum diverifikasi.'}
  else if(/\bANDINI\b/.test(n)){amounts=[30000,25000,5000,15000];label='Referensi seri Andini';basis='Mengikuti biaya seri Andini yang sudah tersimpan; warna dan ukuran belum diverifikasi.'}
  else if(/\bARJUNA\b/.test(n)){amounts=[50000,30000,5000,15000];label='Referensi seri Arjuna';basis='Mengikuti total Rp100.000 pada seri Arjuna; komponen dan varian belum diverifikasi.'}
  else{const rule=rules.find(([,re])=>re.test(n));if(rule){[label,,amounts]=rule;basis='Asumsi biaya per jenis produk, mengacu kisaran komponen yang tersimpan; bukan harga pemasok terverifikasi.'}
   else{const price=Number(v?.median_harga||p.harga_jual||prices.get(n)||0);label=price>0?'Asumsi 45% harga jual':'Asumsi produk umum';const total=price>0?Math.max(15000,Math.round(price*.45/5000)*5000):75000;const jahit=Math.round(total*.30/1000)*1000,aksesoris=Math.round(total*.05/1000)*1000,lain=Math.round(total*.10/1000)*1000;amounts=[total-jahit-aksesoris-lain,jahit,aksesoris,lain];basis=price>0?'Jenis belum jelas; asumsi sementara 45% median harga variasi atau harga jual referensi Rp'+price+'. Rasio ini asumsi kerja, bukan biaya aktual.':'Jenis dan harga belum jelas; asumsi sementara Rp75.000 per unit. Prioritas pemeriksaan.'}
  }
  const mixed=v&&Number(v.harga_max)>Number(v.harga_min)*1.5;
  return {produk_id:Number(p.id),nama_produk:p.nama_produk,sku:p.sku,...Object.fromEntries(keys.map((k,i)=>[k,amounts[i]])),total_hpp:amounts.reduce((a,b)=>a+b,0),is_estimasi:true,catatan_estimasi:'ESTIMASI AWAL ATAS PERMINTAAN OWNER. '+basis+' Satu HPP per produk untuk seluruh variasi; bukan perhitungan biaya riil tiap variasi.'+(mixed?' Harga variasi beragam; perlu dipisah kemeja/dress/aksesori saat validasi.':''),metode:label};
 });
}
module.exports={buildPlan,canonical};
if(require.main===module){const products=fs.readFileSync(process.argv[2],'utf8').trim().split('\n').map(s=>JSON.parse(s)),hpp=JSON.parse(fs.readFileSync(process.argv[3],'utf8')),variants=JSON.parse(fs.readFileSync(process.argv[4],'utf8'));const plan=buildPlan(products,hpp,variants);fs.writeFileSync(process.argv[5],JSON.stringify(plan));const methods={};for(const r of plan)methods[r.metode]=(methods[r.metode]||0)+1;console.log(JSON.stringify({produk_diisi:plan.length,metode:methods,min:Math.min(...plan.map(p=>p.total_hpp)),max:Math.max(...plan.map(p=>p.total_hpp))}))}
