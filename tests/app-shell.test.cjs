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
  const writes = [],errors = [];
  await context.route('**/*', async route => {
    const request = route.request(), url = new URL(request.url());
    if(url.origin === backend) {
      if(request.method()==='OPTIONS') return route.fulfill({status:200,headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'}});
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
        if(!url.searchParams.has('id')) data=[data];
      } else if(url.pathname.includes('/rest/v1/master_produk') && !url.pathname.includes('variasi')) data=[{id:1,nama_produk:'Produk Uji',nama_katalog:'Produk Uji',sku:'TEST-01',kategori:'Kimono',foto_url:null}];
      else if(url.pathname.includes('/rest/v1/rpc/')) {
        const name = url.pathname.split('/').pop();
        if(!['admin_get_orders','admin_get_pembayaran_penjahit'].includes(name)) writes.push(name);
      } else if(request.method() !== 'GET' && request.method() !== 'HEAD') writes.push(url.pathname);
      return route.fulfill({status,contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify(data)});
    }
    if(url.hostname === 'cdn.jsdelivr.net') {
      if(url.pathname.includes('@supabase/supabase-js')) return route.fulfill({contentType:'application/javascript',body:sdk});
      // XLSX/JsBarcode are loaded by the original modules; these tests do not
      // exercise those unchanged external libraries or export production data.
      return route.fulfill({contentType:'application/javascript',body:''});
    }
    if(url.origin === new URL(base).origin) return route.continue();
    return route.abort();
  });
  const page = await context.newPage();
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
    const iframe=page.locator('iframe.module-frame:visible');
    await iframe.waitFor();
    await page.locator('#module-status').waitFor({state:'hidden'});
    return iframe.contentFrame();
  }
  return {context,page,login,menu,errors,writes,loginCount:()=>loginCount};
}
test('owner: legacy entry, all menus, preserved inputs, shared audit, history and logout', async () => {
  const t=await setup('owner');
  try {
    await t.login('/master-katalog.html');
    assert.match(t.page.url(),/admin\.html#\/produk$/);
    let product = t.page.frameLocator('iframe.module-frame:visible');
    await product.locator('#app').waitFor({state:'visible'});
    await product.locator('#search').fill('draft yang disimpan');
    await t.menu('order');
    product=await t.menu('produk');
    assert.equal(await product.locator('#search').inputValue(),'draft yang disimpan');
    assert.equal(t.loginCount(),1);
    assert.equal(await product.locator('#km-sidebar').count(),0);
    for(const id of ['dashboard','owner','order','produk','penjahit','hpp','hpp-massal','hpp-shopee','import-shopee','pembukuan','akun','audit']) {
      const frame=await t.menu(id);
      const app=frame.locator(id==='order'||id==='penjahit'?'#appPage':'#app');
      await app.waitFor({state:'visible'});
    }
    assert.equal(await t.page.locator('iframe').count(),11);
    await t.menu('hpp');
    // Links within a feature must use the outer router, not navigate its frame.
    await t.page.frameLocator('iframe.module-frame:visible').getByRole('link',{name:'Buka Input HPP Massal'}).click();
    await t.page.waitForURL('**/admin.html#/hpp-massal');
    await t.page.goBack();
    await t.page.waitForURL('**/admin.html#/hpp');
    await t.menu('pembukuan');
    const book=t.page.frameLocator('iframe.module-frame:visible');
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
    assert.equal(await t.page.locator('iframe[src*="pembukuan"]').count(),0);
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
    await t.page.frameLocator('iframe.module-frame:visible').locator('#penjahitPage').waitFor({state:'visible'});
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
    assert.equal(await t.page.locator('iframe[src*="pembukuan"]').count(),0);
    assert.equal(await t.page.locator('#app-nav a').count(),5);
    assert.deepEqual(t.errors,[]);
  } finally { await t.context.close(); }
});
test('business module sources are unchanged apart from their navigation bootstrap', () => {
  const {execFileSync}=require('node:child_process');
  const root=path.resolve(__dirname,'..');
  for(const file of ['dashboard-admin.html','dashboard-owner.html','admin-order.html','master-katalog.html','penjahit.html','master-hpp.html','hpp-massal.html','hpp-shopee.html','import-shopee.html','pembukuan.html','manajemen-akun.html']) {
    const before=execFileSync('git',['show','4e1cad8:'+file],{cwd:root,encoding:'utf8'});
    const after=fs.readFileSync(path.join(root,file),'utf8').replace('<head><script src="kimonik-app-entry.js?v=20261201-1"></script>','<head>');
    assert.equal(after,before,file+' business logic changed');
  }
});
