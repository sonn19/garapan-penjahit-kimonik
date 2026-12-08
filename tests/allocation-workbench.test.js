import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const fixture = {
  batches: [
    {setoran_id:10,sku:'  KB-7-L ',produk:'Kimono',penjahit:'Bu Rina',approved_at:'2026-12-10T09:00:00Z',
      accepted_qty:5,remaining_qty:5,eligible:true},
    {setoran_id:11,sku:'',produk:'<script>alert(1)</script>',penjahit:'Bu Sari',accepted_qty:3,remaining_qty:3,
      eligible:false,issue:'SKU garapan belum cocok dengan katalog.'},
  ],
  pending_items: [
    {order_item_id:100,kode_order:'KIM-L',sku:'kb-7-l',nama_produk:'Kimono',nama_variasi:'L',remaining_qty:4,available_stock:3},
    {order_item_id:101,kode_order:'KIM-M',sku:'KB-7-M',nama_produk:'Kimono',nama_variasi:'M',remaining_qty:2,available_stock:3},
    {order_item_id:102,kode_order:'TANPA-SKU',sku:'',nama_produk:'Kimono',nama_variasi:'XL',remaining_qty:2,available_stock:0},
  ],
};

let server, browser, base;
before(async () => {
  const src = await readFile(new URL('../app/allocation-workbench.js', import.meta.url),'utf8');
  server = createServer((request,response) => {
    if (request.url === '/allocation-workbench.js') {
      response.setHeader('Content-Type','application/javascript');
      response.end(src);
      return;
    }
    response.setHeader('Content-Type','text/html; charset=utf-8');
    response.end('<!doctype html><meta name="viewport" content="width=device-width,initial-scale=1"><main id="root"></main>');
  });
  await new Promise((resolve) => server.listen(0,'127.0.0.1',resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch({
    headless:true,
    ...(process.env.KIMONIK_TEST_CHROMIUM ? { executablePath:process.env.KIMONIK_TEST_CHROMIUM } : {}),
  });
});
after(async () => {
  await browser?.close();
  if (server) await new Promise((resolve) => server.close(resolve));
});

async function setup({ errors = [] } = {}) {
  const context = await browser.newContext({ viewport: {width:350,height:900} });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const pageErrors = [];
  page.on('pageerror',(err) => pageErrors.push(String(err)));
  await page.goto(base);
  await page.evaluate(async ({data,errors}) => {
    const {mountAllocationWorkbench}=await import('/allocation-workbench.js');
    window.calls=[];
    window.changed=0;
    const client={rpc:async (name,args) => {
      window.calls.push({name,args});
      if (name==='kimonik_stock_workbench') return {data};
      if (errors.length) return {error:errors.shift()};
      return {data:{saved:true}};
    }};
    window.mount=() => mountAllocationWorkbench({
      document, container:document.querySelector('#root'), client, window, onChanged:()=>window.changed++,
    });
    window.component=window.mount();
  }, {data:fixture,errors});
  await page.locator('[name=batch] option[value="10"]').waitFor({state:'attached'});
  return {page,pageErrors,context};
}

async function writeCalls(page) {
  return page.evaluate(() => window.calls.filter((x) => x.name === 'kimonik_alokasi_jahitan'));
}

test('batch allocates exact matching SKU, separates free stock, and leaves other quantities unchanged', async () => {
  const t=await setup();
  try {
    const form=t.page.getByRole('form',{name:'Alokasi setoran'});
    await form.getByLabel('Setoran',{exact:true}).selectOption('11');
    assert.match(await form.innerText(),/SKU garapan belum cocok/);
    assert.equal(await form.getByRole('button').isDisabled(),true);
    assert.equal(await t.page.locator('script').count(),0);
    await form.getByLabel('Setoran',{exact:true}).selectOption('10');
    const order=form.getByLabel('Tujuan pesanan (opsional)');
    assert.equal(await order.locator('option[value="100"]').count(),1);
    assert.equal(await order.locator('option[value="101"]').count(),0);
    await order.selectOption('100');
    await form.getByLabel('Jumlah ke pesanan').fill('4');
    await form.getByLabel('Jumlah ke stok bebas').fill('3');
    assert.match(await form.innerText(),/Jumlah melebihi sisa setoran/);
    assert.equal(await form.getByRole('button').isDisabled(),true);
    await form.getByLabel('Jumlah ke pesanan').fill('2');
    await form.getByRole('button').click();
    await t.page.getByText('Alokasi setoran tersimpan.').waitFor();
    assert.deepEqual((await writeCalls(t.page)).map(({args:{p_request_id, ...args}})=>args),[{
      p_setoran_id:'10',p_order_item_id:'100',p_qty_order:2,p_qty_stok:3,
    }]);
    await t.page.waitForFunction(()=>window.changed===1);
    assert.equal(await t.page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    assert.deepEqual(t.pageErrors,[]);
  } finally { await t.context.close(); }
});

test('warehouse allocation requires physical-stock acknowledgement and enforces stock/order balance', async () => {
  const t=await setup();
  try {
    const form=t.page.getByRole('form',{name:'Alokasi stok gudang'});
    await form.getByLabel('Item pesanan').selectOption('100');
    await form.getByLabel('Jumlah diambil').fill('3');
    assert.equal(await form.getByRole('button').isDisabled(),true);
    await form.getByRole('checkbox').check();
    await form.getByLabel('Jumlah diambil').fill('4');
    assert.equal(await form.getByRole('button').isDisabled(),true);
    await form.getByLabel('Jumlah diambil').fill('3');
    await form.getByRole('button').click();
    await t.page.getByText('Pengambilan stok tersimpan.').waitFor();
    assert.deepEqual((await writeCalls(t.page)).map(({args:{p_request_id, ...args}})=>args),[{
      p_setoran_id:null,p_order_item_id:'100',p_qty_order:3,p_qty_stok:0,
    }]);
    assert.deepEqual(t.pageErrors,[]);
  } finally { await t.context.close(); }
});

test('uncertain write reuses the same request ID after the workbench remounts', async () => {
  const t=await setup({errors:[{message:'Gateway unavailable'}]});
  async function submit() {
    const form=t.page.getByRole('form',{name:'Alokasi setoran'});
    await form.getByLabel('Setoran',{exact:true}).selectOption('10');
    await form.getByLabel('Jumlah ke stok bebas').fill('3');
    await form.getByRole('button').click();
  }
  try {
    await submit();
    await t.page.getByText(/Hasil penyimpanan belum bisa dipastikan/).waitFor();
    await t.page.evaluate(()=>{window.component.dispose();window.component=window.mount();});
    await submit();
    await t.page.getByText('Alokasi setoran tersimpan.').waitFor();
    const calls = await writeCalls(t.page);
    assert.equal(calls.length,2);
    assert.equal(calls[0].args.p_request_id,calls[1].args.p_request_id);
    assert.match(calls[0].args.p_request_id,/^[0-9a-f-]{36}$/);
    assert.deepEqual(t.pageErrors,[]);
  } finally { await t.context.close(); }
});
