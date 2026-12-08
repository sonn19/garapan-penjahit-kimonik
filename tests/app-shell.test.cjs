/* Integration checks against the real Supabase SDK, with all backend requests
   intercepted. No production accounts, transactions, or database writes. */
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
let base = process.env.KIMONIK_TEST_URL;
let server;
const backend = 'https://ilxahxzrtzpzhnlskfns.supabase.co';
const id = '12345678-1234-4123-8123-123456789012';
const sdkPath = process.env.KIMONIK_TEST_SDK;
let browser;
let sdk;
test.before(async () => {
  if (!base) {
    const root = path.resolve(__dirname, '..');
    server = require('node:http').createServer((req,res) => {
      const file = path.resolve(root, '.' + new URL(req.url,'http://localhost').pathname);
      if (!file.startsWith(root + path.sep)) {res.writeHead(403).end();return;}
      fs.readFile(file,(error,body) => {
        if(error) {res.writeHead(404).end();return;}
        const types={'.js':'application/javascript','.css':'text/css','.html':'text/html','.svg':'image/svg+xml'};
        res.setHeader('Content-Type',(types[path.extname(file)]||'application/octet-stream')+';charset=utf-8');res.end(body);
      });
    });
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    base='http://127.0.0.1:'+server.address().port;
  }
  sdk = sdkPath ? fs.readFileSync(sdkPath,'utf8') : await (await fetch('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.js')).text();
  browser = await chromium.launch({headless:true, ...(process.env.KIMONIK_TEST_CHROMIUM ? {executablePath:process.env.KIMONIK_TEST_CHROMIUM} : {})});
});
test.after(async () => { await browser?.close(); await new Promise(resolve=>server ? server.close(resolve) : resolve()); });
async function setup(role, options = {}) {
  const context = await browser.newContext({viewport:options.viewport || {width:1366,height:900}});
  const user = {id,email:'fixture@example.test',aud:'authenticated',role:'authenticated',app_metadata:{provider:'email'},user_metadata:{}};
  const jwt = [Buffer.from(JSON.stringify({alg:'HS256',typ:'JWT'})).toString('base64url'),Buffer.from(JSON.stringify({sub:id,exp:Math.floor(Date.now()/1000)+3600,role:'authenticated',aud:'authenticated'})).toString('base64url'),'test-signature'].join('.');
  const session = {access_token:jwt,refresh_token:'fixture-refresh',token_type:'bearer',expires_in:3600,expires_at:Math.floor(Date.now()/1000)+3600,user};
  let loginCount = 0;
  const writes = [],errors = [],calls = [],requests = [];
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    requests.push({url:url.href,type:request.resourceType(),method:request.method()});
    if(url.origin === backend) {
      if(request.method()==='OPTIONS') return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
      if(request.method()!=='GET'&&request.method()!=='HEAD')calls.push({path:url.pathname,body:request.postDataJSON()});
      if(request.method()==='HEAD'&&url.pathname.endsWith('/garapan_setoran')&&options.approvalCount!=null)return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-expose-headers':'content-range','content-range':'0-0/'+options.approvalCount},body:''});
      const override=await options.backend?.(request,url);
      if(override!==undefined)return route.fulfill({status:override?.__status||200,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(override?.__status?override.body:override)});
      let data = [];
      let status = 200;
      if(url.pathname.includes('/kimonik-login')) {
        loginCount++;
        if(JSON.parse(request.postData()).password !== 'fixture-password') { status=401;data={error:'Login gagal'}; }
        else data=session;
      } else if(url.pathname === '/auth/v1/user') data=user;
      else if(url.pathname.includes('/auth/v1/token')) data=session;
      else if(url.pathname.includes('/auth/v1/logout')) return route.fulfill({status:204,headers:{'access-control-allow-origin':'*'}});
      else if(url.pathname.includes('/rest/v1/profiles')) {
        data={id,nama:'Tim Uji',username:'fixture',role:options.roleRef?.value || role};
        if(!url.searchParams.has('id')) data=[data,...(options.people||[])];
      } else if(url.pathname.includes('/rest/v1/master_produk') && !url.pathname.includes('variasi')) data=[{id:1,nama_produk:'Produk Uji',nama_katalog:'Produk Uji',sku:'TEST-01',kategori:'Kimono',foto_url:null}];
      else if(url.pathname.includes('/rest/v1/rpc/')) {
        const name = url.pathname.split('/').pop();
        if(!['admin_get_orders','admin_get_pembayaran_penjahit','kimonik_kelengkapan_hpp','kimonik_fulfillment_queue','kimonik_stock_workbench'].includes(name)) writes.push(name);
      } else if(request.method() !== 'GET' && request.method() !== 'HEAD') writes.push(url.pathname);
      return route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
    }
    if(url.hostname === 'cdn.jsdelivr.net') {
      if(url.pathname.includes('@supabase/supabase-js')) return route.fulfill({contentType:'application/javascript',body:sdk+';globalThis.__sdkClients=0;const _create=globalThis.supabase.createClient;globalThis.supabase.createClient=(...args)=>{globalThis.__sdkClients++;return _create(...args)};'});
      if(url.pathname.includes('/xlsx@'))return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(require.resolve('xlsx/dist/xlsx.full.min.js'),'utf8')});
      if(url.pathname.includes('/jsbarcode@'))return route.fulfill({contentType:'application/javascript',body:fs.readFileSync(require.resolve('jsbarcode/dist/JsBarcode.all.min.js'),'utf8')});
      return route.abort();
    }
    if(url.origin === new URL(base).origin) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror', e => errors.push(e.message));
  async function login(route = '/admin.html') {
    await page.goto(base+route);
    await page.locator('#login-form').waitFor({state:'visible'});
    await page.locator('#identifier').fill('fixture');
    await page.locator('#password').fill('fixture-password');
    await page.locator('#login-button').click();
    await page.locator('#app-shell').waitFor({state:'visible'});
  }
  async function menu(id) {
    await page.locator(`#app-nav a[data-route="${id}"]`).click();
    await page.locator('#app-nav a[data-route="'+id+'"][aria-current="page"]').waitFor();
    const key=id==='audit'?'dashboard':id;
    const module=page.locator('section.feature-module[data-module="'+key+'"]:visible');
    await module.waitFor();
    await page.locator('#module-status').waitFor({state:'hidden'});
    return module;
  }
  return {context,page,login,menu,errors,writes,calls,requests,loginCount:()=>loginCount};
}
test('owner: legacy entry, all menus, preserved inputs, shared audit, history and logout', async () => {
  const t=await setup('owner');
  try {
    await t.login('/master-katalog.html');
    assert.match(t.page.url(),/admin\.html#\/produk$/);
    let product = t.page.locator('section.feature-module:visible');
    await product.locator('#app').waitFor({state:'visible'});
    await product.locator('#search').fill('draft yang disimpan');
    const documentRequests=t.requests.filter(r=>r.type==='document').length;
    await t.menu('order');
    product=await t.menu('produk');
    assert.equal(t.requests.filter(r=>r.type==='document').length,documentRequests);
    assert.equal(await product.locator('#search').inputValue(),'draft yang disimpan');
    assert.equal(t.loginCount(),1);
    assert.equal(await product.locator('#km-sidebar').count(),0);
    for(const id of ['dashboard','owner','order','produk','penjahit','hpp','hpp-massal','hpp-shopee','import-shopee','pembukuan','akun','audit']) {
      const frame=await t.menu(id);
      const app=frame.locator(id==='order'||id==='penjahit'?'#appPage':'#app');
      await app.waitFor({state:'visible'});
    }
    assert.equal(await t.page.locator('section.feature-module').count(),11);
    assert.equal(await t.page.locator('iframe').count(),0);
    assert.equal(await t.page.evaluate(()=>globalThis.__sdkClients),1);
    await t.menu('hpp');
    // Links within a feature must use the outer router, not navigate its frame.
    await t.page.locator('section.feature-module:visible').getByRole('link',{name:'Buka Input HPP Massal'}).click();
    await t.page.waitForURL('**/admin.html#/hpp-massal');
    await t.page.goBack();
    await t.page.waitForURL('**/admin.html#/hpp');
    await t.menu('pembukuan');
    const book=t.page.locator('section.feature-module:visible');
    await book.locator('#keterangan').fill('Draft pengeluaran');
    await t.menu('dashboard');
    if(process.env.KIMONIK_TEST_SCREENSHOTS) await t.page.screenshot({path:process.env.KIMONIK_TEST_SCREENSHOTS+'/kimonik-desktop.png'});
    await t.menu('pembukuan');
    assert.equal(await book.locator('#keterangan').inputValue(),'Draft pengeluaran');
    t.page.once('dialog',dialog=>dialog.dismiss());
    await t.page.locator('#refresh-module').click();
    assert.equal(await book.locator('#keterangan').inputValue(),'Draft pengeluaran');
    const downloadEvent=t.page.waitForEvent('download');
    await book.locator('#csvBtn').click();
    const download=await downloadEvent;
    assert.match(download.suggestedFilename(),/^pembukuan-kimonik-.*\.csv$/);
    // Refresh restores the same session and menu without another login.
    await t.page.reload();
    await t.page.locator('#app-shell').waitFor({state:'visible'});
    assert.match(t.page.url(),/admin\.html#\/pembukuan$/);
    assert.equal(t.loginCount(),1);
    await t.page.locator('#logout-button').click();
    await t.page.locator('#login-form').waitFor({state:'visible'});
    assert.equal(await t.page.locator('iframe').count(),0);
    assert.deepEqual(t.writes,[]);
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});
test('admin: owner routes are denied without loading owner modules', async () => {
  const t=await setup('admin');
  try {
    await t.login('/admin.html#/pembukuan');
    await t.page.waitForURL('**/admin.html#/dashboard');
    assert.equal(await t.page.locator('#app-nav a').count(),5);
    assert.equal(await t.page.locator('section.feature-module[data-module="pembukuan"]').count(),0);
    assert.match(await t.page.locator('#route-notice').innerText(),/tidak memiliki akses/);
    await t.menu('order');
    await t.menu('penjahit');
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});
test('penjahit: original worker login remains supported and mobile menu works', async () => {
  const t=await setup('penjahit',{viewport:{width:390,height:844}});
  try {
    await t.login('/penjahit.html');
    assert.match(t.page.url(),/admin\.html#\/penjahit$/);
    await t.page.locator('section.feature-module:visible').locator('#penjahitPage').waitFor({state:'visible'});
    assert.equal(await t.page.locator('#app-nav a').count(),1);
    if(process.env.KIMONIK_TEST_SCREENSHOTS) await t.page.screenshot({path:process.env.KIMONIK_TEST_SCREENSHOTS+'/kimonik-mobile.png'});
    await t.page.locator('#menu-button').click();
    assert.equal(await t.page.locator('#menu-button').getAttribute('aria-expanded'),'true');
    await t.page.locator('#app-nav a').click();
    // Clicking the current route has no hashchange; the menu must still close.
    assert.equal(await t.page.locator('#menu-button').getAttribute('aria-expanded'),'false');
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});

test('role revalidation purges cached owner modules', async () => {
  const roleRef={value:'owner'};
  const t=await setup('owner',{roleRef});
  try {
    await t.login('/admin.html#/pembukuan');
    await t.page.locator('#module-status').waitFor({state:'hidden'});
    roleRef.value='admin';
    await t.page.evaluate(()=>window.dispatchEvent(new Event('focus')));
    await t.page.waitForURL('**/admin.html#/dashboard');
    assert.equal(await t.page.locator('section.feature-module[data-module="pembukuan"]').count(),0);
    assert.equal(await t.page.locator('#app-nav a').count(),5);
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});

function fixtureBackend(state) {
  return async (request,url) => {
    const body=request.method()==='GET'?null:request.postDataJSON();
    const endpoint=url.pathname.split('/').pop();
    if(endpoint==='kimonik_kelengkapan_hpp')return {produk_tanpa_hpp:1258,order_tanpa_snapshot:4,shopee_tanpa_hpp:43,qty_belum_diverifikasi:41};
    if(endpoint==='kimonik_bayar_penjahit'){const row={id:100,penjahit_user_id:body.p_penjahit_user_id,periode_mulai:body.p_periode_mulai,periode_selesai:body.p_periode_selesai,jumlah_dibayar:body.p_jumlah,catatan:body.p_catatan,paid_by:id,request_id:body.p_request_id};state.garapan_pembayaran.push(row);return row;}
    if(endpoint==='admin_get_orders')return state.orders||[];
    if(endpoint==='admin_update_order_note') {state.orders.find(o=>o.id===body.p_order_id).catatan_admin=body.p_catatan;return {success:true};}
    if(endpoint==='admin_update_order_status') {state.orders.find(o=>o.id===body.p_order_id).status=body.p_status;return {success:true};}
    if(endpoint==='admin_update_shipping') {Object.assign(state.orders.find(o=>o.id===body.p_order_id),{kurir:body.p_kurir,nomor_resi:body.p_nomor_resi,status:'DIKIRIM'});return {success:true};}
    if(endpoint==='admin-verifikasi-pembayaran'){state.orders.find(o=>o.id===body.order_id).status_pembayaran='LUNAS';return {success:true,email_sent:false};}
    if(endpoint==='owner-create-account')return {username:body.username,nama:body.nama,success:true};
    if(!url.pathname.startsWith('/rest/v1/')||!Object.hasOwn(state,endpoint))return undefined;
    let rows=state[endpoint];
    const matches=row=>[...url.searchParams].every(([key,value])=>{
      if(value.startsWith('eq.'))return String(row[key])===value.slice(3);
      if(value.startsWith('neq.'))return String(row[key])!==value.slice(4);
      return true;
    });
    if(request.method()==='POST') {
      for(const input of Array.isArray(body)?body:[body]) {
        const row={id:rows.length+100,...input};
        if(endpoint==='master_hpp_produk'){row.total_hpp=row.biaya_bahan+row.biaya_jahit+row.biaya_aksesoris+row.biaya_lainnya;row.berlaku_mulai=new Date().toISOString();}
        rows.push(row);
      }
      return [];
    }
    if(request.method()==='PATCH'){for(const row of rows.filter(matches))Object.assign(row,body);return [];}
    if(request.method()==='DELETE'){state[endpoint]=rows.filter(row=>!matches(row));return [];}
    rows=rows.filter(matches);if(url.searchParams.has('limit'))rows=rows.slice(Number(url.searchParams.get('offset')||0),Number(url.searchParams.get('offset')||0)+Number(url.searchParams.get('limit')));
    return request.headers().accept?.includes('vnd.pgrst.object')?(rows[0]||null):rows;
  };
}

test('order controller: dynamic buttons, notes, payment verification, status, shipping and print popup', async () => {
  const state={orders:[{id:7,kode_order:'KIM-TEST-007',status:'BARU',status_pembayaran:'BARU',total_bayar:250000,subtotal:250000,ongkir:0,created_at:new Date().toISOString(),customer:{nama:'Pelanggan Uji',alamat:'Alamat Uji',whatsapp:'0800000000'},items:[{nama_produk:'Produk Uji',qty:1,harga:250000,subtotal:250000}]}]};
  const t=await setup('owner',{backend:fixtureBackend(state)});
  try {
    await t.login('/admin.html#/order');
    const order=t.page.locator('section.feature-module:visible');
    await order.getByRole('button',{name:'Catatan',exact:true}).click();
    await order.locator('#adminNote').fill('Catatan simulasi');
    await order.getByRole('button',{name:'Simpan Catatan',exact:true}).click();
    await order.locator('#noteModal').waitFor({state:'hidden'});
    assert.equal(state.orders[0].catatan_admin,'Catatan simulasi');
    t.page.once('dialog',d=>d.accept());
    await order.getByRole('button',{name:'Tandai Lunas',exact:true}).click();
    await order.getByRole('button',{name:'Tandai Lunas',exact:true}).waitFor({state:'hidden'});
    await order.getByRole('button',{name:'Proses Order',exact:true}).click();
    await order.getByRole('button',{name:'Input Resi',exact:true}).click();
    await order.locator('#shippingResi').fill('TEST123456');
    await order.locator('#shippingCourier').fill('JNT');
    await order.getByRole('button',{name:'Simpan & Tandai Dikirim',exact:true}).click();
    await order.locator('#shippingModal').waitFor({state:'hidden'});
    assert.equal(state.orders[0].nomor_resi,'TEST123456');
    const popupEvent=t.page.waitForEvent('popup');
    await order.getByRole('button',{name:'Cetak Label 10×15',exact:true}).click();
    const popup=await popupEvent;popup.setDefaultTimeout(6000);await popup.waitForLoadState();
    assert.match(await popup.locator('body').innerText(),/TEST123456/);
    assert.equal(await popup.getByRole('button',{name:'Cetak Label 10×15'}).count(),1);
    await popup.locator('#resiBarcode rect').first().waitFor({state:'attached'});
    await popup.close();
    const write=t.calls.find(c=>c.path.endsWith('/admin_update_shipping'));
    assert.deepEqual(write.body,{p_order_id:7,p_kurir:'JNT',p_nomor_resi:'TEST123456'});
    assert.deepEqual(t.errors,[]);
    assert.equal(await t.page.locator('#route-notice').isVisible(),false);
  } finally {await t.context.close();}
});

test('HPP and bookkeeping: versioned costs and expense forms use the original database payloads', async () => {
  const state={master_hpp_produk:[],pembukuan_pengeluaran:[]};
  const t=await setup('owner',{backend:fixtureBackend(state)});
  try {
    await t.login('/admin.html#/hpp');
    const hpp=t.page.locator('section.feature-module:visible');
    await hpp.locator('#product').selectOption('1');
    await hpp.locator('#history').getByText('Belum ada HPP. Silakan isi dan simpan.').waitFor();
    for(const [key,value] of Object.entries({bahan:'70000',jahit:'25000',aksesoris:'3000',lainnya:'2000'}))await hpp.locator('#'+key).fill(value);
    assert.equal(await hpp.locator('#total').innerText(),'Rp100.000');
    t.page.once('dialog',d=>d.accept());
    await hpp.locator('#saveBtn').click();
    await hpp.locator('#status').getByText('Versi HPP baru berhasil disimpan.').waitFor();
    assert.equal(state.master_hpp_produk[0].total_hpp,100000);
    const book=await t.menu('pembukuan');
    await book.locator('#kategori').selectOption('Operasional');
    await book.locator('#nominal').fill('15000');
    await book.locator('#keterangan').fill('Pengeluaran simulasi');
    await book.locator('#saveBtn').click();
    await book.locator('#txBody').getByText('Pengeluaran simulasi').waitFor();
    assert.equal(state.pembukuan_pengeluaran[0].nominal,15000);
    assert.equal(await book.locator('#keterangan').inputValue(),'');
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('penjahit controller: inline create/edit buttons remain scoped to native module DOM', async () => {
  const tailor={id:'22222222-2222-4222-8222-222222222222',nama:'Penjahit Uji',role:'penjahit'};
  const state={garapan_penjahit:[],garapan_setoran:[],garapan_pembayaran:[]};
  const t=await setup('owner',{backend:fixtureBackend(state),people:[tailor]});
  try {
    await t.login('/admin.html#/penjahit');
    const sewing=t.page.locator('section.feature-module:visible');
    await sewing.locator('#addPenjahitSelect').selectOption(tailor.id);
    await sewing.locator('#addProduk').fill('Kimono Simulasi');
    await sewing.locator('#addJumlah').fill('10');
    await sewing.locator('#addHarga').fill('20000');
    await sewing.getByRole('button',{name:'Tambah Garapan',exact:true}).click();
    await sewing.getByText('Garapan berhasil ditambahkan.',{exact:true}).waitFor();
    assert.equal(state.garapan_penjahit[0].jumlah,10);
    assert.equal(state.garapan_penjahit[0].penjahit_user_id,tailor.id);
    await sewing.getByRole('button',{name:'Edit',exact:true}).click();
    await sewing.locator('#editModal').waitFor({state:'visible'});
    await sewing.locator('#editModal [data-km-click="closeEditModal()"]').click();
    await sewing.locator('#editModal').waitFor({state:'hidden'});
    assert.deepEqual(t.errors,[]);
    assert.equal(await t.page.locator('#route-notice').isVisible(),false);
  } finally {await t.context.close();}
});

test('Shopee: real Excel reader, preview and saved Qty remain intact across menu changes', async () => {
  const XLSX=require('xlsx');
  const workbook=XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook,XLSX.utils.aoa_to_sheet([
    ['', 'Lihat berdasarkan', 'No. Pesanan', '', 'SKU', 'Produk', 'Qty'],
    ['', 'Sku', 'SHP-TEST-01', '', 'TEST-01', 'Produk Uji', 2]
  ]),'Penghasilan');
  const buffer=XLSX.write(workbook,{type:'buffer',bookType:'xlsx'});
  const backend=async(request,url)=>{
    if(url.pathname.endsWith('/simpan_item_shopee'))return {items_tersimpan:request.postDataJSON().p_items.length};
  };
  const t=await setup('owner',{backend});
  try {
    await t.login('/admin.html#/hpp-shopee');
    const shopee=t.page.locator('section.feature-module:visible');
    await shopee.locator('#app').waitFor({state:'visible'});
    await shopee.locator('#file').setInputFiles({name:'fixture.xlsx',mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer});
    await shopee.locator('#preview').getByText('1 item dari 1 baris SKU.',{exact:false}).waitFor();
    await t.menu('dashboard');
    await t.menu('hpp-shopee');
    assert.equal(await shopee.locator('#file').evaluate(e=>e.files[0].name),'fixture.xlsx');
    await shopee.locator('#save').click();
    await shopee.locator('#saveMsg').getByText('1 item disimpan.',{exact:false}).waitFor();
    assert.deepEqual(t.calls.find(c=>c.path.endsWith('/simpan_item_shopee')).body,{p_items:[{no_pesanan:'SHP-TEST-01',nama_produk_shopee:'Produk Uji',sku_shopee:'TEST-01',jumlah:2}]});
    await t.menu('import-shopee');
    assert.equal(t.requests.filter(r=>r.url.includes('/xlsx@')).length,1);
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('owner payments: weekly sewing totals use the existing payment table and period', async () => {
  const tailor={id:'22222222-2222-4222-8222-222222222222',nama:'Penjahit Uji',role:'penjahit'};
  const state={garapan_penjahit:[{id:100,produk:'Kimono Uji',jumlah:10,jumlah_selesai:5,harga_per_pcs:20000,penjahit:tailor.nama,penjahit_user_id:tailor.id,status:'Diproses'}],garapan_setoran:[{id:200,garapan_id:100,status:'Disetujui',user_id:tailor.id,jumlah_diajukan:5,approved_at:new Date().toISOString()}],garapan_pembayaran:[]};
  const t=await setup('owner',{backend:fixtureBackend(state),people:[tailor]});
  try {
    await t.login('/admin.html#/penjahit');
    const sewing=t.page.locator('section.feature-module:visible');
    await sewing.getByRole('button',{name:'TOTALAN MINGGUAN',exact:true}).click();
    await sewing.locator('#totalanContent').getByRole('button',{name:'Bayar',exact:true}).click();
    await sewing.locator('#paymentModal').waitFor({state:'visible'});
    assert.equal(await sewing.locator('#paymentAmount').inputValue(),'100000');
    await sewing.locator('#paymentNote').fill('Pembayaran simulasi');
    await sewing.getByRole('button',{name:'Simpan Pembayaran',exact:true}).click();
    await sewing.locator('#paymentModal').waitFor({state:'hidden'});
    const payment=state.garapan_pembayaran[0];
    assert.equal(payment.penjahit_user_id,tailor.id);
    assert.equal(payment.jumlah_dibayar,100000);
    assert.equal(payment.paid_by,id);
    assert.match(payment.periode_mulai,/^\d{4}-\d{2}-\d{2}$/);
    assert.match(payment.periode_selesai,/^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(t.errors,[]);
    assert.equal(await t.page.locator('#route-notice').isVisible(),false);
  } finally {await t.context.close();}
});

test('cross-menu changes refresh clean views while preserving unsaved expense drafts', async () => {
  const state={master_hpp_produk:[],pembukuan_pengeluaran:[]};
  const t=await setup('owner',{backend:fixtureBackend(state)});
  try {
    await t.login('/admin.html#/pembukuan');
    const book=t.page.locator('section.feature-module[data-module="pembukuan"]');
    await book.locator('#keterangan').fill('Draft tetap disimpan');
    const hpp=await t.menu('hpp');
    await hpp.locator('#product').selectOption('1');
    await hpp.locator('#history').getByText('Belum ada HPP. Silakan isi dan simpan.').waitFor();
    await hpp.locator('#bahan').fill('90000');for(const field of ['jahit','aksesoris','lainnya'])await hpp.locator('#'+field).fill('0');
    t.page.once('dialog',d=>d.accept());
    await hpp.locator('#saveBtn').click();
    await hpp.locator('#status').getByText('Versi HPP baru berhasil disimpan.').waitFor();
    await t.menu('pembukuan');
    assert.equal(await book.locator('#keterangan').inputValue(),'Draft tetap disimpan');
    assert.match(await t.page.locator('#route-notice').innerText(),/Data berubah di menu lain/);
    t.page.once('dialog',d=>d.accept());
    await t.page.locator('#refresh-module').click();
    await book.locator('#app').waitFor({state:'visible'});
    assert.equal(await book.locator('#keterangan').inputValue(),'');
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('product editor saves catalog and SKU through the shared client', async () => {
  const state={master_produk:[{id:1,nama_produk:'Produk Uji',nama_katalog:'Produk Uji',sku:'TEST-01',harga_jual:150000}],master_produk_variasi:[]};
  const t=await setup('owner',{backend:fixtureBackend(state)});
  try {
    await t.login('/admin.html#/produk');
    const product=t.page.locator('section.feature-module:visible');
    await product.locator('#rows').getByRole('button',{name:'Edit',exact:true}).click();
    await product.locator('#nama').fill('Kimono Simulasi');
    await product.locator('#skuProduk').fill('KIM-UJI');
    await product.locator('#save').click();
    await product.locator('#saveStatus').getByText('Perubahan berhasil disimpan.').waitFor();
    assert.equal(state.master_produk[0].nama_katalog,'Kimono Simulasi');
    assert.equal(state.master_produk[0].sku,'KIM-UJI');
    assert.equal(await t.page.evaluate(()=>globalThis.__sdkClients),1);
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('account reset sends only a password reset, without also changing username', async () => {
  const tailor={id:'22222222-2222-4222-8222-222222222222',nama:'Penjahit Uji',username:'tailor_fixture',role:'penjahit'};
  const t=await setup('owner',{backend:fixtureBackend({}),people:[tailor]});
  const prompts=[];
  try {
    await t.login('/admin.html#/akun');
    const accounts=t.page.locator('section.feature-module:visible');
    t.page.on('dialog',async dialog=>{prompts.push(dialog.message());await dialog.accept('fixture-new-password');});
    await accounts.locator('[data-action="reset_password"]').click();
    await accounts.locator('#status').getByText('Password berhasil direset').waitFor();
    assert.equal(prompts.length,1);
    assert.match(prompts[0],/Password baru/);
    const calls=t.calls.filter(c=>c.path.endsWith('/owner-create-account'));
    assert.equal(calls.length,1);
    assert.deepEqual(calls[0].body,{action:'reset_password',user_id:tailor.id,password:'fixture-new-password'});
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('black dashboard uses live-query results for active orders, paid totals, production and HPP coverage', async () => {
  const now=new Date().toISOString();
  const state={orders:[
    {id:1,kode_order:'KIM-001',status:'BARU',status_pembayaran:'BARU',created_at:now,total:100000,customer:{nama:'Pelanggan A'},items:[{nama_produk:'Kimono',qty:1}]},
    {id:2,kode_order:'KIM-002',status:'DIPROSES',status_pembayaran:'LUNAS',created_at:now,total:250000,customer:{nama:'Pelanggan B'},items:[]},
    {id:3,kode_order:'KIM-003',status:'SELESAI',status_pembayaran:'LUNAS',created_at:now,total:500000,items:[]},
    {id:4,kode_order:'KIM-004',status:'DIBATALKAN',status_pembayaran:'LUNAS',created_at:now,total:1000000,items:[]}
  ],garapan_penjahit:[{id:1,jumlah:10,jumlah_selesai:4,status:'Diproses'},{id:2,jumlah:5,jumlah_selesai:5,status:'Selesai'}],master_produk:[{id:1},{id:2}],master_hpp_produk:[{produk_id:1}]};
  const t=await setup('owner',{backend:fixtureBackend(state),approvalCount:3});
  try {
    await t.login('/admin.html#/dashboard');
    const dashboard=t.page.locator('section.feature-module[data-module="dashboard"]');
    await dashboard.locator('#summary-active').getByText('2',{exact:true}).waitFor();
    assert.equal(await dashboard.locator('#summary-production').innerText(),'6');
    assert.match(await dashboard.locator('#summary-revenue').innerText(),/750\.000/);
    assert.equal(await dashboard.locator('#summary-hpp').innerText(),'1');
    assert.equal(await dashboard.locator('#summary-approval').innerText(),'3');
    assert.equal(await dashboard.locator('#summary-shipping').innerText(),'1');
    assert.equal(await t.page.locator('#app-nav [aria-current="page"]').evaluate(e=>getComputedStyle(e).backgroundColor),'rgb(25, 27, 30)');
    await t.menu('audit');
    assert.equal(await dashboard.locator('#audit').evaluate(e=>e.open),true);
    await t.menu('dashboard');
    assert.equal(await dashboard.evaluate(e=>e.scrollTop),0);
    if(process.env.KIMONIK_TEST_SCREENSHOTS)await t.page.screenshot({path:process.env.KIMONIK_TEST_SCREENSHOTS+'/kimonik-black-dashboard.png'});
    await t.page.setViewportSize({width:390,height:844});
    assert.equal(await dashboard.evaluate(e=>e.scrollWidth<=e.clientWidth+1),true);
    if(process.env.KIMONIK_TEST_SCREENSHOTS)await t.page.screenshot({path:process.env.KIMONIK_TEST_SCREENSHOTS+'/kimonik-black-dashboard-mobile.png'});
    assert.deepEqual(t.errors,[]);
  } finally {await t.context.close();}
});

test('payments: double click sends one RPC and uncertain retry keeps the same request ID',async()=>{
 const tailor={id:'22222222-2222-4222-8222-222222222222',nama:'Penjahit Uji',role:'penjahit'};
 const state={garapan_penjahit:[{id:100,produk:'Kimono Uji',jumlah:10,jumlah_selesai:5,harga_per_pcs:99000,penjahit:tailor.nama,penjahit_user_id:tailor.id,status:'Diproses'}],garapan_setoran:[{id:200,garapan_id:100,status:'Disetujui',user_id:tailor.id,jumlah_diajukan:5,harga_per_pcs_snapshot:20000,approved_at:new Date().toISOString()}],garapan_pembayaran:[]};
 const fallback=fixtureBackend(state);let fail=true,count=0;
 const t=await setup('owner',{people:[tailor],backend:async(req,url)=>{if(url.pathname.endsWith('/kimonik_bayar_penjahit')){count++;await new Promise(r=>setTimeout(r,250));if(fail)return {__status:500,body:{message:'Jaringan uji terputus'}};}return fallback(req,url)}});
 try{await t.login('/admin.html#/penjahit');const m=t.page.locator('section.feature-module:visible');await m.getByRole('button',{name:'TOTALAN MINGGUAN',exact:true}).click();await m.locator('#totalanContent').getByRole('button',{name:'Bayar',exact:true}).click();assert.equal(await m.locator('#paymentAmount').inputValue(),'100000');
 await m.getByRole('button',{name:'Simpan Pembayaran',exact:true}).evaluate(b=>{b.click();b.click()});await m.locator('#toast').getByText(/Jaringan uji terputus/).waitFor();assert.equal(count,1);assert.equal(state.garapan_pembayaran.length,0);
 fail=false;await m.getByRole('button',{name:'Simpan Pembayaran',exact:true}).click();await m.locator('#paymentModal').waitFor({state:'hidden'});const calls=t.calls.filter(c=>c.path.endsWith('/kimonik_bayar_penjahit'));assert.equal(calls.length,2);assert.equal(calls[0].body.p_request_id,calls[1].body.p_request_id);assert.equal(state.garapan_pembayaran.length,1);assert.equal(t.calls.filter(c=>c.path.endsWith('/garapan_pembayaran')&&c.body).length,0);assert.deepEqual(t.errors,[]);
 }finally{await t.context.close()}
});

test('approval: server failure leaves progress unchanged and never performs separate table writes',async()=>{
 const state={garapan_penjahit:[{id:100,produk:'Kimono Uji',jumlah:10,jumlah_selesai:0,harga_per_pcs:20000,penjahit:'Uji',status:'Dikirim'}],garapan_setoran:[{id:200,garapan_id:100,user_id:id,jumlah_diajukan:2,status:'Menunggu'}],garapan_pembayaran:[]};const fallback=fixtureBackend(state);
 const t=await setup('owner',{backend:async(req,url)=>url.pathname.endsWith('/kimonik_proses_setoran')?{__status:500,body:{message:'Transaksi dibatalkan'}}:fallback(req,url)});
 try{await t.login('/admin.html#/penjahit');const m=t.page.locator('section.feature-module:visible');await m.getByRole('button',{name:'Approve 2 pcs',exact:true}).evaluate(b=>{b.click();b.click()});await m.locator('#toast').getByText(/Transaksi dibatalkan/).waitFor();assert.equal(state.garapan_penjahit[0].jumlah_selesai,0);assert.equal(state.garapan_setoran[0].status,'Menunggu');assert.equal(t.calls.filter(c=>c.path.endsWith('/kimonik_proses_setoran')).length,1);assert.equal(t.calls.filter(c=>/\/(garapan_penjahit|garapan_setoran|garapan_progress)$/.test(c.path)).length,0);assert.deepEqual(t.errors,[])}finally{await t.context.close()}
});

test('all 1288 HPP products remain searchable; mass input paginates and preserves edits',async()=>{
 const products=Array.from({length:1288},(_,i)=>({id:i+1,nama_produk:'Produk '+String(i+1).padStart(4,'0'),sku:'SKU-'+(i+1)}));
 const state={master_produk:products,master_hpp_produk:[]};const t=await setup('owner',{backend:fixtureBackend(state)});
 try{await t.login('/admin.html#/hpp');let m=t.page.locator('section.feature-module:visible');await m.locator('#productMsg').getByText(/1288 produk tersedia/).waitFor();await m.locator('#productSearch').fill('SKU-1288');await m.locator('#product').selectOption('1288');assert.equal(await m.locator('#product').inputValue(),'1288');await m.locator('#history').getByText(/Belum ada HPP/).waitFor();assert.equal(await m.locator('#jahit').inputValue(),'');
 m=await t.menu('hpp-massal');await m.locator('#pageInfo').getByText(/Halaman 1 \/ 26/).waitFor();assert.equal(await m.locator('#rows tr').count(),50);await m.locator('[data-id="1"][data-i="0"]').fill('123');await m.locator('#next').click();assert.equal(await m.locator('#rows tr').count(),50);await m.locator('#prev').click();assert.equal(await m.locator('[data-id="1"][data-i="0"]').inputValue(),'123');await m.locator('#search').fill('SKU-1288');assert.equal(await m.locator('#rows tr').count(),1);assert.match(await m.locator('#rows').innerText(),/Produk 1288/);assert.deepEqual(t.errors,[]);
 }finally{await t.context.close()}
});

test('Shopee product choices search past row 1000 without rendering every option on every item',async()=>{
 const state={master_produk:Array.from({length:1288},(_,i)=>({id:i+1,nama_produk:'Produk '+(i+1),sku:'SKU-'+(i+1)})),shopee_item_produk:[{id:7,no_pesanan:'TEST',nama_produk_shopee:'Uji',jumlah:1,produk_id:null,hpp_snapshot:null}]};const t=await setup('owner',{backend:fixtureBackend(state)});
 try{await t.login('/admin.html#/hpp-shopee');const m=t.page.locator('section.feature-module:visible');await m.locator('[data-product-search="7"]').waitFor();assert.ok(await m.locator('#p7 option').count()<=32);await m.locator('[data-product-search="7"]').fill('SKU-1288');await m.locator('#p7').selectOption('1288');assert.equal(await m.locator('#p7').inputValue(),'1288');assert.deepEqual(t.errors,[])}finally{await t.context.close()}
});

test('archives preserve financial history and offer restore without deleting rows',async()=>{
 const state={garapan_penjahit:[{id:100,produk:'Kimono Arsip',jumlah:2,jumlah_selesai:2,harga_per_pcs:20000,penjahit:'Uji',status:'Selesai'}],garapan_setoran:[],garapan_pembayaran:[]};const fallback=fixtureBackend(state);const t=await setup('owner',{backend:async(req,url)=>{if(url.pathname.endsWith('/kimonik_arsip_garapan')){const b=req.postDataJSON();state.garapan_penjahit[0].archived_at=b.p_arsip?new Date().toISOString():null;return state.garapan_penjahit[0]}return fallback(req,url)}});
 try{await t.login('/admin.html#/penjahit');const m=t.page.locator('section.feature-module:visible');await m.locator('#adminGarapan').getByRole('button',{name:'Arsipkan',exact:true}).waitFor();t.page.once('dialog',d=>d.accept());await m.locator('#adminGarapan').getByRole('button',{name:'Arsipkan',exact:true}).click();await m.locator('#adminGarapan').getByText('Data tidak ditemukan.').waitFor();await m.locator('#adminGarapanFilter').selectOption('arsip');await m.locator('#adminGarapan').getByRole('button',{name:'Pulihkan',exact:true}).waitFor();assert.equal(state.garapan_penjahit.length,1);t.page.once('dialog',d=>d.accept());await m.locator('#adminGarapan').getByRole('button',{name:'Pulihkan',exact:true}).click();await m.locator('#adminGarapanFilter').selectOption('all');await m.locator('#adminGarapan').getByRole('button',{name:'Arsipkan',exact:true}).waitFor();assert.equal(state.garapan_penjahit.length,1);assert.deepEqual(t.errors,[])}finally{await t.context.close()}
});

test('owner backup downloads complete paginated tables and validates the file without database writes',async()=>{
 const tables=['profiles','customers','master_produk','master_produk_variasi','master_hpp_produk','orders','order_items','order_item_hpp','garapan_penjahit','garapan_progress','garapan_setoran','garapan_pembayaran','pembukuan_pengeluaran','shopee_fee_pesanan','shopee_import_batch','shopee_import','shopee_item_produk'];const state=Object.fromEntries(tables.map(t=>[t,[]]));delete state.profiles;state.master_produk=Array.from({length:1288},(_,i)=>({id:i+1,sku:'SKU-'+i}));state.shopee_fee_pesanan=[{no_pesanan:'TEST-1'}];const t=await setup('owner',{backend:fixtureBackend(state)});
 try{await t.login('/admin.html#/cadangan');const m=t.page.locator('section.feature-module:visible');await m.locator('#quality').getByText(/1258 produk tanpa HPP/).waitFor();const download=t.page.waitForEvent('download');await m.locator('#backup').click();const d=await download;const file=await d.path();const x=JSON.parse(fs.readFileSync(file,'utf8'));assert.equal(x.counts.master_produk,1288);assert.equal(x.counts.shopee_fee_pesanan,1);assert.equal(Object.keys(x.tables).length,17);await m.locator('#checkFile').setInputFiles({name:'backup.json',mimeType:'application/json',buffer:fs.readFileSync(file)});await m.locator('#checkStatus').getByText(/Struktur valid/).waitFor();assert.deepEqual(t.errors,[]);assert.equal(t.calls.filter(c=>c.body&&!/kimonik-login|kimonik_kelengkapan_hpp|admin_get_orders/.test(c.path)).length,0)}finally{await t.context.close()}
});

test('Thursday 17:00 WIB: totalan opens closing period and pays that same period', async () => {
  const tailor={id:'22222222-2222-4222-8222-222222222222',nama:'Penjahit Uji',role:'penjahit'};
  const state={
    garapan_penjahit:[{id:100,produk:'Kimono Uji',jumlah:10,jumlah_selesai:5,harga_per_pcs:99000,penjahit:tailor.nama,penjahit_user_id:tailor.id,status:'Diproses'}],
    garapan_setoran:[
      {id:200,garapan_id:100,status:'Disetujui',user_id:tailor.id,jumlah_diajukan:2,harga_per_pcs_snapshot:20000,approved_at:'2026-12-10T16:59:59+07:00'},
      {id:201,garapan_id:100,status:'Disetujui',user_id:tailor.id,jumlah_diajukan:3,harga_per_pcs_snapshot:20000,approved_at:'2026-12-10T17:00:00+07:00'},
    ],
    garapan_pembayaran:[]
  };
  const t=await setup('owner',{people:[tailor],backend:fixtureBackend(state)});
  try {
    await t.login('/admin.html#/penjahit');
    await t.page.clock.setFixedTime(new Date('2026-12-10T17:05:00+07:00'));
    const m=t.page.locator('section.feature-module:visible');
    await m.getByRole('button',{name:'TOTALAN MINGGUAN',exact:true}).click();
    await m.locator('#totalanModal').waitFor({state:'visible'});
    assert.match(await m.locator('#totalanPeriod').innerText(),/03\/12\/2026.*10\/12\/2026 17\.00 WIB/);
    await m.locator('#totalanContent').getByRole('button',{name:'Bayar',exact:true}).click();
    assert.equal(await m.locator('#paymentAmount').inputValue(),'40000');
    await m.getByRole('button',{name:'Simpan Pembayaran',exact:true}).click();
    await m.locator('#paymentModal').waitFor({state:'hidden'});
    const mPay=t.calls.filter(c=>c.path.endsWith('/kimonik_bayar_penjahit'));
    assert.equal(mPay.length,1);
    assert.equal(mPay[0].body.p_periode_mulai,'2026-12-03');
    assert.equal(mPay[0].body.p_periode_selesai,'2026-12-09');
    assert.equal(mPay[0].body.p_jumlah,40000);
    await m.locator('#totalanContent').getByText('Lunas',{exact:true}).waitFor();
    await m.getByRole('button',{name:'Periode berjalan',exact:true}).click();
    await m.locator('#totalanContent').getByRole('button',{name:'Bayar',exact:true}).click();
    assert.equal(await m.locator('#paymentAmount').inputValue(),'60000');
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});

test('tailor weekly slip: own work only, cutoff, partial payment and print', async () => {
  const other='22222222-2222-4222-8222-222222222222';
  const state={
    garapan_penjahit:[
      {id:301,produk:'Kimono Sendiri',sku:'K-01',jumlah:12,jumlah_selesai:5,harga_per_pcs:99999,penjahit_user_id:id,status:'Diproses'},
      {id:302,produk:'Pekerjaan Akun Lain',jumlah:10,jumlah_selesai:1,harga_per_pcs:100000,penjahit_user_id:other,status:'Diproses'},
    ],
    garapan_setoran:[
      {id:501,garapan_id:301,status:'Disetujui',user_id:id,jumlah_diajukan:2,harga_per_pcs_snapshot:20000,approved_at:'2026-12-08T15:00:00+07:00'},
      {id:502,garapan_id:301,status:'Disetujui',user_id:id,jumlah_diajukan:3,harga_per_pcs_snapshot:20000,approved_at:'2026-12-10T16:59:59+07:00'},
      {id:503,garapan_id:301,status:'Disetujui',user_id:id,jumlah_diajukan:1,harga_per_pcs_snapshot:null,approved_at:'2026-12-10T17:00:00+07:00'},
      {id:504,garapan_id:301,status:'Menunggu',user_id:id,jumlah_diajukan:1,harga_per_pcs_snapshot:50000,approved_at:'2026-12-10T16:00:00+07:00'},
      {id:505,garapan_id:302,status:'Disetujui',user_id:other,jumlah_diajukan:1,harga_per_pcs_snapshot:100000,approved_at:'2026-12-10T16:00:00+07:00'},
    ],
    garapan_pembayaran:[
      {id:601,penjahit_user_id:id,periode_mulai:'2026-12-03',periode_selesai:'2026-12-09',jumlah_dibayar:25000},
      {id:602,penjahit_user_id:other,periode_mulai:'2026-12-03',periode_selesai:'2026-12-09',jumlah_dibayar:90000},
    ]
  };
  // Deliberately ignore fixture filters to independently exercise slip isolation.
  const t=await setup('penjahit',{viewport:{width:390,height:844},backend:(req,url)=>{
    const table=url.pathname.split('/').pop();
    return url.pathname.startsWith('/rest/v1/')&&Object.hasOwn(state,table)?state[table]:undefined;
  }});
  try {
    await t.login('/admin.html#/penjahit');
    await t.page.clock.setFixedTime(new Date('2026-12-10T17:05:00+07:00'));
    const m=t.page.locator('section.feature-module:visible');
    const body=m.locator('#weeklySlipBody');
    await m.getByRole('button',{name:'Terakhir ditutup',exact:true}).click();
    const raw=await body.innerText();
    assert.match(raw,/Rp\s*75\.000/);
    assert.match(raw,/Rp\s*100\.000/);
    assert.match(raw,/Rp\s*25\.000/);
    assert.match(raw,/08\/12\/2026/);
    assert.match(raw,/10\/12\/2026/);
    assert.doesNotMatch(raw,/Pekerjaan Akun Lain|99\.999|90\.000|50\.000/);
    assert.equal(await body.locator('.km-slip-row').count(),2);
    for(const [table,key] of [['garapan_penjahit','penjahit_user_id'],['garapan_setoran','user_id'],['garapan_pembayaran','penjahit_user_id']]){
      assert(t.requests.some(x=>{const url=new URL(x.url);return url.pathname.endsWith('/'+table)&&url.searchParams.get(key)==='eq.'+id;}),table+' is filtered by current user');
    }
    const popupPromise=t.page.waitForEvent('popup');
    await m.getByRole('button',{name:'Cetak / Simpan PDF',exact:true}).click();
    const popup=await popupPromise;
    assert.match(await popup.locator('body').innerText(),/Rp\s*75\.000/);
    assert.doesNotMatch(await popup.locator('body').innerText(),/Pekerjaan Akun Lain/);
    await popup.close();
    await m.getByRole('button',{name:'Periode berjalan',exact:true}).click();
    assert.match(await body.innerText(),/Nominal perlu dicek admin/);
    assert.equal(await m.locator('#weeklySlipPrint').isVisible(),false);
    assert.equal(t.calls.filter(c=>c.path.includes('kimonik_bayar_penjahit')).length,0);
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});

test('admin mobile dashboard has one-tap access to tailor work without reload', async () => {
  const t=await setup('admin',{viewport:{width:390,height:844}});
  try {
    await t.login('/admin.html');
    await t.page.waitForURL('**/admin.html#/dashboard');
    const dashboard=t.page.locator('section.feature-module[data-module="dashboard"]:visible');
    const shortcut=dashboard.getByRole('link',{name:'Garapan Penjahit',exact:true});
    await shortcut.waitFor({state:'visible'});
    const rect=await shortcut.boundingBox();
    assert.ok(rect.y<400 && rect.height>=44 && rect.x+rect.width<=390);
    const documents=t.requests.filter(r=>r.type==='document').length;
    await shortcut.click();
    await t.page.waitForURL('**/admin.html#/penjahit');
    const tailor=t.page.locator('section.feature-module[data-module="penjahit"]:visible');
    await tailor.getByRole('heading',{name:'Tambah Garapan',exact:true}).waitFor({state:'visible'});
    assert.equal(t.page.context().pages().length,1);
    assert.equal(t.requests.filter(r=>r.type==='document').length,documents);
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});
test('admin mobile queue groups verified orders and opens the existing detail', async () => {
  const rows = [
    { order_id: 1, kode_order: 'KIM-READY', status: 'LUNAS', status_pembayaran: 'LUNAS', required_qty: 2, covered_qty: 2,
      items: [{ order_item_id: 11, nama_produk: 'Kimono L', sku: 'SKU-L', required_qty: 2, covered_qty: 2 }] },
    { order_id: 2, kode_order: 'KIM-WAIT', status: 'LUNAS', status_pembayaran: 'LUNAS', required_qty: 3, covered_qty: 1,
      items: [{ order_item_id: 21, nama_produk: 'Kimono M', sku: 'SKU-M', required_qty: 3, covered_qty: 1 }] },
    { order_id: 3, kode_order: 'KIM-PAID-CHECK', status: 'BARU', status_pembayaran: 'MENUNGGU_VERIFIKASI' },
    { order_id: 4, kode_order: 'KIM-SENT', status: 'DIKIRIM', status_pembayaran: 'LUNAS', nomor_resi: 'EXP-123' },
    { order_id: 5, kode_order: 'KIM-OLD', status: 'LUNAS', status_pembayaran: 'LUNAS', required_qty: 2, items: [] },
  ];
  let reads = 0;
  const t = await setup('admin', { viewport: { width: 350, height: 740 }, backend: async (request, url) => {
    if (url.pathname.endsWith('/kimonik_fulfillment_queue')) {
      assert.equal(request.method(), 'GET');
      reads++;
      if (reads === 1) return { __status: 500, body: { message: 'temporary fixture failure' } };
      return rows;
    }
    if (url.pathname.endsWith('/admin_get_orders')) {
      return rows.map(row => ({ ...row, id: row.order_id, customer: { nama: 'Uji' }, total: 1000, items: [] }));
    }
  } });
  try {
    await t.login('/admin.html#/order');
    const module = t.page.locator('section.feature-module[data-module="order"]:visible');
    const queue = module.locator('#shippingQueue');
    await queue.getByText(/belum bisa dimuat/).waitFor();
    await queue.getByRole('button', { name: 'Perbarui antrean' }).click();
    await queue.getByRole('button', { name: 'Siap dipacking (1)', exact: true }).waitFor();
    assert.match(await queue.innerText(), /KIM-READY/);
    assert.equal(await queue.evaluate(node => node.scrollWidth <= node.clientWidth), true);
    await queue.getByRole('button', { name: 'Menunggu jahitan/barang (1)', exact: true }).click();
    assert.match(await queue.innerText(), /Kurang 2 pcs/);
    await queue.getByRole('button', { name: 'Buka pesanan KIM-WAIT' }).click();
    assert.equal(await module.locator('#searchInput').inputValue(), 'KIM-WAIT');
    assert.match(await module.locator('#ordersList').innerText(), /KIM-WAIT/);
    assert.doesNotMatch(await module.locator('#ordersList').innerText(), /KIM-READY/);
    await queue.getByRole('button', { name: 'Sudah dikirim (1)', exact: true }).click();
    assert.match(await queue.innerText(), /Resi EXP-123/);
    await queue.getByRole('button', { name: 'Perlu dicek (1)', exact: true }).click();
    assert.match(await queue.innerText(), /Cek stok sebelum packing/);
    await queue.getByRole('button', { name: 'Menunggu pembayaran (1)', exact: true }).click();
    assert.match(await queue.innerText(), /Pembayaran menunggu verifikasi/);
    assert.deepEqual(t.errors, []);
    assert.equal(reads, 2);
  } finally {
    await t.context.close();
  }
});

test('staff tailor entry point mounts allocation and payroll checks, not in worker accounts', async () => {
  const backend=async(_req,url)=>{
    if(url.pathname.endsWith('/kimonik_stock_workbench'))return {
      batches:[{setoran_id:71,sku:'KIM-L',produk:'Kimono Uji L',penjahit:'Penjahit Uji',
       approved_at:'2026-12-08T14:00:00+07:00',accepted_qty:4,remaining_qty:4,eligible:true,issue:null}],
      pending_items:[]
    };
  };
  const admin=await setup('admin',{viewport:{width:390,height:844},backend});
  const tailor=await setup('penjahit',{backend});
  try{
    await admin.login('/admin.html#/penjahit');
    const a=admin.page.locator('section.feature-module[data-module="penjahit"]:visible');
    await a.getByRole('heading',{name:'Alokasi Jahitan dan Stok',exact:true}).waitFor({state:'visible'});
    await a.getByRole('option',{name:/Kimono Uji L/}).waitFor({state:'attached'});
    await a.getByRole('heading',{name:'Cek Totalan Kamis',exact:true}).waitFor({state:'visible'});
    await tailor.login('/admin.html#/penjahit');
    const p=tailor.page.locator('section.feature-module[data-module="penjahit"]:visible');
    await p.getByRole('heading',{name:'Slip Upah Mingguan',exact:true}).waitFor({state:'visible'});
    assert.equal(await p.getByRole('heading',{name:'Alokasi Jahitan dan Stok',exact:true}).count(),0);
    assert.equal(tailor.requests.some(r=>r.url.endsWith('/kimonik_stock_workbench')),false);
    assert.deepEqual(admin.errors,[]);
    assert.deepEqual(tailor.errors,[]);
  } finally {await admin.context.close();await tailor.context.close();}
});
