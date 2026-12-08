import {createModule} from './app/module-runtime.js?v=20261201-hpp1';
import {iconMarkup} from './app/icons.js';

// One document, one Supabase client, lazy ES-module controllers.
(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const {routes, resolve, base} = window.KimonikRoutes;
  const modules = new Map();
  let navigation = 0;
  let db, profile = null, activeKey = null, revision = 0, checking = false;
  const home = () => profile?.role === 'penjahit' ? 'penjahit' : 'dashboard';
  const allowed = route => Boolean(profile && route.roles.includes(profile.role));
  const urlFor = route => '#/' + route.id;

  function closeMenu() {
    document.body.classList.remove('menu-open');
    $('menu-shade').hidden = true;
    $('menu-button').setAttribute('aria-expanded', 'false');
  }
  function clearModules() {
    navigation++;
    for (const item of modules.values()) item.dispose();
    modules.clear();
    $('module-content').replaceChildren();
    activeKey = null;
  }
  function showLogin(message = '') {
    revision++;
    clearModules();
    profile = null;
    closeMenu();
    $('app-shell').hidden = true;
    $('login-screen').hidden = false;
    $('session-status').hidden = true;
    $('login-form').hidden = false;
    $('login-error').textContent = message;
    $('account-name').textContent = '';
    document.title = 'Masuk — Kimonik';
  }
  function renderNav() {
    $('app-nav').replaceChildren();
    const groups=[['UTAMA',['dashboard','owner','order','produk']],['PRODUKSI',['penjahit']],['HPP',['hpp','hpp-massal','hpp-shopee']],['KEUANGAN',['pembukuan','import-shopee']],['PENGATURAN',['akun','audit','cadangan']]];
    for(const [label,ids] of groups){
      const visible=ids.map(id=>routes.find(r=>r.id===id)).filter(allowed);
      if(!visible.length)continue;
      const heading=document.createElement('p');heading.className='nav-section';heading.textContent=label;$('app-nav').appendChild(heading);
      for(const route of visible){
        const a=document.createElement('a');a.href=urlFor(route);a.dataset.route=route.id;
        const icon=document.createElement('span');icon.className='nav-icon';icon.innerHTML=iconMarkup(route.id);
        a.append(icon,document.createTextNode(route.title));$('app-nav').appendChild(a);
      }
    }
    $('account-name').textContent = profile.nama || profile.username || 'Tim Kimonik';
    $('role-label').textContent = profile.role;
    const name=profile.nama||profile.username||'Tim Kimonik';
    $('sidebar-account-name').textContent=name;
    $('sidebar-account-role').textContent=profile.role==='owner'?'Owner':profile.role==='admin'?'Admin':'Penjahit';
    $('account-avatar').textContent=name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join('').toUpperCase();
  }
  const loaders = {
    dashboard:()=>import('./app/modules/dashboard.js?v=20261208-quick1'),
    owner:()=>import('./app/modules/owner.js?v=20261201-hpp1'),
    order:()=>import('./app/modules/order.js?v=20261208-ops1'),
    produk:()=>import('./app/modules/produk.js?v=20261201-hpp1'),
    penjahit:()=>import('./app/modules/penjahit.js?v=20261208-ops1'),
    hpp:()=>import('./app/modules/hpp.js?v=20261201-hpp1'),
    'hpp-massal':()=>import('./app/modules/hpp-massal.js?v=20261201-hpp1'),
    'hpp-shopee':()=>import('./app/modules/hpp-shopee.js?v=20261201-hpp1'),
    'import-shopee':()=>import('./app/modules/import-shopee.js?v=20261201-hpp1'),
    pembukuan:()=>import('./app/modules/pembukuan.js?v=20261201-hpp1'),
    cadangan:()=>import('./app/modules/cadangan.js?v=20261201-hpp1'),
    akun:()=>import('./app/modules/akun.js?v=20261207-pw8')
  };
  function reportError(error) {
    $('route-notice').hidden=false;
    $('route-notice').textContent='Gagal: '+error.message;
  }
  async function openModule(route, search) {
    const turn=++navigation;
    const key=route.id==='audit'?'dashboard':route.id;
    for(const item of modules.values())item.host.hidden=true;
    activeKey=key;
    const status=$('module-status');
    let cached=modules.get(key);
    if(cached?.stale&&!cached.dirty){cached.dispose();modules.delete(key);cached=null;}
    if(cached?.stale){$('route-notice').hidden=false;$('route-notice').textContent='Data berubah di menu lain. Klik Perbarui untuk memuat data terbaru setelah menyimpan isian Anda.';}
    if(cached){cached.activate(route.anchor);status.hidden=true;return;}
    status.hidden=false;status.textContent='Memuat '+route.title+'…';
    try {
      const definition=await loaders[key]();
      if(turn!==navigation||!allowed(route))return;
      const item=await createModule({definition,client:db,container:$('module-content'),navigateHref,
        refresh:()=>refreshModule(key),reportError,guard:()=>turn===navigation&&allowed(route)});
      if(turn!==navigation||!allowed(route)){item.dispose();return;}
      item.host.dataset.module=key;modules.set(key,item);item.activate(route.anchor);status.hidden=true;
    } catch(error){
      if(turn!==navigation)return;
      status.textContent='Menu belum dapat dimuat. '+error.message;
      const retry=document.createElement('button');retry.textContent='Coba lagi';
      retry.onclick=()=>openModule(route,search);status.appendChild(retry);
    }
  }
  function refreshModule(key=activeKey) {
    const item=modules.get(key);
    if(item){item.dispose();modules.delete(key);}
    if(key===activeKey){activeKey=null;renderRoute();}
  }
  function readRoute() {
    const raw = location.hash.slice(1).replace(/^\//, '');
    const separator = raw.indexOf('?');
    const id = separator < 0 ? raw : raw.slice(0, separator);
    const search = separator < 0 ? '' : raw.slice(separator);
    return {id, route:routes.find(r => r.id === id), search};
  }
  function renderRoute() {
    if (!profile) return;
    const requested = readRoute();
    let route = requested.route;
    let search = requested.search;
    const denied = route && !allowed(route);
    const unknown = requested.id && !route;
    if (!route || denied) {
      route = routes.find(r => r.id === home());
      search = '';
      history.replaceState(null, '', urlFor(route));
    }
    $('route-notice').hidden = !(denied || unknown);
    $('route-notice').textContent = denied ? 'Akun Anda tidak memiliki akses ke menu tersebut.' : 'Menu tidak ditemukan. Anda kembali ke halaman utama.';
    $('page-title').textContent = route.title;
    document.title = route.title + ' — Kimonik';
    for (const a of $('app-nav').querySelectorAll('a')) {
      if (a.dataset.route === route.id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    }
    openModule(route, search);
    closeMenu();
  }
  function navigateHref(href) {
    const target = resolve(href);
    if (!target || !profile) return false;
    // The router applies role restrictions before creating a module document.
    const hash = urlFor(target.route) + target.search;
    if (location.hash === hash) renderRoute();
    else location.hash = hash;
    return true;
  }
  // Expose only navigation to same-origin feature documents; never session tokens.
  window.KimonikApp = Object.freeze({isShell:true, navigateHref});

  async function restoreSession() {
    if (checking) return;
    checking = true;
    const turn = ++revision;
    try {
      const sessionResult = await db.auth.getSession();
      if (sessionResult.error) throw sessionResult.error;
      if (turn !== revision) return;
      if (!sessionResult.data.session) { showLogin(); return; }
      const {data:{user}, error:authError} = await db.auth.getUser();
      if (authError || !user) throw authError || Error('Sesi tidak valid. Silakan masuk ulang.');
      const {data, error} = await db.from('profiles').select('id,nama,username,role').eq('id', user.id).single();
      if (turn !== revision) return;
      if (error) throw error;
      if (!data || !['owner','admin','penjahit'].includes(data.role)) throw Error('Akun ini tidak memiliki akses ke aplikasi Kimonik.');
      const changed = profile?.id !== data.id || profile?.role !== data.role;
      if (changed) clearModules();
      profile = data;
      $('login-screen').hidden = true;
      $('app-shell').hidden = false;
      $('retry-session').hidden = true;
      $('reset-session').hidden = true;
      renderNav();
      // A session check must not reset a form or the currently open menu.
      if (changed || !activeKey) renderRoute();
    } catch (error) {
      if (turn !== revision) return;
      showLogin('Gagal memeriksa akses: ' + error.message);
      $('retry-session').hidden = false;
      $('reset-session').hidden = false;
    } finally { checking = false; }
  }
  async function logout() {
    $('logout-button').disabled = true;
    try {
      const {error} = await db.auth.signOut();
      if (error) throw error;
      showLogin();
      $('reset-session').hidden = true;
      $('retry-session').hidden = true;
      $('password').value = '';
    } catch (error) {
      const target = profile ? $('route-notice') : $('login-error');
      target.hidden = false;
      target.textContent = 'Gagal keluar: ' + error.message;
    } finally { $('logout-button').disabled = false; }
  }
  $('login-form').addEventListener('submit', async event => {
    event.preventDefault();
    $('login-button').disabled = true;
    $('login-error').textContent = '';
    try {
      if (!db) throw Error('Koneksi aplikasi belum siap. Muat ulang halaman.');
      await kimonikLogin(db, $('identifier').value, $('password').value);
      $('password').value = '';
      await restoreSession();
    } catch (error) { $('login-error').textContent = error.message; }
    finally { $('login-button').disabled = false; }
  });
  $('refresh-module').onclick = () => {
    if(activeKey && confirm('Perbarui menu ini? Isian yang belum disimpan pada menu ini akan hilang.'))refreshModule();
  };
  $('logout-button').onclick = logout;
  $('reset-session').onclick = logout;
  $('retry-session').onclick = () => {
    if (db) restoreSession();
    else location.reload();
  };
  $('menu-button').onclick = () => {
    const open = document.body.classList.toggle('menu-open');
    $('menu-shade').hidden = !open;
    $('menu-button').setAttribute('aria-expanded', String(open));
    if (open) $('app-nav').querySelector('[aria-current="page"]')?.focus();
  };
  $('menu-shade').onclick = closeMenu;
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') { closeMenu(); $('menu-button').focus(); }
  });
  $('app-nav').addEventListener('click', event => {
    const a = event.target.closest('a[data-route]');
    if (!a || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    if (a.hash === location.hash) { event.preventDefault(); renderRoute(); }
  });
  window.addEventListener('hashchange', renderRoute);
  // Revalidate role/user when returning to the app, and periodically while open.
  window.addEventListener('focus', () => { if (db && profile) restoreSession(); });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && db && profile) restoreSession();
  });
  try {
    if (!window.supabase) throw Error('Koneksi belum tersedia. Periksa internet Anda lalu coba lagi.');
    db = supabase.createClient('https://ilxahxzrtzpzhnlskfns.supabase.co', 'sb_publishable_eetxbGhYGFLhJdXhiU2W0A_qG63dTyU', {global:{fetch:async (input,init)=>{
      const response=await fetch(input,init);
      const url=new URL(typeof input==='string'?input:input.url);
      const method=(init?.method||'GET').toUpperCase();
      const readRpc=['kimonik_kelengkapan_hpp','admin_get_orders','admin_get_pembayaran_penjahit','get_katalog_kimonik','kimonik_stock_workbench','kimonik_fulfillment_queue'];
      const writes=method!=='GET'&&method!=='HEAD'&&((url.pathname.startsWith('/rest/v1/')&&!readRpc.includes(url.pathname.split('/').pop()))||(url.pathname.startsWith('/functions/v1/')&&!url.pathname.endsWith('/kimonik-login')));
      if(response.ok&&writes)for(const [key,item] of modules)if(key!==activeKey)item.stale=true;
      return response;
    }}});
    db.auth.onAuthStateChange((event, session) => {
      // Run outside Supabase's auth lock; this callback must stay synchronous.
      if (event === 'SIGNED_OUT') {
        revision++;
        showLogin();
      } else if (event === 'SIGNED_IN' && profile && session?.user.id !== profile.id) {
        clearModules();
        setTimeout(restoreSession, 0);
      }
    });
    setInterval(() => { if (profile && !document.hidden) restoreSession(); }, 60000);
    restoreSession();
  } catch (error) {
    showLogin(error.message);
    $('retry-session').hidden = false;
  }
})();
